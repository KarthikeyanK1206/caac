// STUB (tests first): the fake provider.
import type { LlmProviderError, LlmProvider, LlmRequest } from './provider.ts';

export type FakeStep =
  | { readonly output: unknown; readonly usage?: { readonly inputTokens: number; readonly outputTokens: number }; readonly delayMs?: number }
  | { readonly error: LlmProviderError; readonly delayMs?: number }
  | { readonly crash: true };

export interface FakeProvider extends LlmProvider {
  readonly requests: readonly LlmRequest[];
  readonly inFlight: number;
  readonly maxInFlight: number;
}

export function createFakeProvider(_script: readonly FakeStep[] | ((request: LlmRequest, index: number) => FakeStep)): FakeProvider {
  return { name: 'fake', complete: () => Promise.reject(new Error('stub')), requests: [], inFlight: 0, maxInFlight: 0 };
}
