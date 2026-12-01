import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";
import nodemailer from "npm:nodemailer@6.9.16";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]!));
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const expected = Deno.env.get("SERVICE_REQUEST_ESCALATION_CRON_SECRET");
  if (!expected || req.headers.get("x-cron-secret") !== expected) return json({ error: "Not authorised" }, 401);
  const url = Deno.env.get("SUPABASE_URL"), serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const recipient = Deno.env.get("SERVICE_REQUEST_ESCALATION_EMAIL"), host = Deno.env.get("SMTP_HOST");
  const port = Number(Deno.env.get("SMTP_PORT") || "587"), smtpUser = Deno.env.get("SMTP_USER");
  const smtpPassword = Deno.env.get("SMTP_PASSWORD"), from = Deno.env.get("SMTP_FROM");
  if (!url || !serviceKey || !recipient || !host || !smtpUser || !smtpPassword || !from) return json({ error: "Escalation email service is not fully configured" }, 503);
  try {
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const cutoff = new Date(Date.now() - 7 * 86400000).toISOString();
    const openStatuses = ["submitted", "under_review", "needs_information", "in_progress"];
    const { data: requests, error } = await admin.from("village_service_requests")
      .select("id,tracking_code,service_title,service_key,status,ward_or_area,created_at")
      .in("status", openStatuses).lte("created_at", cutoff).order("created_at", { ascending: true }).limit(500);
    if (error) throw error;
    const claimed: { request_id: string; reminder_stage: number }[] = [], now = Date.now();
    for (const item of requests || []) {
      const stage = Math.floor((now - new Date(item.created_at).getTime()) / (7 * 86400000));
      if (stage < 1) continue;
      const { error: claimError } = await admin.from("village_service_request_escalation_delivery").insert({ request_id: item.id, reminder_stage: stage });
      if (!claimError) claimed.push({ request_id: item.id, reminder_stage: stage });
      else if (claimError.code !== "23505") throw claimError;
    }
    if (!claimed.length) return json({ sent: false, reminders: 0, message: "No new overdue service requests need review." });
    const keys = new Set(claimed.map(x => x.request_id + ":" + x.reminder_stage));
    const rows = (requests || []).filter(item => keys.has(item.id + ":" + Math.floor((now - new Date(item.created_at).getTime()) / (7 * 86400000))));
    const subject = `Chowduvada: ${rows.length} service request(s) need review`;
    const text = ["Overdue village service-request review", "", ...rows.map(item => `${item.tracking_code} | ${item.service_title} | ${item.status} | ${Math.floor((now - new Date(item.created_at).getTime()) / 86400000)} days open | ${item.ward_or_area || "Area not specified"}`)].join("\n");
    const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#20382e"><h2>Overdue service requests</h2><ul>${rows.map(item => `<li><b>${esc(item.tracking_code)}</b> — ${esc(item.service_title)} (${esc(item.service_key)}); ${esc(item.status)}; ${Math.floor((now - new Date(item.created_at).getTime()) / 86400000)} days open; ${esc(item.ward_or_area || "Area not specified")}</li>`).join("")}</ul><p>Review these requests in the authorised admin portal.</p></div>`;
    const transporter = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user: smtpUser, pass: smtpPassword }, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000 });
    try {
      await transporter.sendMail({ from, to: recipient, subject, text, html });
      return json({ sent: true, reminders: rows.length });
    } catch (mailError) {
      for (const item of claimed) await admin.from("village_service_request_escalation_delivery").delete().eq("request_id", item.request_id).eq("reminder_stage", item.reminder_stage);
      console.error("Service-request escalation email failed", mailError);
      return json({ error: "Escalation email delivery failed" }, 502);
    }
  } catch (error) { console.error("Service-request escalation run failed", error); return json({ error: "Unable to process service-request escalations" }, 500); }
});
