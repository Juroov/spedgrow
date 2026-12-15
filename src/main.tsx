import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'driver.js/dist/driver.css';
import 'sileo/styles.css';
import 'lenis/dist/lenis.css';
import './global.css';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
