import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

const isCapacitorNative =
  typeof window !== 'undefined' && 'Capacitor' in window;

if ('serviceWorker' in navigator && import.meta.env.PROD && !isCapacitorNative) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
