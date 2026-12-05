/**
 * GET /health (P18, #68): the live check that deploy/release.sh, deploy/check-site.sh and uptime
 * monitors load. It reports which commit is running and never calls GitHub, so it keeps working
 * when GitHub is down.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";

const getHealth = () => app.request("/health");

describe("GET /health", () => {
  // Rejects, so a call fails the test instead of reaching the network.
  const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network call"));

  beforeEach(() => {
    vi.stubEnv("RELEASE_SHA", "5c858e2a1b");
    fetchSpy.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 200 with status ok and the running commit", async () => {
    const response = await getHealth();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual({ status: "ok", release: "5c858e2a1b" });
  });

  it("is never cached", async () => {
    expect((await getHealth()).headers.get("cache-control")).toBe("no-store");
  });

  it("doesn't call GitHub (or anything else over the network)", async () => {
    await getHealth();

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
