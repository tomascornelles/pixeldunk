/* PixelDunk — Punto de entrada React (Fase 1) */
import React from 'react';
import ReactDOM from 'react-dom/client';
import { MatchScreen } from '@/ui/MatchScreen';

const root = document.getElementById('root');
if (!root) {
  throw new Error('No se encontró el elemento #root en index.html');
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <MatchScreen />
  </React.StrictMode>
);