/**
 * Optional session text notices through Sent (https://sent.dm). Off unless SENT_ENABLED=1.
 * Only a listed phone number and a template id leave Stillpoint: no names, times or session details.
 * Requires the member's opt-in AND the number in SENT_ALLOWED_NUMBERS. Simulation unless SENT_LIVE=1.
 */
import { eq } from "drizzle-orm";
import { stillpointNotificationPreferences } from "../drizzle/schema";
import { getDb } from "./db";

export interface SentConfig { key: string; template: string; allowed: Set<string>; live: boolean }

export function sentConfig(env: NodeJS.ProcessEnv = process.env): SentConfig | null {
  if (env.SENT_ENABLED !== "1") return null;
  const key = env.SENT_API_KEY?.trim();
  const template = env.SENT_TEMPLATE_ID?.trim();
  const allowed = new Set((env.SENT_ALLOWED_NUMBERS ?? "").split(",").map((n) => n.trim()).filter(Boolean));
  if (!key || !template || allowed.size === 0) return null;
  return { key, template, allowed, live: env.SENT_LIVE === "1" };
}

export async function sendText(cfg: SentConfig, phone: string, idempotencyKey: string, fetcher: typeof fetch = fetch): Promise<boolean> {
  if (!cfg.allowed.has(phone)) return false;
  try {
    const res = await fetcher("https://api.sent.dm/v3/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": cfg.key, "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ to: [phone], channel: ["sms"], template: { id: cfg.template }, sandbox: !cfg.live }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.warn(`[sent] delivery failed: HTTP ${res.status}`);
    return res.ok;
  } catch (error) {
    console.warn(`[sent] delivery failed: ${error instanceof Error ? error.name : "error"}`);
    return false;
  }
}

/** Fire-and-forget, called after the booking transaction has committed. Never throws. */
export async function textMember(userId: number, idempotencyKey: string): Promise<void> {
  const cfg = sentConfig();
  if (!cfg) return;
  try {
    const db = await getDb();
    if (!db) return;
    const [prefs] = await db.select({ phone: stillpointNotificationPreferences.smsPhone, consentAt: stillpointNotificationPreferences.smsConsentAt })
      .from(stillpointNotificationPreferences).where(eq(stillpointNotificationPreferences.userId, userId)).limit(1);
    if (prefs?.phone && prefs.consentAt) await sendText(cfg, prefs.phone, idempotencyKey);
  } catch {
    console.warn("[sent] delivery skipped: preferences unavailable");
  }
}
