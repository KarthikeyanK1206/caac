// GitHub REST → port shapes, shared by the fixture adapter now and the live adapter in Increment 2.
import type { PrState } from '#shared/enums.ts';
import type { Issue } from './ports.ts';
import { notImplemented } from './stub.ts';

/** An issue-listing item as GitHub returns it: PRs are issues too, marked by `pull_request` (PC §9, E-8). */
export interface IssueListingItem {
  readonly number: number;
  readonly title: string;
  readonly state: 'open' | 'closed';
  readonly assigneeLogins: readonly string[];
  readonly isPullRequest: boolean;
}

/** Tasks are issues: drop the PRs from a listing, sorted by number. */
export function issuesFromListing(_items: readonly IssueListingItem[]): Issue[] {
  return notImplemented('issuesFromListing');
}

/** GitHub's `state` (open/closed), `draft` and `merged` as one PR state. */
export function prStateOf(_pr: { readonly state: 'open' | 'closed'; readonly draft: boolean; readonly merged: boolean }): PrState {
  return notImplemented('prStateOf');
}
