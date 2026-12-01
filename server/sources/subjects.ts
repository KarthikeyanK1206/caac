// Subject reads (plan §8 step 5; design §4 `source_observation`, §9 item 4): one fetch of a Slack thread,
// a PR or a component's files, returned as what installObservation needs (commands/pipeline-api
// ObservationOutcome, minus `expectedObservationNo`, which the pipeline reads before the fetch).
// A pinned-revision read (a citation's component commit, an assessment's PR head) reports its outcome
// only and has no fingerprint, so it can never install one (W2, OV5-5).
import type { PrState } from '#shared/enums.ts';
import type { FileAtRef, GitHubPort, PullDetail, PullFile, SlackMessage, SlackPort } from './ports.ts';
import type { ReferencedThread } from './discovery.ts';
import type { ComponentFile } from './fingerprints.ts';
import { notImplemented } from './stub.ts';

export type ThreadObservation =
  | {
      readonly kind: 'observed';
      readonly fingerprint: string;
      readonly messageDigests: Readonly<Record<string, string>>;
      readonly messages: readonly SlackMessage[];
    }
  | { readonly kind: 'deleted'; readonly code: string }
  | { readonly kind: 'failed'; readonly code: string };

export async function observeThread(
  _slack: SlackPort,
  _channelId: string,
  _rootTs: string,
  _options: { readonly maxPages: number },
): Promise<ThreadObservation> {
  return notImplemented('observeThread');
}

export type PullObservation =
  | {
      readonly kind: 'observed';
      readonly fingerprint: string;
      readonly prState: PrState;
      readonly baseRef: string;
      /** Every thread the title and body link to, allowlisted or not (X-5). IDs only. */
      readonly referencedThreads: readonly ReferencedThread[];
      readonly pull: PullDetail;
      readonly files: readonly PullFile[];
    }
  | { readonly kind: 'failed'; readonly code: string };

export async function observePull(_github: GitHubPort, _number: number, _options: { readonly workspaceDomain: string }): Promise<PullObservation> {
  return notImplemented('observePull');
}

export type ComponentObservation =
  | {
      readonly kind: 'observed';
      readonly fingerprint: string;
      readonly branch: string;
      readonly headSha: string;
      readonly files: readonly ComponentFile[];
      /** Mapped paths with no file at head (positive evidence, V-25). */
      readonly missingPaths: readonly string[];
    }
  | { readonly kind: 'failed'; readonly code: string };

/** The component's mapped paths at default-branch head. */
export async function observeComponent(_github: GitHubPort, _paths: readonly string[]): Promise<ComponentObservation> {
  return notImplemented('observeComponent');
}

export type PinnedRead =
  | { readonly kind: 'pinned_read'; readonly ok: true; readonly file: FileAtRef | null }
  | { readonly kind: 'pinned_read'; readonly ok: false; readonly code: string };

export async function readPinnedFile(_github: GitHubPort, _path: string, _sha: string): Promise<PinnedRead> {
  return notImplemented('readPinnedFile');
}
