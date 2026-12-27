import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { feedbackSubmissionSchema } from "./validation.ts";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_SUBMISSIONS = 5;
const attemptsByIp = new Map<string, number[]>();

const json = (body: Record<string, unknown>, status = 200, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store", ...extraHeaders },
  });

const isRateLimited = (ip: string) => {
  const now = Date.now();
  const recent = (attemptsByIp.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_SUBMISSIONS) {
    attemptsByIp.set(ip, recent);
    return true;
  }
  recent.push(now);
  attemptsByIp.set(ip, recent);

  if (attemptsByIp.size > 5000) {
    for (const [key, times] of attemptsByIp) {
      const active = times.filter((time) => now - time < WINDOW_MS);
      if (active.length === 0) attemptsByIp.delete(key);
      else attemptsByIp.set(key, active);
    }
  }
  return false;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    const ip = req.headers.get("cf-connecting-ip")?.trim()
      || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || req.headers.get("x-real-ip")?.trim()
      || "unknown";
    if (isRateLimited(ip)) {
      return json({ error: "Too many messages were sent from this connection. Please wait 10 minutes and try again." }, 429, { "Retry-After": "600" });
    }

    const parsed = feedbackSubmissionSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return json({ error: "Please check the message, type and contact details.", fields: parsed.error.flatten().fieldErrors }, 400);
    }

    // A filled honeypot gets a generic success response, but nothing is stored.
    if (parsed.data.website.trim()) return json({ ok: true });

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      console.error("submit-feedback configuration is incomplete");
      return json({ error: "The feedback service is not configured. Please try again later." }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await admin.from("feedback").insert({
      type: parsed.data.type,
      message: parsed.data.message,
      name: parsed.data.name || null,
      email: parsed.data.email || null,
    });

    if (error) {
      console.error("submit-feedback insert failed", error.code);
      return json({ error: "Could not send your message. Please try again." }, 500);
    }

    return json({ ok: true });
  } catch (error) {
    console.error("submit-feedback failed", error instanceof Error ? error.name : "unknown");
    return json({ error: "Could not send your message. Please try again." }, 500);
  }
});
