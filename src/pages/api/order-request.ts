import type { APIRoute } from "astro";
import { createClient } from "@supabase/supabase-js";
import { getSupabase } from "../../lib/supabase";
import { env, requireEnv } from "../../lib/env";

type RuntimeEnv = Record<string, string | undefined> | undefined;

export const prerender = false;

const NOT_CONFIGURED = "not-configured-yet";
const MAX_ITEMS = 10;
const MAX_QTY = 3;
// Flat delivery fee per order, owner's own number (2026-11-17) — recomputed here, never trusted
// from the client, same as every price in this request.
const DELIVERY_FEE_MILLIMES = 8000;
const PHONE = /^(\+216)?\d{8}$/;

const fail = (code: string, status: number) =>
  new Response(JSON.stringify({ error: { code } }), { status, headers: { "content-type": "application/json" } });

/** Same table and function the Next app uses (D94): service-role only, one RPC. */
async function rateLimit(key: string, limit: number, windowSeconds: number, runtimeEnv: RuntimeEnv): Promise<boolean> {
  const url = requireEnv("SUPABASE_URL", runtimeEnv);
  const serviceKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY", runtimeEnv);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data, error } = await admin.rpc("rate_limit_hit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return row.allowed as boolean;
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyTurnstile(token: string, ip: string, runtimeEnv: RuntimeEnv): Promise<boolean> {
  const secret = env("TURNSTILE_SECRET_KEY", runtimeEnv);
  if (!secret) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!json.success) console.error(`[turnstile] failed: ${json["error-codes"]?.join(",") ?? "unknown"}`);
    return json.success === true;
  } catch {
    return false;
  }
}

export const POST: APIRoute = async ({ request, clientAddress, locals }) => {
  const runtimeEnv = (locals as { runtime?: { env?: Record<string, string | undefined> } }).runtime?.env;
  const body = await request.json().catch(() => null);
  if (!body) return fail("VALIDATION", 400);

  const { fullName, phone, city, address, note, website, turnstileToken, items } = body;
  if (website) return fail("VALIDATION", 400); // honeypot
  if (typeof fullName !== "string" || fullName.trim().length < 2) return fail("VALIDATION", 400);
  if (typeof phone !== "string" || !PHONE.test(phone.trim())) return fail("VALIDATION", 400);
  if (typeof city !== "string" || city.trim().length < 2) return fail("VALIDATION", 400);
  if (typeof address !== "string" || address.trim().length < 5) return fail("VALIDATION", 400);
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS) return fail("VALIDATION", 400);
  if (items.some((i: any) => typeof i?.variantId !== "string" || !(i.quantity >= 1 && i.quantity <= MAX_QTY)))
    return fail("VALIDATION", 400);

  const ip = clientAddress ?? "unknown";
  const normalizedPhone = phone.trim().startsWith("+216") ? phone.trim() : `+216${phone.trim()}`;

  try {
    if (!(await rateLimit(`orderRequestIp:${ip}`, 10, 3600, runtimeEnv))) return fail("RATE_LIMITED", 429);
    if (!(await rateLimit(`orderRequestPhone:${await sha256(normalizedPhone)}`, 10, 86400, runtimeEnv))) return fail("RATE_LIMITED", 429);
    if (!(await verifyTurnstile(String(turnstileToken ?? ""), ip, runtimeEnv))) return fail("FORBIDDEN", 403);

    const variantIds = [...new Set(items.map((i: any) => i.variantId))];
    const supabase = getSupabase(runtimeEnv);
    const { data: variants, error } = await supabase
      .from("public_variants")
      .select("id,article_id,size_id,color_id,price_millimes,display_state")
      .in("id", variantIds);
    if (error) throw error;
    if (!variants || variants.length !== variantIds.length) return fail("VALIDATION", 400);
    if (variants.some((v) => v.display_state !== "in_stock")) return fail("NOT_ORDERABLE", 409);

    const [articles, sizes, colors] = await Promise.all([
      supabase.from("public_articles").select("id,name_en").in("id", [...new Set(variants.map((v) => v.article_id))]),
      supabase.from("public_sizes").select("id,label").in("id", [...new Set(variants.map((v) => v.size_id))]),
      supabase.from("public_colors").select("id,name_en").in("id", [...new Set(variants.map((v) => v.color_id))]),
    ]);
    const nameOf = new Map((articles.data ?? []).map((a) => [a.id, a.name_en]));
    const sizeOf = new Map((sizes.data ?? []).map((s) => [s.id, s.label]));
    const colorOf = new Map((colors.data ?? []).map((c) => [c.id, c.name_en]));
    const byId = new Map(variants.map((v) => [v.id, v]));

    let total = 0;
    const rows = items.map((item: any) => {
      const v = byId.get(item.variantId)!;
      const lineTotal = v.price_millimes * item.quantity;
      total += lineTotal;
      return `<tr><td>${nameOf.get(v.article_id)} · ${colorOf.get(v.color_id)} · ${sizeOf.get(v.size_id)}</td><td>× ${item.quantity}</td><td>${lineTotal / 1000} DT</td></tr>`;
    });

    const html = `<h2>New order request</h2>
      <p><strong>${fullName}</strong><br>${normalizedPhone}<br>${city}<br>${address}</p>
      ${note ? `<p><em>${note}</em></p>` : ""}
      <table border="1" cellpadding="6" cellspacing="0">${rows.join("")}</table>
      <p>Subtotal: ${total / 1000} DT<br>Delivery: ${DELIVERY_FEE_MILLIMES / 1000} DT<br>
      <strong>Total: ${(total + DELIVERY_FEE_MILLIMES) / 1000} DT</strong></p>`;
    const text = `New order request\n${fullName}\n${normalizedPhone}\n${city}\n${address}\n${note ?? ""}\nSubtotal: ${total / 1000} DT\nDelivery: ${DELIVERY_FEE_MILLIMES / 1000} DT\nTotal: ${(total + DELIVERY_FEE_MILLIMES) / 1000} DT`;

    const apiKey = env("BREVO_API_KEY", runtimeEnv);
    const from = env("MAIL_FROM", runtimeEnv);
    const to = env("OWNER_EMAIL", runtimeEnv);
    if (!apiKey || !from || apiKey === NOT_CONFIGURED || from === NOT_CONFIGURED) {
      console.error(`[order-request] Brevo not configured — no email sent to ${to}`);
      return new Response(JSON.stringify({ data: { ok: true } }), { status: 201 });
    }

    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { email: from },
        to: [{ email: to }],
        subject: `Order request — ${fullName}`,
        htmlContent: html,
        textContent: text,
      }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => null)) as { message?: string; code?: string } | null;
      console.error(`[brevo] send failed: status=${res.status} code=${err?.code ?? "none"} message=${err?.message ?? "none"}`);
      return fail("INTERNAL", 500);
    }

    return new Response(JSON.stringify({ data: { ok: true } }), { status: 201 });
  } catch (err) {
    console.error(`[order-request] INTERNAL: ${err instanceof Error ? err.message : String(err)}`);
    return fail("INTERNAL", 500);
  }
};
