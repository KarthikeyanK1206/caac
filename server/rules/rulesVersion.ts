// The effective rules version (plan §9 step 9; design §6 fact key, OV-10). Pure.
import type { RulesConfig } from '#shared/config.ts';
import { notImplemented } from './stub.ts';

/** rules.json's declared version plus a digest of its content, so any threshold change changes it. */
export function effectiveRulesVersion(_config: RulesConfig): string {
  return notImplemented('effectiveRulesVersion', 'WP2');
}
