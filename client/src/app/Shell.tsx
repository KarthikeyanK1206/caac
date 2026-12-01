// The shell (D7, D9): the `</>` mark, the navigation in the approved order with fixed Lucide icons, the
// Review queue badge (= Needs review, DR3-2), the persona chip (read-only in study sessions, D10), and
// the main landmark.
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import type { Persona } from '#shared/dto/session.ts';
import { label } from '#shared/vocabulary.ts';
import type { VocabularyKey } from '#shared/vocabulary.ts';
import { Icon } from '../components/Icon.tsx';
import { StatusChip } from '../components/StatusChip.tsx';
import { tk, t } from '../lib/text.ts';
import { useApp, useErrorRouter } from './context.tsx';

const NAV: Array<{ to: string; key: VocabularyKey; icon: 'history' | 'git-merge' | 'list-checks' | 'network' }> = [
  { to: '/catchup', key: 'nav.catchup', icon: 'history' },
  { to: '/decisions', key: 'nav.decisions', icon: 'git-merge' },
  { to: '/review-queue', key: 'nav.review_queue', icon: 'list-checks' },
  { to: '/dependencies', key: 'nav.dependencies', icon: 'network' },
];

export function Shell({ children }: { children: ReactNode }) {
  const { api, revision } = useApp();
  const location = useLocation();
  const [badge, setBadge] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    api.call('reviewQueue', { query: { tab: 'needs_review', type: 'all' } }).then(
      (r) => live && setBadge(r.counts.needs_review.all),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [api, revision, location.pathname]);

  return (
    <div className="shell">
      <header className="sidebar">
        <div className="brand" data-brand-mark>
          <Icon name="code-xml" size={28} />
        </div>
        <nav className="nav">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to}>
              <Icon name={item.icon} size={20} />
              <span>{tk(item.key)}</span>
              {item.to === '/review-queue' && badge ? (
                <>
                  {' '}
                  <span className="badge">{badge}</span>
                </>
              ) : null}
            </NavLink>
          ))}
        </nav>
        <PersonaChip />
      </header>
      <main className="main">{children}</main>
    </div>
  );
}

function PersonaChip() {
  const { api, me, setMe, bump } = useApp();
  const route = useErrorRouter();
  const navigate = useNavigate();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const locked = me?.studyLocked ?? false;

  useEffect(() => {
    if (locked) return;
    let live = true;
    api.call('personas').then(
      (r) => live && setPersonas(r.personas),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [api, locked]);

  if (!me?.persona) return null;
  if (locked) {
    return (
      <div className="persona">
        <span>{me.persona.displayName}</span>
        <span className="muted small">{me.persona.role}</span>
        <StatusChip label={label('session.persona_locked')} />
      </div>
    );
  }
  return (
    <div className="persona">
      <select
        aria-label={t('enter.choose_persona')}
        value={me.persona.id}
        onChange={(event) => {
          api.call('selectPersona', { body: { personaId: event.target.value } }).then(
            (next) => {
              setMe(next);
              bump();
              navigate('/catchup');
            },
            route,
          );
        }}
      >
        {(personas.length > 0 ? personas : [me.persona]).map((p) => (
          <option key={p.id} value={p.id}>
            {`${p.displayName} · ${p.role}`}
          </option>
        ))}
      </select>
    </div>
  );
}
