// STUB (tests first): the report-keys LLM provider. WP7 implements it next.
import type { Variant } from '#shared/enums.ts';
import type { LlmProvider, LlmRequest, LlmResponse } from '../../../server/llm/providers/provider.ts';
import type { LlmDrafts, RecordedLlmCall, Scenario } from '../../../scripts/fixture-tools.ts';

export class DraftLlmProvider implements LlmProvider {
  readonly name = 'fake' as const;
  constructor(_scenario: Scenario, _drafts: LlmDrafts) {}
  setVariant(_variant: Variant): void {}
  calls(): readonly RecordedLlmCall[] {
    return [];
  }
  async complete(_request: LlmRequest): Promise<LlmResponse> {
    return { output: null, usage: { inputTokens: 0, outputTokens: 0 }, latencyMs: 0 };
  }
}
