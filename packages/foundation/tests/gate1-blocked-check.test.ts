import { describe, expect, it } from "vitest";

describe("temporary Gate 1 blocked-merge test", () => {
  it("intentionally fails so the required Linux verification check blocks merge", () => {
    expect(true).toBe(false);
  });
});
