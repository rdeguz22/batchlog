import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Global styles load first, so each screen's stylesheet can override them.
import '@fontsource-variable/figtree';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import './styles.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
