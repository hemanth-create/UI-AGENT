import { describe, expect, it, vi } from "vitest";
import { listSessions } from "./sync";

describe("sync local-only guard", () => {
  it("rejects remote endpoints before fetch", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    await expect(listSessions("https://example.com")).rejects.toThrow(
      "local HTTP loopback",
    );
    expect(fetchSpy).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });
});
