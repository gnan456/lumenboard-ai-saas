import { describe, expect, it } from "vitest";
import { registerSchema } from "../src";

describe("registerSchema", () => {
  it("normalizes email addresses", () => {
    const input = registerSchema.parse({
      name: "Maya Chen",
      organizationName: "Northstar Labs",
      email: "MAYA@EXAMPLE.COM",
      password: "super-secure-password"
    });

    expect(input.email).toBe("maya@example.com");
  });
});
