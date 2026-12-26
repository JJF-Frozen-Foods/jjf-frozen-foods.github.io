'use strict';
// Offline support for the shared JJF SOP library.
// Pages and data: network first, saved copy when offline.
// PDFs: saved copy first (each file URL carries its content version).
const VERSION = 'd5d9a82bf6';
const SHELL = 'jjf-sop-shell-' + VERSION;
const DOCS = 'jjf-sop-docs';
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const CDN = 'jjf-sop-cdn-' + PDFJS.split('/').filter(Boolean).pop();
const SHELL_FILES = ["./", "index.html", "reader.html", "training.html", "data/library.json?v=d5d9a82bf6", "manifest.webmanifest", "static/app.css?v=d5d9a82bf6", "static/documents.css?v=d5d9a82bf6", "static/site.css?v=d5d9a82bf6", "static/site.js?v=d5d9a82bf6", "static/hirac-qr.png", "static/icon-180.png", "static/icon-192.png", "static/icon-512.png", "static/icon-maskable-512.png", "static/logo.png", "static/nmis-qr.png", "static/training-qr.png"];
const CDN_FILES = [PDFJS + 'pdf.min.js', PDFJS + 'pdf.worker.min.js'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    await (await caches.open(SHELL)).addAll(SHELL_FILES);
    const cdn = await caches.open(CDN);
    for (const url of CDN_FILES) {
      try {
        if (!await cdn.match(url)) {
          const response = await fetch(url, {mode: 'cors'});
          if (response.ok) await cdn.put(url, response);
        }
      } catch (error) {}
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if ((key.startsWith('jjf-sop-shell-') && key !== SHELL) || (key.startsWith('jjf-sop-cdn-') && key !== CDN)) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.href.startsWith(PDFJS)) { event.respondWith(fromCdn(request)); return; }
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (url.pathname.slice(scope.pathname.length).startsWith('files/')) event.respondWith(fromFiles(request, url));
  else event.respondWith(fromNetwork(request, url));
});

async function fromCdn(request) {
  const cache = await caches.open(CDN);
  const saved = await cache.match(request.url);
  if (saved) return saved;
  const response = await fetch(request.url, {mode: 'cors'});
  if (response.ok) cache.put(request.url, response.clone()).catch(() => {});
  return response;
}

async function fromFiles(request, url) {
  // Part requests come from the PDF reader while a file streams in; a saved
  // whole file must never answer them, so they always go to the network.
  if (request.headers.has('range')) return fetch(request);
  const cache = await caches.open(DOCS);
  const saved = await cache.match(request.url);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.status === 200 && url.pathname.endsWith('.pdf')) cache.put(request.url, response.clone()).catch(() => {});
  return response;
}

async function fromNetwork(request, url) {
  const cache = await caches.open(SHELL);
  // Pages are saved without their ?doc= or ?q= so one copy serves every document.
  const page = request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  const key = page ? url.origin + url.pathname : request.url;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(request, {signal: controller.signal}).finally(() => clearTimeout(timer));
    if (response.status === 200) cache.put(key, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const saved = await cache.match(key) || await cache.match(request, {ignoreSearch: true});
    if (saved) return saved;
    if (page) {
      const index = await cache.match(new URL('index.html', self.registration.scope).href);
      if (index) return index;
    }
    return Response.error();
  }
}
