// Client entry point. The dev server uses the typed fake API until WP5 serves the real routes (tier 5.G;
// set VITE_API=http to use the server); a production build always talks to the server. The fake is
// loaded with a dynamic import, so it is not in the production bundle.
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import './styles/tokens.css';
import './styles/app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { createHttpApi } from './api/client.ts';
import type { Api } from './api/types.ts';
import { App } from './app/App.tsx';

async function chooseApi(): Promise<Api> {
  if (import.meta.env.DEV && import.meta.env.VITE_API !== 'http') {
    const { createFakeApi } = await import('./api/fake/fakeApi.ts');
    return createFakeApi({ latencyMs: 150 });
  }
  return createHttpApi();
}

const root = document.getElementById('root');
if (root) {
  void chooseApi().then((api) => {
    createRoot(root).render(
      <StrictMode>
        <BrowserRouter>
          <App api={api} />
        </BrowserRouter>
      </StrictMode>,
    );
  });
}
