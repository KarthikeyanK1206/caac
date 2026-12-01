// The subjects each item type cites, for availability (design §9 item 9, X-5, W2). Pure.
import type { SubjectKind } from '#shared/enums.ts';
import { notImplemented } from './stub.ts';

/** slack_thread: `<channelId>:<rootTs>`; pr: the PR number; component: the component ID. */
export interface SubjectKey {
  readonly kind: SubjectKind;
  readonly id: string;
}

export type CitingItem =
  | { readonly type: 'decision'; readonly channelId: string; readonly rootTs: string }
  | { readonly type: 'link'; readonly channelId: string; readonly rootTs: string; readonly prNumber: number }
  | {
      readonly type: 'impact';
      readonly prNumber: number;
      readonly componentId: string;
      /** Every thread the PR's title and body reference, allowlisted or not (X-5). */
      readonly referencedThreads: ReadonlyArray<{ readonly channelId: string; readonly rootTs: string }>;
    };

export function threadSubject(_channelId: string, _rootTs: string): SubjectKey {
  return notImplemented('threadSubject', 'WP2');
}

export function prSubject(_prNumber: number): SubjectKey {
  return notImplemented('prSubject', 'WP2');
}

export function componentSubject(_componentId: string): SubjectKey {
  return notImplemented('componentSubject', 'WP2');
}

export function citedSubjects(_item: CitingItem): SubjectKey[] {
  return notImplemented('citedSubjects', 'WP2');
}
