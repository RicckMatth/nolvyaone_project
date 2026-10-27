/* Nolvya offline-safe PWA: no caching of private state, pages, APIs or sessions. */
'use strict';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  event.respondWith((async () => {
    try { return await fetch(request, {cache: 'no-store'}); }
    catch {
      return new Response('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#08121b"><title>Nolvya One — Sem conexão</title><style>body{font-family:system-ui,sans-serif;min-height:100dvh;margin:0;display:grid;place-items:center;background:#08121b;color:#eafff6;text-align:center;padding:22px}main{max-width:430px}h1{font-size:29px}p{color:#a4c9c0;line-height:1.65}a{color:#7cf4c2}</style></head><body><main><h1>✦ Você está sem conexão</h1><p>O Nolvya One não mantém dados privados em cache. Conecte-se para acessar seus projetos e evitar conflitos de edição.</p><a href="/">Tentar novamente</a></main></body></html>', {
        status: 503, headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control':'no-store'}
      });
    }
  })());
});
