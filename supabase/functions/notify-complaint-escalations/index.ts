import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";
import nodemailer from "npm:nodemailer@6.9.16";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]!);

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const expected = Deno.env.get("COMPLAINT_ESCALATION_CRON_SECRET");
  const supplied = req.headers.get("x-cron-secret");
  if (!expected || !supplied || supplied !== expected) return json({ error: "Not authorised" }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const recipient = Deno.env.get("COMPLAINT_ESCALATION_EMAIL");
  const host = Deno.env.get("SMTP_HOST");
  const port = Number(Deno.env.get("SMTP_PORT") || "587");
  const smtpUser = Deno.env.get("SMTP_USER");
  const smtpPassword = Deno.env.get("SMTP_PASSWORD");
  const from = Deno.env.get("SMTP_FROM");
  if (!url || !serviceKey || !recipient || !host || !smtpUser || !smtpPassword || !from) {
    return json({ error: "Escalation email service is not fully configured" }, 503);
  }

  try {
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const cutoff = new Date(Date.now() - 7 * 86400000).toISOString();
    const openStatuses = ["submitted", "under_review", "in_progress", "waiting_for_resident"];
    const { data: cases, error } = await admin.from("complaints")
      .select("id,tracking_code,subject,status,priority,ward_number,submitted_at")
      .in("status", openStatuses).lte("submitted_at", cutoff)
      .order("submitted_at", { ascending: true }).limit(500);
    if (error) throw error;

    const claimed: { complaint_id: string; reminder_stage: number }[] = [];
    const now = Date.now();
    for (const item of cases || []) {
      const ageDays = Math.floor((now - new Date(item.submitted_at).getTime()) / 86400000);
      const stage = Math.floor(ageDays / 7);
      if (stage < 1) continue;
      const { error: claimError } = await admin.from("complaint_escalation_delivery")
        .insert({ complaint_id: item.id, reminder_stage: stage });
      if (!claimError) claimed.push({ complaint_id: item.id, reminder_stage: stage });
      else if (claimError.code !== "23505") throw claimError;
    }
    if (!claimed.length) return json({ sent: false, reminders: 0, message: "No new overdue cases need escalation." });

    const claimedKeys = new Set(claimed.map(x => x.complaint_id + ":" + x.reminder_stage));
    const rows = (cases || []).filter(item => {
      const stage = Math.floor((now - new Date(item.submitted_at).getTime()) / (7 * 86400000));
      return claimedKeys.has(item.id + ":" + stage);
    });
    const lines = rows.map(item => {
      const days = Math.floor((now - new Date(item.submitted_at).getTime()) / 86400000);
      return `${item.tracking_code} | ${item.subject} | ${item.status} | ${days} days open | Ward ${item.ward_number ?? "—"} | ${item.priority || "normal"}`;
    });
    const subject = `Chowduvada: ${rows.length} complaint case(s) need review`;
    const text = ["Overdue complaint escalation summary", "", ...lines, "", "This is an automated reminder. Review cases in the authorised admin portal."].join("\n");
    const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#20382e"><h2>Overdue complaint escalation</h2><p>${rows.length} open case(s) have reached a 7-day review interval.</p><ul>${rows.map(item => {
      const days = Math.floor((now - new Date(item.submitted_at).getTime()) / 86400000);
      return `<li><b>${esc(item.tracking_code)}</b> — ${esc(item.subject)}; ${esc(item.status)}; ${days} days open; Ward ${esc(item.ward_number ?? "—")}; ${esc(item.priority || "normal")}</li>`;
    }).join("")}</ul><p>Review these cases in the authorised admin portal.</p></div>`;
    const transporter = nodemailer.createTransport({
      host, port, secure: port === 465, auth: { user: smtpUser, pass: smtpPassword },
      connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
    });
    try {
      await transporter.sendMail({ from, to: recipient, subject, text, html });
      return json({ sent: true, reminders: rows.length });
    } catch (mailError) {
      for (const item of claimed) await admin.from("complaint_escalation_delivery")
        .delete().eq("complaint_id", item.complaint_id).eq("reminder_stage", item.reminder_stage);
      console.error("Complaint escalation email failed", mailError);
      return json({ error: "Escalation email delivery failed" }, 502);
    }
  } catch (error) {
    console.error("Complaint escalation run failed", error);
    return json({ error: "Unable to process complaint escalations" }, 500);
  }
});
