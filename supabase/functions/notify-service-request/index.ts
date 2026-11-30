import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";
import nodemailer from "npm:nodemailer@6.9.16";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]!);
const pretty = (value: unknown) => String(value ?? "").replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization) return json({ error: "Authentication required" }, 401);
    const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return json({ error: "Server configuration is incomplete" }, 500);
    const caller = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: auth, error: authError } = await caller.auth.getUser();
    if (authError || !auth.user) return json({ error: "Invalid session" }, 401);
    const user = auth.user, body = await req.json();
    const type = String(body?.entity_type ?? ""), id = String(body?.record_id ?? ""), event = String(body?.event_key ?? "");
    if (!["directory", "event", "suggestion"].includes(type) || !/^[0-9a-f-]{36}$/i.test(id) || !/^[a-z_]{3,32}$/.test(event)) {
      return json({ error: "Invalid service request reference" }, 400);
    }
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: isAdmin } = await caller.rpc("is_village_admin");
    let ownerId = "", details: [string, unknown][] = [], title = "", message = "";
    if (type === "directory") {
      const { data: row, error } = await admin.from("community_directory")
        .select("id,submitted_by,business_name,category,description,area,phone,website_url,review_status,created_at")
        .eq("id", id).maybeSingle();
      if (error || !row) return json({ error: "Local service listing not found" }, 404);
      ownerId = row.submitted_by;
      const expected = event === "submitted" ? "pending" : event === "approved" ? "approved" : event === "rejected" ? "rejected" : "";
      if (!expected || row.review_status !== expected || (event === "submitted" ? ownerId !== user.id : isAdmin !== true)) return json({ error: "Not authorised for this notification" }, 403);
      title = event === "submitted" ? "Local service listing received" : event === "approved" ? "Local service listing approved" : "Local service listing review update";
      message = event === "submitted" ? "Your listing has been received and is waiting for administrator verification." : event === "approved" ? "Your local service listing has been approved and published in the community directory." : "Your local service listing was not approved for publication. You can contact the portal administrator for clarification.";
      details = [["Listing", row.business_name], ["Category", row.category], ["Description", row.description], ["Area", row.area], ["Contact", row.phone], ["Website", row.website_url], ["Submitted", new Date(row.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })], ["Review status", pretty(row.review_status)]];
    } else if (type === "event") {
      const { data: row, error } = await admin.from("event_registrations").select("id,user_id,event_id,attendee_count,status,created_at").eq("id", id).maybeSingle();
      if (error || !row) return json({ error: "Event registration not found" }, 404);
      if (row.user_id !== user.id || row.status !== event) return json({ error: "Not authorised for this notification" }, 403);
      if (!["registered", "cancelled"].includes(event)) return json({ error: "Unsupported event notification" }, 400);
      ownerId = row.user_id;
      const { data: ev } = await admin.from("village_events").select("title,starts_at,venue").eq("id", row.event_id).maybeSingle();
      title = event === "registered" ? "Community event registration confirmed" : "Community event registration cancelled";
      message = event === "registered" ? "Your registration has been saved successfully." : "Your event registration has been cancelled.";
      details = [["Event", ev?.title], ["Date and time", ev?.starts_at ? new Date(ev.starts_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : null], ["Venue", ev?.venue], ["Attendees", row.attendee_count], ["Status", pretty(row.status)]];
    } else {
      const { data: row, error } = await admin.from("community_suggestions").select("id,user_id,subject,suggestion,area,status,admin_response,created_at").eq("id", id).maybeSingle();
      if (error || !row) return json({ error: "Community suggestion not found" }, 404);
      ownerId = row.user_id;
      const submitted = event === "submitted" && row.status === "received" && ownerId === user.id;
      const changed = event.startsWith("updated_") && event.slice(8) === row.status && isAdmin === true;
      if (!submitted && !changed) return json({ error: "Not authorised for this notification" }, 403);
      title = submitted ? "Community suggestion received" : "Community suggestion status updated";
      message = submitted ? "Thank you. Your suggestion has been received by the village team." : "The village team has updated the review status of your suggestion.";
      details = [["Subject", row.subject], ["Suggestion", row.suggestion], ["Area", row.area], ["Status", pretty(row.status)], ["Administrator response", row.admin_response], ["Submitted", new Date(row.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })]];
    }
    const { data: resident, error: residentError } = await admin.auth.admin.getUserById(ownerId);
    if (residentError || !resident.user?.email) return json({ sent: false, reason: "resident_email_unavailable" });
    const host = Deno.env.get("SMTP_HOST"), port = Number(Deno.env.get("SMTP_PORT") || "587");
    const smtpUser = Deno.env.get("SMTP_USER"), password = Deno.env.get("SMTP_PASSWORD"), from = Deno.env.get("SMTP_FROM");
    if (!host || !smtpUser || !password || !from) return json({ sent: false, reason: "email_not_configured" });
    const { error: claimError } = await admin.from("service_email_delivery").insert({
      entity_type: type, record_id: id, event_key: event, user_id: ownerId, delivery_status: "pending",
    });
    if (claimError) {
      const { data: prior } = await admin.from("service_email_delivery").select("delivery_status")
        .eq("entity_type", type).eq("record_id", id).eq("event_key", event).maybeSingle();
      if (prior?.delivery_status === "sent") return json({ sent: true, already_sent: true });
      return json({ sent: false, reason: "already_processing" });
    }
    const rows = details.filter(([, value]) => value !== null && value !== undefined && value !== "")
      .map(([label, value]) => [label, String(value)] as const);
    const text = ["Chowduvada Digital Community", title, message, "", ...rows.map(([k, v]) => k + ": " + v), "", "Sign in to the portal to view your service information."].join("\n");
    const htmlRows = rows.map(([k, v]) => `<tr><td style="padding:8px;border-bottom:1px solid #e8edf3;color:#64748b"><b>${esc(k)}</b></td><td style="padding:8px;border-bottom:1px solid #e8edf3">${esc(v)}</td></tr>`).join("");
    const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#172033;max-width:640px;margin:auto;padding:20px"><h2>Chowduvada Digital Community</h2><h3>${esc(title)}</h3><p>${esc(message)}</p><table style="border-collapse:collapse;width:100%">${htmlRows}</table><p>Sign in to the portal to view your service information.</p></div>`;
    const transporter = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user: smtpUser, pass: password }, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000 });
    try {
      await transporter.sendMail({ from, to: resident.user.email, subject: title, text, html });
      await admin.from("service_email_delivery").update({ delivery_status: "sent", sent_at: new Date().toISOString() }).eq("entity_type", type).eq("record_id", id).eq("event_key", event);
      return json({ sent: true });
    } catch (mailError) {
      await admin.from("service_email_delivery").delete().eq("entity_type", type).eq("record_id", id).eq("event_key", event);
      console.error("Service request email delivery failed:", mailError);
      return json({ sent: false, reason: "delivery_failed" });
    }
  } catch (error) {
    console.error("Service request notification failed:", error);
    return json({ sent: false, reason: "internal_error" });
  }
});