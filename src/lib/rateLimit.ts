const WINDOW_MS = 60_000;
export const MAX_REQUESTS_PER_WINDOW = 300;

let windowStart = 0;
const counts = new Map<string, number>();

// ponytail: 프로세스 메모리 기준 고정 구간 카운터. 인스턴스를 늘리면 Redis 등 공용 저장소로 옮긴다.
export function isRateLimited(clientId: string, now = Date.now()): boolean {
  if (now - windowStart >= WINDOW_MS) {
    windowStart = now;
    counts.clear();
  }
  const count = (counts.get(clientId) ?? 0) + 1;
  counts.set(clientId, count);
  return count > MAX_REQUESTS_PER_WINDOW;
}

// Render 앞단의 Cloudflare가 cf-connecting-ip를 덮어쓴다. x-forwarded-for의 첫 값은
// 클라이언트가 위조할 수 있어 쓰지 않는다.
export function getClientId(headers: Headers): string {
  return headers.get("cf-connecting-ip") ?? "unknown";
}
