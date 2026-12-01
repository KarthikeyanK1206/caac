// The fixture world: the scenario's Slack and GitHub state rebased on a reset time, with the timeline
// mutations of the fixture-control interface. The fixture adapters read it through the gate.
import type { ClockPort, PullDetail, PullFile, SlackMessage } from '../ports.ts';
import type { TimelineControl } from './control.ts';
import type { IssueListingItem } from '../normalize.ts';
import type { FixtureScenario } from './scenario.ts';
import { notImplemented } from '../stub.ts';

export type ThreadLookup =
  | { readonly kind: 'ok'; readonly messages: readonly SlackMessage[] }
  | { readonly kind: 'channel_not_found' }
  | { readonly kind: 'thread_not_found' };

export interface SlackWorld {
  channel(channelId: string): { readonly id: string; readonly name: string } | null;
  /** Visible roots (incl. deletion placeholders) newest first; null for an unknown channel. */
  roots(channelId: string): readonly SlackMessage[] | null;
  /** The root then every visible reply, oldest first. */
  thread(channelId: string, rootTs: string): ThreadLookup;
}

export interface GitHubWorld {
  readonly owner: string;
  readonly name: string;
  defaultBranchHead(): { readonly branch: string; readonly sha: string };
  /** Visible PRs (created at or before now). */
  pulls(): readonly PullDetail[];
  pull(number: number): PullDetail | null;
  pullFiles(number: number): readonly PullFile[] | null;
  /** The files at a ref (the default branch name, or a current or earlier main or PR head SHA). */
  filesAt(ref: string): ReadonlyMap<string, string> | null;
  /** The PR whose current or earlier head is `ref`, if any (fault matching). */
  pullForRef(ref: string): number | null;
  /** The raw listing, PRs included as GitHub lists them. */
  issueListing(): readonly IssueListingItem[];
}

export interface FixtureWorld {
  readonly slack: SlackWorld;
  readonly github: GitHubWorld;
  readonly timeline: TimelineControl;
  readonly resetAt: string;
  /** Rebuilds the state from the scenario, rebased on `resetAt`; timeline mutations are discarded. */
  reset(resetAt: string): void;
}

export function createFixtureWorld(_scenario: FixtureScenario, _options: { readonly clock: ClockPort; readonly resetAt: string }): FixtureWorld {
  return notImplemented('createFixtureWorld');
}
