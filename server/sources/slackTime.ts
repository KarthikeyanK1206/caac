// Slack timestamps ("1700000000.000100": whole seconds, then six digits that make the ts unique within
// a channel) and their conversion to and from ISO-8601 UTC. Port windows, cursors' positions and message
// IDs are Slack ts strings; run windows are ISO times (design §4).
import { notImplemented } from './stub.ts';

/** The Slack ts at an ISO time (microseconds from the milliseconds). */
export function isoToSlackTs(_iso: string): string {
  return notImplemented('isoToSlackTs');
}

/** The ISO time of a Slack ts (millisecond precision). */
export function slackTsToIso(_ts: string): string {
  return notImplemented('slackTsToIso');
}

/** Orders two Slack ts strings: negative when a is earlier. */
export function compareSlackTs(_a: string, _b: string): number {
  return notImplemented('compareSlackTs');
}

/** An ISO time moved by a whole number of days (negative = earlier). */
export function addDays(_iso: string, _days: number): string {
  return notImplemented('addDays');
}
