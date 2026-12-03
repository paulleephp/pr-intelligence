/**
 * GET /health (P18, #68): the live check that deploy/release.sh, deploy/check-site.sh and uptime
 * monitors load. It reports which commit is running and never calls GitHub, so it keeps working
 * when GitHub is down.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/health/route";

// connection() throws outside a real request; here it only needs to have been awaited.
const { mockConnection } = vi.hoisted(() => ({ mockConnection: vi.fn(async () => {}) }));

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: mockConnection,
}));

describe("GET /health", () => {
  // Rejects, so a call fails the test instead of reaching the network.
  const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network call"));

  beforeEach(() => {
    vi.stubEnv("RELEASE_SHA", "5c858e2a1b");
    fetchSpy.mockClear();
    mockConnection.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 200 with status ok and the running commit", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual({ status: "ok", release: "5c858e2a1b" });
  });

  it("is never cached", async () => {
    expect((await GET()).headers.get("cache-control")).toBe("no-store");
  });

  // Without connection(), Next.js runs the handler once at build time and serves that response.
  it("runs on each request, not once at build time", async () => {
    await GET();

    expect(mockConnection).toHaveBeenCalledOnce();
  });

  it("doesn't call GitHub (or anything else over the network)", async () => {
    await GET();

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
