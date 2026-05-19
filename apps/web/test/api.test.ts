import { describe, expect, it } from "vitest";

describe("environment", () => {
  it("keeps API URL configurable", () => {
    expect(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").toContain("http");
  });
});
