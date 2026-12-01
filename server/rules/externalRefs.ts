// The external-$ref walk (design §6 parsing; R2-5, V-20, INV-30). Pure.
import { notImplemented } from './stub.ts';

/** Every `$ref` value in the document that doesn't start with `#/`. Cycle-safe. */
export function findExternalRefs(_doc: unknown): string[] {
  return notImplemented('findExternalRefs', 'WP2');
}
