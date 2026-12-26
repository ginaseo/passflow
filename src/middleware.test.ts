import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "./middleware";

const request = () => new NextRequest("http://localhost/api/certificates");

describe("middleware 접근 제어", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("PASSFLOW_PUBLIC=true면 키가 있어도 쿠키 없이 통과한다", async () => {
    vi.stubEnv("PASSFLOW_ACCESS_KEY", "secret");
    vi.stubEnv("PASSFLOW_PUBLIC", "true");
    expect((await middleware(request())).status).toBe(200);
  });

  it("PASSFLOW_PUBLIC이 없으면 쿠키 없는 요청을 막는다", async () => {
    vi.stubEnv("PASSFLOW_ACCESS_KEY", "secret");
    vi.stubEnv("PASSFLOW_PUBLIC", "");
    expect((await middleware(request())).status).toBe(401);
  });

  it("production에서 키와 공개 설정이 모두 없으면 503", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PASSFLOW_ACCESS_KEY", "");
    vi.stubEnv("PASSFLOW_PUBLIC", "");
    expect((await middleware(request())).status).toBe(503);
  });
});
