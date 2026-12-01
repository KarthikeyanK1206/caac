// Facilitator routes (W6; FR-EV-02…05; TB4): a separate admin claim on the same cookie.
import type { SessionPayload } from '#shared/session.ts';
import type { Registrar } from '../types.ts';
import { HttpError, unwrap } from '../errors.ts';
import { secretsEqual, writeSession } from '../session.ts';

export function registerAdminRoutes({ define, deps }: Registrar): void {
  const { config, queries, admin } = deps;

  define('adminLogin', ({ body, session, reply }) => {
    if (!secretsEqual((body as { adminCode: string }).adminCode, config.adminCode)) throw new HttpError('UNAUTHENTICATED', 'That facilitator code is not right.');
    const settings = queries.getSettings();
    // A session from before a reset keeps no persona: the claim does not revive it.
    const fresh = session !== null && session.epoch === settings.epoch;
    const next: SessionPayload = { epoch: settings.epoch, admin: true, ...(fresh && session.persona !== undefined ? { persona: session.persona } : {}) };
    writeSession(reply, next);
    return queries.getAdminState();
  });

  define('adminState', () => queries.getAdminState());

  define('adminReset', ({ body, reply }) => {
    const { epoch } = unwrap(admin.reset(body as { mode: 'fixture' | 'live'; variant: 'none' | '5a' | '5b'; studyPersonaId: string | null }));
    const settings = queries.getSettings();
    // The facilitator's own session moves to the new epoch, locked to the study persona if one was set.
    writeSession(reply, { epoch, admin: true, ...(settings.studyPersonaId !== null ? { persona: settings.studyPersonaId } : {}) });
    return queries.getAdminState();
  });
}
