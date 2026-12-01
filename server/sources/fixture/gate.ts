// The fixture call gate: every fixture port call (GitHub, Slack, and the LLM fixture provider through
// the composition root) passes through it, in this order:
//   1. the call is counted (CallCounters);
//   2. a matching fault, if any, is consumed; otherwise the result is computed from the current state;
//   3. the call waits at every matching unreleased barrier (so a delayed fetch returns the state it read
//      before the pause, as a slow live fetch would; barrier tests, INV-27);
//   4. the configured fixture latency elapses (A-6; 0 in tests);
//   5. the result is returned, or the fault's (or the read's own) error thrown.
// llm/ can't import sources/ (design §3), so the composition root hands `run` to the LLM fixture
// provider as a plain function.
import type { BarrierControl, CallCounters, FaultControl, FaultError, PortName } from './control.ts';
import { notImplemented } from '../stub.ts';

/** What a call is about, for fault and barrier matching. */
export interface FixtureCall {
  readonly port: PortName;
  readonly method: string;
  readonly channelId?: string;
  readonly rootTs?: string;
  readonly prNumber?: number;
}

export interface FixtureGate {
  readonly faults: FaultControl;
  readonly barriers: BarrierControl;
  readonly counters: CallCounters;
  /** Runs one port call through the gate; `toError` turns an injected fault into the port's error. */
  run<T>(call: FixtureCall, compute: () => T, toError: (fault: FaultError) => Error): Promise<T>;
}

export interface FixtureLatency {
  readonly github: number;
  readonly slack: number;
  readonly llm: number;
}

export function createFixtureGate(_options?: { readonly latencyMs?: FixtureLatency }): FixtureGate {
  return notImplemented('createFixtureGate');
}
