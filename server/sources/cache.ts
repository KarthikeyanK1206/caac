// The raw TTL cache (plan §8 step 8; design §3; C9, NFR-PR-03): Slack threads and GitHub PRs in memory
// only, never written anywhere, cleared on reset. Expiry is lazy (checked on read): no timers (INV-16).
import type { ClockPort, PullDetail, PullFile, SlackMessage } from './ports.ts';
import { notImplemented } from './stub.ts';

export interface TtlCache<V> {
  /** The value while younger than the TTL; an expired entry is dropped. */
  get(key: string): V | undefined;
  set(key: string, value: V): void;
  delete(key: string): void;
  clear(): void;
  /** Live (unexpired) entries. */
  readonly size: number;
}

export function createTtlCache<V>(_options: { readonly clock: ClockPort; readonly ttlMs: number }): TtlCache<V> {
  return notImplemented('createTtlCache');
}

export interface CachedPull {
  readonly pull: PullDetail;
  readonly files: readonly PullFile[];
}

/** Raw content per thread and per PR. */
export interface RawCache {
  readonly threads: TtlCache<readonly SlackMessage[]>;
  readonly pulls: TtlCache<CachedPull>;
  /** Called by reset (design §9 item 5). */
  clear(): void;
}

/** TTL from limits.evidence.ttlMinutes. */
export function createRawCache(_options: { readonly clock: ClockPort; readonly ttlMinutes: number }): RawCache {
  return notImplemented('createRawCache');
}

/** The thread key, which is also its subject ID (`<channelId>:<rootTs>`, commands/pipeline-api SubjectRef). */
export function threadKey(channelId: string, rootTs: string): string {
  return `${channelId}:${rootTs}`;
}

export function pullKey(number: number): string {
  return String(number);
}
