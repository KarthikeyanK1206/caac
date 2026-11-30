// Client entry point. WP6 builds the screens against a typed fake API generated from shared/routes.ts;
// WP0 only provides the scaffold so the client typecheck, lint and component layer run.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <main />
    </StrictMode>,
  );
}
