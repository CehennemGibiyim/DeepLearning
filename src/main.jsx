import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './engine.css';
import './vision.css';

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      const showUpdate = (worker) => {
        if (document.getElementById('pwa-update')) return;
        const bar = document.createElement('div');
        bar.id = 'pwa-update';
        bar.setAttribute('role', 'status');
        bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:99;background:#1d2434;color:#eef1f8;border:1px solid #3a4358;border-radius:10px;padding:10px 14px;font:12px system-ui;display:flex;gap:10px;align-items:center;box-shadow:0 10px 30px rgba(0,0,0,.35)';
        bar.innerHTML = '<span>Yeni sürüm hazır.</span>';
        const btn = document.createElement('button');
        btn.textContent = 'Yenile';
        btn.style.cssText = 'background:#8667f3;color:#fff;border:0;border-radius:7px;padding:6px 12px;cursor:pointer;font:inherit';
        btn.addEventListener('click', () => worker.postMessage('SKIP_WAITING'));
        bar.appendChild(btn);
        document.body.appendChild(bar);
      };
      if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate(worker);
        });
      });
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; window.location.reload(); } });
    }).catch(() => {});
  });
}
