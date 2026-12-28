import { describe, expect, it, vi } from "vitest";
import { sendText, sentConfig } from "./sent";

const env = { SENT_ENABLED: "1", SENT_API_KEY: "test-key", SENT_TEMPLATE_ID: "tpl-1", SENT_ALLOWED_NUMBERS: "+15555550100" };

describe("Sent texts", () => {
  it("is off unless fully configured and simulates by default", () => {
    expect(sentConfig({})).toBeNull();
    expect(sentConfig({ ...env, SENT_ALLOWED_NUMBERS: "" })).toBeNull();
    expect(sentConfig(env)?.live).toBe(false);
  });

  it("sends only the number and template, and only to listed numbers", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 202 }));
    const cfg = sentConfig(env)!;
    expect(await sendText(cfg, "+15555550199", "k", fetcher as typeof fetch)).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
    expect(await sendText(cfg, "+15555550100", "k", fetcher as typeof fetch)).toBe(true);
    const init = (fetcher.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(JSON.parse(String(init.body))).toEqual({ to: ["+15555550100"], channel: ["sms"], template: { id: "tpl-1" }, sandbox: true });
  });

  it("never throws on a network failure", async () => {
    const fetcher = (async () => { throw new TypeError("down"); }) as typeof fetch;
    expect(await sendText(sentConfig(env)!, "+15555550100", "k", fetcher)).toBe(false);
  });
});
