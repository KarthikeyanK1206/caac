// A fixture scenario in memory: the hand-written Slack and GitHub fixtures in the frozen formats
// (shared/fixtures/*), plus the file contents that live beside them (files/main/<path>,
// files/pr-<n>/<path>). parseFixtureScenario validates the formats and the cross-file consistency the
// adapters rely on, and fails fast with every problem listed.
import type { z } from 'zod';
import type { issuesFixtureSchema, PrFixture, repoFixtureSchema } from '#shared/fixtures/github.ts';
import type { SlackThreadFixture, slackChannelsFixtureSchema } from '#shared/fixtures/slack.ts';
import { notImplemented } from '../stub.ts';

export type RepoFixture = z.infer<typeof repoFixtureSchema>;
export type IssuesFixture = z.infer<typeof issuesFixtureSchema>;
export type SlackChannelsFixture = z.infer<typeof slackChannelsFixtureSchema>;
export type { PrFixture, SlackThreadFixture };

export interface FixtureScenario {
  readonly slack: {
    readonly channels: SlackChannelsFixture;
    readonly threads: readonly SlackThreadFixture[];
  };
  readonly github: {
    readonly repo: RepoFixture;
    readonly issues: IssuesFixture;
    readonly prs: readonly PrFixture[];
    /** The default branch's file contents at reset time, by path (files/main/<path>). */
    readonly mainFiles: Readonly<Record<string, string>>;
    /** Each PR's head file contents, by PR number then path (files/pr-<n>/<path>). */
    readonly prFiles: Readonly<Record<number, Readonly<Record<string, string>>>>;
  };
}

export class FixtureScenarioError extends Error {
  readonly problems: readonly string[];
  constructor(problems: readonly string[]) {
    super(`invalid fixture scenario:\n- ${problems.join('\n- ')}`);
    this.name = 'FixtureScenarioError';
    this.problems = problems;
  }
}

/** Validates every part against its shared schema and the cross-file rules; throws FixtureScenarioError. */
export function parseFixtureScenario(_input: unknown): FixtureScenario {
  return notImplemented('parseFixtureScenario');
}
