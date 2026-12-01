// The real clock and the fake clock (design §3: sources/ owns the clock). Times are ISO-8601 UTC.
// The fake clock only moves when a test moves it (fixture-control interface, plan §6 step 6).
import type { FakeClock } from './fixture/control.ts';
import type { ClockPort } from './ports.ts';
import { notImplemented } from './stub.ts';

export const realClock: ClockPort = {
  now: () => notImplemented('realClock'),
};

export function createFakeClock(_startIso: string): FakeClock {
  return notImplemented('createFakeClock');
}
