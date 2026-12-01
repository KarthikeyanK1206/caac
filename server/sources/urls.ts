// URL builders (plan §8 step 7; INV-14, PC §4.12): every user-visible link is built here from source IDs,
// for allowlisted hosts only (github.com and the configured `<workspace>.slack.com`). Model text never
// becomes a link. Each ID is validated and each path segment encoded, and the built URL's host is checked
// against the allowlist, so no input can change the host.
//
// The Slack permalink format (`/archives/<channel>/p<ts without the dot>`, plus `?thread_ts=…&cid=…` for a
// reply) is **provisional until E-1** step 1 compares it with a copied link and `chat.getPermalink`.
import { notImplemented } from './stub.ts';

export const GITHUB_HOST = 'github.com';

/** True until E-1 confirms the permalink format (plan §7.2). */
export const SLACK_PERMALINK_FORMAT_PROVISIONAL = true;

export interface UrlBuilderConfig {
  /** `<workspace>.slack.com` (config/sources.json). */
  readonly slackWorkspaceDomain: string;
  readonly githubOwner: string;
  readonly githubRepo: string;
}

export interface UrlBuilders {
  /** A message's permalink; pass the thread's root ts for a reply. */
  slackPermalink(channelId: string, ts: string, threadTs?: string | null): string;
  pullRequest(number: number): string;
  pullRequestFiles(number: number): string;
  /** A file at a commit, optionally with a line range. */
  fileAtCommit(path: string, sha: string, lines?: { readonly start: number; readonly end: number }): string;
  /** A task (an issue). */
  issue(number: number): string;
}

/** Throws SourceGuardError('host_not_allowlisted') for a workspace domain outside `*.slack.com`. */
export function createUrlBuilders(_config: UrlBuilderConfig): UrlBuilders {
  return notImplemented('createUrlBuilders');
}

/** True only for an https URL on one of `hosts`. */
export function isAllowlistedUrl(_url: string, _hosts: readonly string[]): boolean {
  return notImplemented('isAllowlistedUrl');
}
