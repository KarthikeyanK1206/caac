// Attempt limits for the access and admin codes (design §11): a global cap and a per-IP cap per minute, high
// enough for a shared campus NAT. A fixed one-minute window on the injected clock, so tests step time rather
// than wait. A refused attempt counts toward neither cap again; only admitted attempts do.
import type { Clock } from '#shared/clock.ts';

const WINDOW_MS = 60_000;

interface Window {
  start: number;
  count: number;
}

export interface AttemptLimiter {
  /** True when this attempt is admitted (and counted). */
  admit(ip: string): boolean;
}

export function createAttemptLimiter(clock: Clock, caps: { readonly global: number; readonly perIp: number }): AttemptLimiter {
  const global: Window = { start: 0, count: 0 };
  const byIp = new Map<string, Window>();
  const current = (w: Window, now: number): Window => {
    if (now - w.start >= WINDOW_MS) {
      w.start = now;
      w.count = 0;
    }
    return w;
  };
  return {
    admit(ip) {
      const now = Date.parse(clock.now());
      // Drop windows that have lapsed, so the map never grows past one minute of addresses.
      for (const [key, w] of byIp) if (now - w.start >= WINDOW_MS) byIp.delete(key);
      const g = current(global, now);
      const w = current(byIp.get(ip) ?? { start: now, count: 0 }, now);
      if (g.count >= caps.global || w.count >= caps.perIp) {
        byIp.set(ip, w);
        return false;
      }
      g.count += 1;
      w.count += 1;
      byIp.set(ip, w);
      return true;
    },
  };
}
