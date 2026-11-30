import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";
import nodemailer from "npm:nodemailer@6.10.1";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authorization=req.headers.get("Authorization")||"";
  if(!authorization.startsWith("Bearer "))return json({error:"Authentication required"},401);
  const token=authorization.slice(7),adminClient=createClient(url,serviceKey,{auth:{persistSession:false}});
  const {data:{user},error:userError}=await adminClient.auth.getUser(token);
  if(userError||!user)return json({error:"Invalid session"},401);
  const userClient=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false}});
  const body=await req.json(),requestId=String(body.request_id||"");
  if(!requestId)return json({error:"Request ID is required"},400);
  const {data:request,error:requestError}=await adminClient.from("village_service_requests").select("id,user_id,tracking_code,service_title,applicant_name,contact_email,contact_phone,subject,description,ward_or_area,reference_number,service_details,status,public_update,assigned_to,created_at,updated_at").eq("id",requestId).maybeSingle();
  if(requestError||!request)return json({error:"Service request not found"},404);
  const {data:isAdmin}=await userClient.rpc("is_village_admin");
  const initial=request.user_id===user.id&&request.status==="submitted";
  if(!initial&&isAdmin!==true)return json({error:"Not authorised to send this update"},403);
  const eventKey=request.id+":"+request.status+":"+request.updated_at;
  const {data:existing}=await adminClient.from("village_service_request_email_delivery").select("id,delivery_status").eq("event_key",eventKey).maybeSingle();
  if(existing?.delivery_status==="sent")return json({sent:true,already_sent:true});
  if(existing)return json({sent:false,reason:"already_processing"});
  const host=Deno.env.get("SMTP_HOST"),port=Number(Deno.env.get("SMTP_PORT")||587),smtpUser=Deno.env.get("SMTP_USER"),smtpPass=Deno.env.get("SMTP_PASSWORD"),from=Deno.env.get("SMTP_FROM");
  if(!host||!smtpUser||!smtpPass||!from)return json({sent:false,reason:"email_not_configured"});
  const {error:insertError}=await adminClient.from("village_service_request_email_delivery").insert({request_id:request.id,event_key:eventKey,delivery_status:"pending"});
  if(insertError)return json({sent:false,reason:"already_processing"});
  const statusText:Record<string,string>={submitted:"Submitted",under_review:"Under review",needs_information:"More information needed",approved:"Approved",in_progress:"In progress",completed:"Completed",rejected:"Rejected",closed:"Closed"};
  const submittedAt=new Date(request.created_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"});
  const details:[string,unknown][]=[["Tracking ID",request.tracking_code],["Service",request.service_title],["Applicant",request.applicant_name],["Request",request.subject],["Details",request.description],["Area",request.ward_or_area||"Not provided"],["Contact",request.contact_phone||"Not provided"],["Reference",request.reference_number||"Not provided"],["Current status",statusText[request.status]||request.status],["Assigned to",request.assigned_to||"Not assigned"],["Submitted",submittedAt],["Latest public update",request.public_update||"No additional public update yet."],...Object.entries(request.service_details||{}).map(([key,value])=>["Service detail — "+key.replaceAll("_"," "),value])];
  const textBody=["Chowduvada Digital Seva — Service request update","",...details.map(([k,v])=>k+": "+String(v)),"","Sign in to Chowduvada Digital Seva and open My service requests to track progress.","This is a village-level portal request, not an official government application or approval. Do not reply with passwords, Aadhaar numbers or bank/card details."].join("\n");
  const htmlRows=details.map(([k,v])=>"<tr><td style='padding:9px;border-bottom:1px solid #ddd;font-weight:bold'>"+esc(k)+"</td><td style='padding:9px;border-bottom:1px solid #ddd'>"+esc(v)+"</td></tr>").join("");
  const htmlBody="<div style='font-family:Arial,sans-serif;max-width:640px;margin:auto;color:#20372a'><h2>Chowduvada Digital Seva</h2><p>Your village service request has an update.</p><table style='border-collapse:collapse;width:100%'>"+htmlRows+"</table><p>Sign in to Chowduvada Digital Seva and open <b>My service requests</b> to track progress.</p><p style='font-size:12px;color:#667'>This is a village-level portal request, not an official government application or approval. Do not reply with passwords, Aadhaar numbers or bank/card details.</p></div>";
  const transporter=nodemailer.createTransport({host,port,secure:port===465,auth:{user:smtpUser,pass:smtpPass}});
  try{
   await transporter.sendMail({from,to:request.contact_email,subject:"["+request.tracking_code+"] "+request.service_title+" — "+(statusText[request.status]||request.status),text:textBody,html:htmlBody});
   await adminClient.from("village_service_request_email_delivery").update({delivery_status:"sent",sent_at:new Date().toISOString()}).eq("event_key",eventKey);
   return json({sent:true,email:request.contact_email});
  }catch(mailError){
   await adminClient.from("village_service_request_email_delivery").delete().eq("event_key",eventKey);
   console.error("Village service request email failed",mailError);
   return json({sent:false,reason:"email_send_failed"});
  }
 }catch(error){console.error("notify-village-service-request error",error);return json({error:"Unable to process service notification"},500);}
});