import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";
import nodemailer from "npm:nodemailer@6.9.16";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]!);
const pretty = (v: unknown) => String(v ?? "").replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization) return json({ error: "Authentication required" }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return json({ error: "Server configuration is incomplete" }, 500);

    const caller = createClient(url, anon, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: auth, error: authError } = await caller.auth.getUser();
    if (authError || !auth.user) return json({ error: "Invalid session" }, 401);
    const { data: adminFlag, error: adminError } = await caller.rpc("is_village_admin");
    if (adminError) return json({ error: "Could not verify administrator access" }, 403);

    const body = await req.json();
    const tenderId = String(body?.tender_id ?? "");
    const eventStatus = String(body?.status ?? "");
    const eventAt = String(body?.event_at ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(tenderId) || !["submitted","under_review","shortlisted","approved","rejected","awarded"].includes(eventStatus) || !Number.isFinite(Date.parse(eventAt))) {
      return json({ error: "Invalid tender notification reference" }, 400);
    }

    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: tender, error: tenderError } = await admin.from("project_tenders")
      .select("id,project_id,contractor_user_id,company_name,contact_person,contact_email,contact_phone,proposed_amount,completion_days,technical_proposal,status,admin_review,created_at,updated_at,development_projects(title,budget_amount)")
      .eq("id", tenderId).maybeSingle();
    if (tenderError || !tender) return json({ error: "Tender submission not found" }, 404);

    const isSubmission = eventStatus === "submitted";
    if (isSubmission) {
      if (tender.contractor_user_id !== auth.user.id || tender.status !== "submitted" ||
          Math.abs(Date.parse(tender.created_at) - Date.parse(eventAt)) > 2000) {
        return json({ error: "Not authorised to send this submission notification" }, 403);
      }
    } else if (adminFlag !== true || tender.status !== eventStatus ||
      Math.abs(Date.parse(tender.updated_at) - Date.parse(eventAt)) > 2000) {
      return json({ error: "Not authorised to send this status notification" }, 403);
    }

    const smtpHost = Deno.env.get("SMTP_HOST");
    const smtpPort = Number(Deno.env.get("SMTP_PORT") || "587");
    const smtpUser = Deno.env.get("SMTP_USER");
    const smtpPassword = Deno.env.get("SMTP_PASSWORD");
    const smtpFrom = Deno.env.get("SMTP_FROM");
    if (!smtpHost || !smtpUser || !smtpPassword || !smtpFrom) {
      return json({ sent: false, reason: "email_not_configured" }, 503);
    }

    const eventKey = eventStatus + ":" + new Date(eventAt).toISOString();
    const { error: claimError } = await admin.from("project_tender_email_delivery").insert({
      tender_id: tenderId, event_key: eventKey, recipient_email: tender.contact_email, delivery_status: "pending",
    });
    if (claimError) {
      const { data: prior } = await admin.from("project_tender_email_delivery")
        .select("delivery_status").eq("tender_id", tenderId).eq("event_key", eventKey).maybeSingle();
      if (prior?.delivery_status === "sent") return json({ sent: true, already_sent: true });
      return json({ sent: false, reason: "already_processing" }, 409);
    }

    const project = Array.isArray(tender.development_projects) ? tender.development_projects[0] : tender.development_projects;
    const { data: contractor, error: contractorError } = await admin.auth.admin.getUserById(tender.contractor_user_id);
    const recipient = contractor?.user?.email || tender.contact_email;
    if (contractorError || !recipient || recipient.toLowerCase() !== tender.contact_email.toLowerCase()) {
      await admin.from("project_tender_email_delivery").update({ delivery_status: "failed", error_code: "recipient_unavailable" }).eq("tender_id", tenderId).eq("event_key", eventKey);
      return json({ sent: false, reason: "recipient_unavailable" }, 422);
    }

    const subject = isSubmission
      ? "Tender submission received — " + (project?.title || "Village project")
      : "Tender status: " + pretty(eventStatus) + " — " + (project?.title || "Village project");
    const statusMessage = isSubmission
      ? "Your contractor plan has been received and is awaiting administrator review."
      : eventStatus === "approved"
        ? "Your contractor proposal has been approved by the village administrator. The contract is not awarded until you receive a separate award confirmation."
        : eventStatus === "awarded"
          ? "Congratulations. Your proposal has been selected and the project contract has been awarded to your company."
          : eventStatus === "rejected"
            ? "Your proposal was not selected for this project. Please review the administrator note below, if provided."
            : "The status of your contractor proposal has been updated.";
    const details = [
      ["Project", project?.title || "Village project"],
      ["Company", tender.company_name],
      ["Bid amount", "₹" + Number(tender.proposed_amount).toLocaleString("en-IN")],
      ["Project budget", project?.budget_amount == null ? "Not published" : "₹" + Number(project.budget_amount).toLocaleString("en-IN")],
      ["Expected completion", tender.completion_days + " days"],
      ["Current status", pretty(eventStatus)],
      ["Administrator note", tender.admin_review || "No additional note"],
    ];
    const text = [
      "Chowduvada Digital Seva & Community",
      statusMessage,
      "",
      ...details.map(([k,v]) => k + ": " + v),
      "",
      "This is an automated tender notification. Sign in to the portal to view your submission.",
    ].join("\n");
    const rows = details.map(([k,v]) => "<tr><td style=\"padding:9px;border-bottom:1px solid #e8eee5;color:#607063\"><b>" + esc(k) + "</b></td><td style=\"padding:9px;border-bottom:1px solid #e8eee5\">" + esc(v) + "</td></tr>").join("");
    const html = "<div style=\"font-family:Arial,sans-serif;line-height:1.6;color:#20372a;max-width:640px;margin:auto;padding:22px\"><h2>Chowduvada Digital Seva & Community</h2><p>" + esc(statusMessage) + "</p><table style=\"width:100%;border-collapse:collapse\">" + rows + "</table><p style=\"color:#718071;font-size:12px\">This is an automated tender notification. Sign in to the portal to view your submission.</p></div>";
    const transporter = nodemailer.createTransport({
      host: smtpHost, port: smtpPort, secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPassword },
      connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
    });
    try {
      await transporter.sendMail({ from: smtpFrom, to: recipient, subject, text, html });
      await admin.from("project_tender_email_delivery").update({ delivery_status: "sent", sent_at: new Date().toISOString() })
        .eq("tender_id", tenderId).eq("event_key", eventKey);
      return json({ sent: true });
    } catch (mailError) {
      await admin.from("project_tender_email_delivery").update({ delivery_status: "failed", error_code: "delivery_failed" })
        .eq("tender_id", tenderId).eq("event_key", eventKey);
      console.error("Tender email delivery failed:", mailError);
      return json({ sent: false, reason: "delivery_failed" }, 502);
    }
  } catch (error) {
    console.error("Tender notification failed:", error);
    return json({ error: "Internal notification error" }, 500);
  }
});