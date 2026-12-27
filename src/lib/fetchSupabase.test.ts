import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSupabase } from "./fetchSupabase";

describe("payment request headers", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each(["paystack-checkout", "paystack-verify", "provision-clerk-profile"])(
    "preserves request content and only omits client info for payments (%s)", async endpoint => {
      const send = vi.fn<typeof fetch>().mockResolvedValue(new Response());
      vi.stubGlobal("fetch", send);
      const headers = new Headers({ "X-Client-Info": "synthetic", "Content-Type": "application/json" });
      await fetchSupabase(new URL("https://example.test/functions/v1/" + endpoint), {
        method: "POST", headers, body: "{}",
      });
      const init = send.mock.calls[0][1];
      const sent = new Headers(init?.headers);
      expect(sent.has("x-client-info")).toBe(!endpoint.startsWith("paystack-"));
      expect(sent.get("content-type")).toBe("application/json");
      expect(init?.body).toBe("{}");
      expect(headers.has("x-client-info")).toBe(true);
    },
  );
});
