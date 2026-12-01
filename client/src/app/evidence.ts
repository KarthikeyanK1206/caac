// Evidence in the app (C7, D5): excerpts come from GET /api/evidence/:ref; and the DR4-3 re-check of an
// expired item, which runs as soon as the item renders.
import { useEffect, useRef, useState } from 'react';
import type { EvidenceResponse } from '#shared/dto/evidence.ts';
import type { EvidenceState } from '#shared/enums.ts';
import type { EvidenceRef } from '#shared/evidence.ts';
import { encodeEvidenceRef } from '#shared/evidence.ts';
import { useLoad } from '../api/hooks.ts';
import type { Recheck } from '../components/ActionBar.tsx';
import { useAnnounce } from '../components/LiveRegion.tsx';
import { t } from '../lib/text.ts';
import { useApi } from './context.tsx';

export function useEvidence(ref: EvidenceRef | null) {
  const api = useApi();
  const key = ref ? encodeEvidenceRef(ref) : null;
  return useLoad<EvidenceResponse>(key ? () => api.call('evidence', { params: { ref: key } }) : null, [key]);
}

/**
 * DR4-3: an expired item re-fetches its evidence at once. `checking` while the fetches run; `ok` when
 * every subject is available (a deleted source doesn't block, X9); `failed` otherwise, announced in the
 * live region ("Couldn't check the evidence. Retry evidence is available."). Success is silent.
 */
export function useRecheck(evidenceState: EvidenceState, refs: readonly EvidenceRef[]): Recheck {
  const api = useApi();
  const announce = useAnnounce();
  const [state, setState] = useState<Recheck>('idle');
  const keys = refs.map((r) => encodeEvidenceRef(r)).join(',');
  const done = useRef<string | null>(null);

  useEffect(() => {
    if (evidenceState !== 'expired' || keys === '') {
      setState('idle');
      done.current = null;
      return;
    }
    if (done.current === keys) return;
    done.current = keys;
    let live = true;
    setState('checking');
    Promise.all(keys.split(',').map((ref) => api.call('evidence', { params: { ref } }))).then(
      (results) => {
        if (!live) return;
        const ok = results.every((r) => r.availability === 'available');
        setState(ok ? 'ok' : 'failed');
        if (!ok) announce(t('evidence.recheck_failed'));
      },
      () => {
        if (!live) return;
        setState('failed');
        announce(t('evidence.recheck_failed'));
      },
    );
    return () => {
      live = false;
      done.current = null;
    };
  }, [api, announce, evidenceState, keys]);

  return state;
}
