import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";
import nodemailer from "npm:nodemailer@6.9.16";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization) return json({ error: "Sign in required" }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !anon) return json({ error: "Supabase server configuration is incomplete" }, 500);
    const client = createClient(url, anon, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError || !user?.email) return json({ error: "Valid sign-in required" }, 401);
    const { data: admin, error: adminError } = await client.rpc("is_village_admin");
    if (adminError || admin !== true) return json({ error: "Administrator access required" }, 403);

    const host = Deno.env.get("SMTP_HOST");
    const port = Number(Deno.env.get("SMTP_PORT") || "587");
    const smtpUser = Deno.env.get("SMTP_USER");
    const smtpPassword = Deno.env.get("SMTP_PASSWORD");
    const from = Deno.env.get("SMTP_FROM");
    if (!host || !smtpUser || !smtpPassword || !from || !Number.isFinite(port)) {
      return json({ sent: false, reason: "smtp_not_configured" });
    }

    const transporter = nodemailer.createTransport({
      host, port, secure: port === 465,
      auth: { user: smtpUser, pass: smtpPassword },
      connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
    });
    await transporter.verify();
    const info = await transporter.sendMail({
      from, to: user.email,
      subject: "Chowduvada Digital Community — Email setup test",
      text: "This is a test email from the Chowduvada Digital Community administrator portal. SMTP authentication and message submission succeeded.",
      html: "<div style=\"font-family:Arial,sans-serif;line-height:1.6;color:#172033\"><h2>Chowduvada Digital Community</h2><p>This is a test email from the administrator portal.</p><p>SMTP authentication and message submission succeeded.</p></div>",
    });
    console.info("Admin SMTP test accepted", { messageId: info.messageId, recipient: user.email });
    return json({ sent: true, accepted: Array.isArray(info.accepted) ? info.accepted.length : 0 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Admin SMTP test failed", message);
    return json({ sent: false, reason: "smtp_test_failed", message: message.slice(0, 280) });
  }
});