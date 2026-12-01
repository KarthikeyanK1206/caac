// STUB (tests first): concurrency limit.
export interface Limiter {
  acquire(signal?: AbortSignal): Promise<() => void>;
  readonly active: number;
  readonly queued: number;
}

export function createLimiter(_max: number): Limiter {
  return { acquire: () => Promise.resolve(() => {}), active: 0, queued: 0 };
}
