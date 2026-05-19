import { describe, expect, it } from "vitest";
import { signAccessToken, verifyAccessToken } from "../src/plugins/auth";

describe("auth tokens", () => {
  it("signs and verifies organization scoped access tokens", () => {
    const token = signAccessToken({
      sub: "user_123",
      organizationId: "org_123",
      role: "OWNER"
    });

    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe("user_123");
    expect(payload.organizationId).toBe("org_123");
  });
});
