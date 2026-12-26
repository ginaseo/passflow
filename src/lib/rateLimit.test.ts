import { describe, expect, it } from "vitest";
import { getClientId, isRateLimited, MAX_REQUESTS_PER_WINDOW } from "./rateLimit";

describe("isRateLimited", () => {
  it("상한을 넘은 클라이언트만 막고, 다음 구간에는 다시 허용한다", () => {
    const now = 1_000_000;
    for (let i = 0; i < MAX_REQUESTS_PER_WINDOW; i++) {
      expect(isRateLimited("a", now)).toBe(false);
    }
    expect(isRateLimited("a", now)).toBe(true);
    expect(isRateLimited("b", now)).toBe(false);
    expect(isRateLimited("a", now + 60_000)).toBe(false);
  });

  it("위조 가능한 x-forwarded-for는 식별에 쓰지 않는다", () => {
    expect(getClientId(new Headers({ "x-forwarded-for": "1.1.1.1" }))).toBe("unknown");
    expect(getClientId(new Headers({ "cf-connecting-ip": "2.2.2.2" }))).toBe("2.2.2.2");
  });
});
