// Patch-derived contract diff (design §6; OVC7, R2-2, R2-5, V10, V-20, OV4-5, K-4). Pure: no I/O.
import type { ChangeKind, HttpMethod, ImpactUncertainReason } from '#shared/enums.ts';
import type { LabelRef } from '#shared/vocabulary.ts';
import { notImplemented } from './stub.ts';

/** The PR files entry for the configured contract path (GitHub's PR files API). */
export interface ContractFileEntry {
  readonly status: 'added' | 'modified' | 'removed' | 'renamed';
  readonly additions: number;
  readonly deletions: number;
  /** GitHub's bare `@@` hunks; null when GitHub omits it (K-4). */
  readonly patch: string | null;
}

export type ContractUncertainReason = Extract<
  ImpactUncertainReason,
  'patch_missing' | 'patch_truncated' | 'patch_not_applicable' | 'patch_diff_disagree' | 'external_ref' | 'contract_unparsable'
>;

export type BaseReconstruction =
  | { readonly ok: true; readonly baseText: string; readonly changedLines: readonly string[] }
  | { readonly ok: false; readonly reason: 'patch_missing' | 'patch_truncated' | 'patch_not_applicable' };

export function reconstructBase(_headText: string, _file: ContractFileEntry): BaseReconstruction {
  return notImplemented('reconstructBase', 'WP2');
}

export type ContractDocument = Readonly<Record<string, unknown>>;

export type ParsedContract =
  | { readonly ok: true; readonly doc: ContractDocument | null }
  | { readonly ok: false; readonly reason: 'external_ref' | 'contract_unparsable'; readonly externalRefs: readonly string[] };

/** File and URL readers handed to the ref parser. Production readers throw; tests may count calls (INV-30). */
export interface ContractReaders {
  file(url: string): never;
  http(url: string): never;
}

export async function parseContract(_text: string | null, _readers?: ContractReaders): Promise<ParsedContract> {
  return notImplemented('parseContract', 'WP2');
}

export interface ContractDiffInput {
  /** The configured contract file at the PR's head.sha; null when it doesn't exist there. */
  readonly headText: string | null;
  /** The PR's files entry for the contract path; null when the PR doesn't touch the contract. */
  readonly file: ContractFileEntry | null;
}

export type ContractDiff =
  | { readonly status: 'untouched' }
  | { readonly status: 'uncertain'; readonly reason: ContractUncertainReason; readonly externalRefs: readonly string[] }
  | { readonly status: 'diffed'; readonly base: ContractDocument | null; readonly head: ContractDocument | null; readonly changedLines: readonly string[] };

export async function contractDiff(_input: ContractDiffInput, _readers?: ContractReaders): Promise<ContractDiff> {
  return notImplemented('contractDiff', 'WP2');
}

export interface OperationRef {
  readonly method: HttpMethod;
  readonly pathTemplate: string;
}

export interface FieldChange {
  readonly kind: ChangeKind;
  readonly old: string | null;
  readonly new: string | null;
  readonly possibleRename: boolean;
}

export type OperationDiff =
  | { readonly operation: OperationRef; readonly status: 'untouched' }
  | { readonly operation: OperationRef; readonly status: 'uncertain'; readonly reason: ContractUncertainReason }
  | { readonly operation: OperationRef; readonly status: 'diffed'; readonly changes: readonly FieldChange[]; readonly otherChanges: readonly string[] };

export function diffOperation(_diff: ContractDiff, _operation: OperationRef): OperationDiff {
  return notImplemented('diffOperation', 'WP2');
}

export function operationChanged(_diff: OperationDiff): boolean {
  return notImplemented('operationChanged', 'WP2');
}

export function changedOperations(_diff: ContractDiff): OperationRef[] {
  return notImplemented('changedOperations', 'WP2');
}

export function changedIdentifiers(_diff: ContractDiff): string[] {
  return notImplemented('changedIdentifiers', 'WP2');
}

export function contractDiffDigest(_operations: readonly OperationDiff[]): string {
  return notImplemented('contractDiffDigest', 'WP2');
}

export function hunkDigest(_diff: ContractDiff): string {
  return notImplemented('hunkDigest', 'WP2');
}

export function citableFields(_changes: readonly FieldChange[]): string[] {
  return notImplemented('citableFields', 'WP2');
}

export function changeLabel(_change: FieldChange): LabelRef {
  return notImplemented('changeLabel', 'WP2');
}
