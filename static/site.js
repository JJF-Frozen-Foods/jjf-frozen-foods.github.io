'use strict';
// JJF SOP library: static copy of the web app's SOPs and protocols section.
// Library page: live search over titles, descriptions and full document text.
// Reader page: PDF.js reader that works on phones, or the text reading view.
(() => {
  const script = document.currentScript;
  const VERSION = script?.dataset.version || '';
  const PDFJS = script?.dataset.pdfjs || '';
  const DOCS = 'jjf-sop-docs';
  const $ = id => document.getElementById(id);
  const canCache = 'caches' in window && 'serviceWorker' in navigator && window.isSecureContext;
  let library = null;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const termsOf = q => fold(q).split(/\s+/).filter(Boolean);
  const fileUrl = f => `files/${encodeURIComponent(f.name)}?v=${f.v}`;
  const size = n => n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
  const catTitle = id => library.categories.find(c => c.id === id)?.title || '';

  function highlight(text, terms) {
    text = String(text || '');
    if (!terms.length) return esc(text);
    const re = new RegExp('(' + terms.map(reEsc).join('|') + ')', 'gi');
    return text.split(re).map((part, i) => i % 2 ? `<mark>${esc(part)}</mark>` : esc(part)).join('');
  }

  async function loadLibrary() {
    const response = await fetch(`data/library.json?v=${VERSION}`);
    if (!response.ok) throw Error('The document list could not be loaded.');
    library = await response.json();
    library.byId = new Map(library.documents.map(d => [d.id, d]));
    for (const d of library.documents) {
      d.sourceDocs = d.sources.map(id => library.byId.get(id)).filter(Boolean);
      d.parent = d.in_pack ? library.byId.get(d.in_pack) : null;
      d.visible = fold([d.title, d.description, d.status].join(' '));
      d.haystack = d.visible + ' ' + fold(d.text);
    }
    return library;
  }

  function setActiveNav(category) {
    for (const item of document.querySelectorAll('.nav-item[data-category]')) {
      const on = item.dataset.category === (category || '');
      item.classList.toggle('active', on);
      if (on) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
    }
  }

  function uniquePdfs() {
    const seen = new Map();
    for (const d of library.documents) for (const f of d.files) if (f.format === 'PDF') seen.set(f.name, f);
    return [...seen.values()];
  }

  function downloadLinks(d, cls, label) {
    return d.files.map(f => `<a class="${cls}" href="${fileUrl(f)}" download="${esc(f.download)}" aria-label="Download ${f.format}: ${esc(d.title)}">${label(f)}</a>`).join('');
  }

  // ---------- Library page ----------

  function snippet(d, terms) {
    const hidden = terms.filter(t => !d.visible.includes(t));
    if (!hidden.length || !d.text) return '';
    const text = d.text.replace(/\s+/g, ' ');
    const re = new RegExp(hidden.map(reEsc).join('|'), 'gi');
    const first = re.exec(text);
    if (!first) return '';
    let hits = 1;
    while (re.exec(text) && hits < 99) hits++;
    let start = Math.max(0, first.index - 70), end = Math.min(text.length, first.index + first[0].length + 120);
    if (start > 0) { const space = text.indexOf(' ', start); if (space > -1 && space < first.index) start = space + 1; }
    if (end < text.length) { const space = text.lastIndexOf(' ', end); if (space > first.index + first[0].length) end = space; }
    const piece = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
    return `<p class="match-snippet"><span>${hits > 1 ? `${hits >= 99 ? '99+' : hits} matches in the text` : 'Match in the text'}</span>${highlight(piece, terms)}</p>`;
  }

  function card(d, terms, query) {
    const q = query ? `&q=${encodeURIComponent(query)}` : '';
    const pdf = d.files.find(f => f.format === 'PDF');
    const format = d.combined ? `COMBINED PDF · ${d.sourceDocs.length} sources` : d.files.map(f => f.format).join(' + ');
    const label = d.blocks.length ? 'Read document' : d.combined ? 'Open combined PDF' : 'Open PDF';
    let html = `<article class="section-card document-card${d.latest ? ' latest' : ''}"><div class="document-meta"><span class="document-format">${esc(format)}</span>${d.latest ? '<span class="document-new">LATEST</span>' : ''}${d.status ? `<span class="document-status">${esc(d.status)}</span>` : ''}</div>`;
    html += `<h3>${highlight(d.title, terms)}</h3><p>${highlight(d.description, terms)}</p>${terms.length ? snippet(d, terms) : ''}<div class="document-actions">`;
    if (d.blocks.length || pdf) html += `<a class="button primary" href="reader.html?doc=${encodeURIComponent(d.id)}${q}">${label}</a>`;
    html += downloadLinks(d, 'button secondary', f => `Download ${f.format}`) + '</div>';
    if (d.sourceDocs.length) {
      const matches = s => terms.length && terms.every(t => s.haystack.includes(t));
      const open = d.sourceDocs.some(matches);
      html += `<details class="document-sources"${open ? ' open' : ''}><summary>Included documents and originals (${d.sourceDocs.length})</summary><ul>`;
      for (const s of d.sourceDocs) {
        html += `<li${matches(s) ? ' class="source-match"' : ''}><strong>${highlight(s.title, terms)}</strong>${s.status ? `<small>${esc(s.status)}</small>` : ''}<div class="source-links"><a href="reader.html?doc=${encodeURIComponent(s.id)}${q}" aria-label="Read original: ${esc(s.title)}">Read original</a>${downloadLinks(s, '', f => f.format)}</div></li>`;
      }
      html += '</ul></details>';
    }
    return html + '</article>';
  }

  function renderLibrary(updateUrl = true) {
    const query = $('q').value.trim().slice(0, 200), category = $('category').value, terms = termsOf(query);
    const primary = library.documents.filter(d => !d.in_pack);
    const rank = d => d.latest ? 0 : d.combined ? 1 : 2;
    const list = primary.filter(d => (!category || d.category === category) && terms.every(t => d.haystack.includes(t)))
      .sort((a, b) => rank(a) - rank(b));
    $('groups').innerHTML = library.categories.map(c => {
      const docs = list.filter(d => d.category === c.id);
      if (!docs.length) return '';
      return `<section class="document-group" aria-labelledby="g-${c.id}"><div class="document-group-heading"><h2 id="g-${c.id}">${esc(c.title)}</h2><span class="muted">${docs.length} document${docs.length === 1 ? '' : 's'}</span></div><div class="document-grid">${docs.map(d => card(d, terms, query)).join('')}</div></section>`;
    }).join('');
    $('count').textContent = `Showing ${list.length} of ${primary.length} entries${query ? ` for “${query}”` : ''}${category ? ` in ${catTitle(category)}` : ''}.`;
    $('empty').hidden = list.length > 0;
    $('clear').hidden = !query && !category;
    $('page-title').textContent = category ? catTitle(category) : 'SOPs and protocols';
    setActiveNav(category);
    if (updateUrl) {
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      if (category) params.set('category', category);
      history.replaceState(null, '', 'index.html' + (params.toString() ? '?' + params : ''));
    }
  }

  async function refreshOfflineBar() {
    const bar = $('offline-bar');
    if (!canCache || !bar) return;
    const files = uniquePdfs(), cache = await caches.open(DOCS);
    let saved = 0, remaining = 0;
    for (const f of files) { if (await cache.match(fileUrl(f))) saved++; else remaining += f.bytes; }
    bar.hidden = false;
    const button = $('save-all');
    if (saved === files.length) {
      $('offline-text').textContent = `All ${files.length} PDFs are saved on this device. They open even without internet.`;
      button.hidden = true;
    } else {
      $('offline-text').textContent = saved ? `${saved} of ${files.length} PDFs are saved on this device for offline reading.` : 'Save the PDFs on this device to read them without internet.';
      button.textContent = `Save all for offline (${size(remaining)})`;
      button.hidden = false;
    }
  }

  async function saveAll() {
    const button = $('save-all'), files = uniquePdfs(), cache = await caches.open(DOCS);
    button.disabled = true;
    navigator.storage?.persist?.().catch(() => {});
    let done = 0, failed = 0;
    for (const f of files) {
      const url = fileUrl(f);
      try {
        if (!await cache.match(url)) {
          const response = await fetch(url, {cache: 'no-store'});
          if (!response.ok) throw Error(response.status);
          await cache.put(url, response);
        }
      } catch (error) { failed++; }
      done++;
      $('offline-text').textContent = `Saving for offline reading… ${done} of ${files.length}`;
    }
    button.disabled = false;
    await refreshOfflineBar();
    if (failed) $('offline-text').textContent = `${failed} PDF${failed > 1 ? 's' : ''} could not be saved. Check the connection and try again.`;
  }

  async function pruneOldFiles() {
    if (!canCache) return;
    const current = new Set(library.documents.flatMap(d => d.files.map(f => new URL(fileUrl(f), location.href).href)));
    const cache = await caches.open(DOCS);
    for (const request of await cache.keys()) if (!current.has(request.url)) await cache.delete(request);
  }

  async function initLibrary() {
    const params = new URLSearchParams(location.search);
    try { await loadLibrary(); } catch (error) {
      $('count').textContent = 'The document list could not be loaded. Check your internet connection and reload this page.';
      return;
    }
    const select = $('category');
    for (const c of library.categories) select.add(new Option(c.title, c.id));
    $('q').value = (params.get('q') || '').slice(0, 200);
    select.value = library.categories.some(c => c.id === params.get('category')) ? params.get('category') : '';
    const primary = library.documents.filter(d => !d.in_pack), packs = primary.filter(d => d.combined).length;
    $('total-badge').textContent = `${primary.length} entries`; $('total-badge').hidden = false;
    if (packs) { $('combined-note').textContent = `Related SOPs, illustrated guides and emergency documents are grouped into ${packs} combined PDFs. Expand Included documents to open individual originals.`; $('combined-note').hidden = false; }
    if (library.stale_packs.length) { $('stale-note').textContent = 'An updated source document is shown separately while its combined guide is refreshed.'; $('stale-note').hidden = false; }
    renderLibrary(false);

    let timer;
    $('q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(renderLibrary, 120); });
    $('q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); renderLibrary(); $('q').blur(); } });
    $('filters').addEventListener('submit', e => { e.preventDefault(); renderLibrary(); });
    select.addEventListener('change', () => renderLibrary());
    const reset = () => { $('q').value = ''; select.value = ''; renderLibrary(); };
    $('clear').addEventListener('click', reset);
    $('show-all').addEventListener('click', reset);
    for (const item of document.querySelectorAll('.nav-item[data-category]')) {
      item.addEventListener('click', e => {
        e.preventDefault();
        select.value = item.dataset.category;
        renderLibrary();
        window.scrollTo({top: 0});
      });
    }
    $('save-all').addEventListener('click', () => saveAll().catch(() => { $('save-all').disabled = false; }));

    // Coming back from a document: return to the same place in the list.
    const key = 'jjf-sop-scroll:' + location.search;
    const nav = performance.getEntriesByType?.('navigation')[0];
    try {
      const y = Number(sessionStorage.getItem(key));
      if (nav?.type === 'back_forward' && y) window.scrollTo(0, y);
    } catch (error) {}
    addEventListener('pagehide', () => { try { sessionStorage.setItem('jjf-sop-scroll:' + location.search, String(scrollY)); } catch (error) {} });

    await pruneOldFiles().catch(() => {});
    await refreshOfflineBar().catch(() => {});
  }

  // ---------- Reader page ----------

  function message(text, error = false) {
    const box = $('reader-message');
    box.textContent = text;
    box.classList.toggle('error', error);
    box.hidden = !text;
  }

  function matchBar(label, items, onPick) {
    const bar = $('matches');
    bar.innerHTML = `<span>${label}</span>`;
    items.forEach((item, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.label;
      if (item.aria) button.setAttribute('aria-label', item.aria);
      button.addEventListener('click', () => {
        for (const b of bar.querySelectorAll('button')) b.classList.remove('current');
        button.classList.add('current');
        onPick(item, i);
      });
      bar.append(button);
    });
    bar.hidden = false;
  }

  function renderBlocks(d, terms, query) {
    $('eyebrow').textContent = 'DOCUMENT READING VIEW';
    $('reader-note').textContent = 'This reading view follows the document text and tables. Use the original for its page layout and printed forms.';
    $('reader-note').hidden = false;
    let html = '';
    for (const block of d.blocks) {
      if (block.kind === 'table') {
        html += '<div class="document-table-wrap" role="region" aria-label="Document table" tabindex="0"><table>';
        for (const row of block.rows) html += '<tr>' + row.map(cell => `<td>${highlight(cell, terms)}</td>`).join('') + '</tr>';
        html += '</table></div>';
      } else if (block.kind === 'heading') html += `<h2>${highlight(block.text, terms)}</h2>`;
      else html += `<p>${highlight(block.text, terms)}</p>`;
    }
    const reading = $('reading');
    reading.innerHTML = html;
    reading.hidden = false;
    const marks = [...reading.querySelectorAll('mark')];
    if (!terms.length) return;
    if (!marks.length) { matchBar(`“${esc(query)}” is not in this reading view.`, [], () => {}); return; }
    let at = -1;
    const go = step => {
      marks[at]?.classList.remove('current');
      at = (at + step + marks.length) % marks.length;
      marks[at].classList.add('current');
      marks[at].scrollIntoView({block: 'center', behavior: 'smooth'});
      $('matches').querySelector('span').textContent = `Match ${at + 1} of ${marks.length} for “${query}”`;
    };
    matchBar('', [{label: '‹ Previous', aria: 'Previous match'}, {label: 'Next ›', aria: 'Next match'}], (item, i) => go(i ? 1 : -1));
    go(1);
  }

  async function renderPdf(d, file, terms, query) {
    $('eyebrow').textContent = d.combined ? 'COMBINED PDF' : 'PDF READER';
    const url = fileUrl(file);
    const fallback = text => {
      message(text, true);
      $('downloads').insertAdjacentHTML('afterbegin', `<a class="button primary" href="${url}">Open PDF in the browser</a>`);
    };
    if (!window.pdfjsLib) { fallback('The PDF reader could not load. Open the PDF in the browser instead, or download it.'); return; }
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
    message('Loading PDF…');
    let pdf, saved = null, opened = false;
    const cache = canCache ? await caches.open(DOCS).catch(() => null) : null;
    const readyNote = () => pdf.numPages + (pdf.numPages === 1 ? ' page.' : ' pages.') + ' Use + and − to zoom, or download the original to print.';
    try {
      saved = cache && await cache.match(url);
      let task;
      if (saved) task = pdfjsLib.getDocument({data: new Uint8Array(await saved.arrayBuffer()), isEvalSupported: false});
      else {
        // Stream the file so the first pages show before the whole PDF has arrived.
        task = pdfjsLib.getDocument({url: new URL(url, location.href).href, rangeChunkSize: 262144, isEvalSupported: false});
        task.onProgress = ({loaded, total}) => {
          total = total || file.bytes;
          if (!total) return;
          const percent = Math.min(100, Math.round(loaded / total * 100));
          if (!opened) message(`Loading PDF… ${percent}%`);
          else $('reader-note').textContent = percent < 100 ? `${pdf.numPages} pages · ${percent}% downloaded. Pages appear as they arrive.` : readyNote();
        };
      }
      pdf = await task.promise;
      opened = true;
    } catch (error) {
      fallback(navigator.onLine ? 'This PDF could not be opened here. Open it in the browser instead, or download it.' : 'You are offline and this PDF is not saved on this device yet. Open it once while connected, or use Save all for offline on the library page.');
      return;
    }
    // Once every part has arrived, keep a copy for reading without internet.
    if (!saved && cache) pdf.getData().then(data => cache.put(url, new Response(data, {headers: {'Content-Type': 'application/pdf'}}))).catch(() => {});

    const container = $('pdf-pages'), pages = [];
    const first = await pdf.getPage(1), size1 = first.getViewport({scale: 1});
    for (let n = 1; n <= pdf.numPages; n++) {
      const el = document.createElement('div');
      el.className = 'pdf-page';
      el.dataset.n = n;
      el.innerHTML = `<span class="pdf-page-wait">Loading page ${n}…</span><span class="pdf-page-num">${n}</span>`;
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', `Page ${n} of ${pdf.numPages}`);
      container.append(el);
      // Other pages start at page 1's size and are corrected when they load.
      pages.push({n, page: n === 1 ? first : null, w: size1.width, h: size1.height, el, canvas: null, width: 0, task: null});
    }
    message('');
    $('reader-note').textContent = readyNote();
    $('reader-note').hidden = false;
    const tools = $('pdf-tools');
    tools.append($('matches'));
    tools.hidden = false;
    // Page jumps stop just below the sticky toolbar, whatever its height.
    const toolHeight = () => document.documentElement.style.setProperty('--tools-h', tools.offsetHeight + 'px');
    if (window.ResizeObserver) new ResizeObserver(toolHeight).observe(tools); else toolHeight();

    const zooms = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
    const state = {zoom: 2, cur: 1, busy: false, queue: [], scheduled: false};
    const baseWidth = () => Math.max(240, Math.min(container.clientWidth, 1000));
    const cssWidth = () => Math.floor(baseWidth() * zooms[state.zoom]);

    function setCurrent(n) {
      state.cur = n;
      $('page-label').textContent = `Page ${n} of ${pages.length}`;
      $('prev').disabled = n <= 1;
      $('next').disabled = n >= pages.length;
    }
    function release(p) {
      p.task?.cancel();
      if (p.canvas) { p.canvas.width = 0; p.canvas.height = 0; p.canvas.remove(); }
      p.canvas = null; p.width = 0;
    }
    function size(p) {
      const W = cssWidth();
      p.el.style.width = W + 'px';
      p.el.style.height = Math.round(W * p.h / p.w) + 'px';
    }
    async function ensurePage(p) {
      if (!p.page) {
        p.page = await pdf.getPage(p.n);
        const v = p.page.getViewport({scale: 1});
        if (Math.abs(v.width - p.w) > 0.5 || Math.abs(v.height - p.h) > 0.5) { p.w = v.width; p.h = v.height; size(p); }
      }
      return p.page;
    }
    async function draw(p) {
      await ensurePage(p);
      const W = cssWidth(), H = Math.round(W * p.h / p.w);
      let ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (W * H * ratio * ratio > 6e6) ratio = Math.sqrt(6e6 / (W * H));
      const viewport = p.page.getViewport({scale: W / p.w * ratio});
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      p.task = p.page.render({canvasContext: canvas.getContext('2d', {alpha: false}), viewport});
      try { await p.task.promise; } finally { p.task = null; }
      if (W !== cssWidth()) return;
      if (p.canvas) { p.canvas.width = 0; p.canvas.remove(); }
      p.el.prepend(canvas);
      p.canvas = canvas;
      p.width = W;
    }
    async function pump() {
      if (state.busy) return;
      state.busy = true;
      while (state.queue.length) {
        const p = state.queue.shift();
        if (p.width === cssWidth()) continue;
        try { await draw(p); } catch (error) { if (error?.name !== 'RenderingCancelledException') console.warn(error); }
      }
      state.busy = false;
    }
    function update() {
      state.scheduled = false;
      const vh = innerHeight, line = vh * 0.35, W = cssWidth(), need = [];
      let cur = state.cur;
      for (const p of pages) {
        const r = p.el.getBoundingClientRect();
        if (r.top <= line && r.bottom > line) cur = p.n;
        const distance = r.bottom < 0 ? -r.bottom : r.top > vh ? r.top - vh : 0;
        if (distance < 1400) { if (p.width !== W) need.push([distance, p]); }
        else if (distance > 4000 && p.canvas) release(p);
      }
      if (pages[0].el.getBoundingClientRect().top > line) cur = 1;
      setCurrent(cur);
      state.queue = need.sort((a, b) => a[0] - b[0]).map(x => x[1]);
      pump();
    }
    const schedule = () => { if (!state.scheduled) { state.scheduled = true; requestAnimationFrame(update); } };
    function layout() {
      for (const p of pages) size(p);
      $('zoom-fit').textContent = Math.round(zooms[state.zoom] * 100) + '%';
      $('zoom-out').disabled = state.zoom === 0;
      $('zoom-in').disabled = state.zoom === zooms.length - 1;
      schedule();
    }
    function goTo(n, smooth = false) {
      n = Math.max(1, Math.min(pages.length, n));
      pages[n - 1].el.scrollIntoView({block: 'start', behavior: smooth ? 'smooth' : 'auto'});
      setCurrent(n);
    }
    function zoomTo(index) {
      const p = pages[state.cur - 1], line = innerHeight * 0.35, before = p.el.getBoundingClientRect();
      const fraction = Math.max(0, Math.min(1, (line - before.top) / before.height));
      state.zoom = Math.max(0, Math.min(zooms.length - 1, index));
      layout();
      const after = p.el.getBoundingClientRect();
      window.scrollBy(0, after.top + fraction * after.height - line);
    }

    layout();
    (async () => { for (const p of pages) await ensurePage(p).catch(() => {}); schedule(); })();
    // Once the reader moves around, a search result no longer jumps the page.
    let moved = false;
    const markMoved = () => { moved = true; };
    for (const type of ['wheel', 'touchmove', 'keydown']) addEventListener(type, markMoved, {once: true, passive: true});
    $('pdf-tools').addEventListener('click', markMoved);
    $('pdf-tools').addEventListener('change', markMoved);
    addEventListener('scroll', schedule, {passive: true});
    let lastWidth = container.clientWidth;
    addEventListener('resize', () => { if (container.clientWidth !== lastWidth) { lastWidth = container.clientWidth; zoomTo(state.zoom); } else schedule(); });
    $('prev').addEventListener('click', () => goTo(state.cur - 1, true));
    $('next').addEventListener('click', () => goTo(state.cur + 1, true));
    $('zoom-in').addEventListener('click', () => zoomTo(state.zoom + 1));
    $('zoom-out').addEventListener('click', () => zoomTo(state.zoom - 1));
    $('zoom-fit').addEventListener('click', () => zoomTo(2));

    // Bookmarks of the combined packs become a Contents menu.
    const outline = await pdf.getOutline().catch(() => null);
    if (outline?.length) {
      const flat = [];
      const walk = (items, depth) => { for (const item of items) { flat.push({title: item.title, dest: item.dest, depth}); if (depth < 1 && item.items?.length) walk(item.items, depth + 1); } };
      walk(outline, 0);
      const select = $('contents');
      flat.forEach((item, i) => select.add(new Option(' '.repeat(item.depth) + item.title, String(i))));
      $('contents-wrap').hidden = false;
      select.addEventListener('change', async () => {
        const item = flat[Number(select.value)];
        select.value = '';
        if (!item) return;
        try {
          let dest = item.dest;
          if (typeof dest === 'string') dest = await pdf.getDestination(dest);
          if (!Array.isArray(dest)) return;
          const index = typeof dest[0] === 'object' ? await pdf.getPageIndex(dest[0]) : dest[0];
          goTo(index + 1);
        } catch (error) {}
      });
    }

    // Coming from a search: list the pages that contain the words.
    if (terms.length) {
      matchBar(`Finding “${esc(query)}” in this PDF…`, [], () => {});
      const all = [], some = [];
      for (const p of pages) {
        const page = await ensurePage(p).catch(() => null);
        const content = page ? await page.getTextContent().catch(() => ({items: []})) : {items: []};
        const spaced = fold(content.items.map(item => item.str).join(' ')), joined = spaced.replace(/\s+/g, '');
        const has = t => spaced.includes(t) || joined.includes(t.replace(/\s+/g, ''));
        if (terms.every(has)) all.push(p.n); else if (terms.some(has)) some.push(p.n);
      }
      const hits = all.length ? all : some;
      if (!hits.length) matchBar(`“${esc(query)}” was not found in the PDF text. Some pages may be pictures.`, [], () => {});
      else {
        const shown = hits.slice(0, 40);
        matchBar(`“${esc(query)}” is on page${hits.length > 1 ? 's' : ''}:`, shown.map(n => ({label: String(n), aria: 'Go to page ' + n, n})), item => goTo(item.n));
        if (hits.length > shown.length) $('matches').insertAdjacentHTML('beforeend', '<span>…</span>');
        $('matches').querySelector('button').classList.add('current');
        if (!moved) goTo(hits[0]);
      }
    }
  }

  async function initReader() {
    const params = new URLSearchParams(location.search);
    const query = (params.get('q') || '').trim().slice(0, 200), terms = termsOf(query);
    $('back').href = 'index.html' + (query ? '?q=' + encodeURIComponent(query) : '');
    $('back').addEventListener('click', event => {
      try {
        const from = new URL(document.referrer), list = new URL('index.html', location.href);
        if (from.origin === location.origin && [list.pathname, list.pathname.replace(/index\.html$/, '')].includes(from.pathname) && history.length > 1) {
          event.preventDefault();
          history.back();
        }
      } catch (error) {}
    });
    try { await loadLibrary(); } catch (error) {
      $('title').textContent = 'Document not available';
      message('The document list could not be loaded. Check your internet connection and reload this page.', true);
      return;
    }
    const d = library.byId.get(params.get('doc'));
    if (!d) {
      $('title').textContent = 'Document not found';
      message('This document is not in the shared library. Go back to SOPs and protocols to pick another.', true);
      setActiveNav('');
      return;
    }
    document.title = d.title + ' | JJF';
    $('title').textContent = d.title;
    if (d.status) { $('status').textContent = d.status; $('status').hidden = false; }
    if (d.description) { $('description').innerHTML = highlight(d.description, []) + (d.parent ? ` Part of <a href="reader.html?doc=${encodeURIComponent(d.parent.id)}">${esc(d.parent.title)}</a>.` : ''); $('description').hidden = false; }
    setActiveNav(d.category);
    $('downloads').innerHTML = downloadLinks(d, 'button secondary', f => `Download original ${f.format}`);
    if (d.sourceDocs.length) {
      const q = query ? `&q=${encodeURIComponent(query)}` : '';
      $('included-list').innerHTML = d.sourceDocs.map(s => `<li><strong>${esc(s.title)}</strong>${s.status ? `<small>${esc(s.status)}</small>` : ''}<div class="source-links"><a href="reader.html?doc=${encodeURIComponent(s.id)}${q}">Read original</a>${downloadLinks(s, '', f => f.format)}</div></li>`).join('');
      $('included').querySelector('summary').textContent = `Included documents and originals (${d.sourceDocs.length})`;
      $('included').hidden = false;
    }
    const pdf = d.files.find(f => f.format === 'PDF');
    if (d.blocks.length) renderBlocks(d, terms, query);
    else if (pdf) await renderPdf(d, pdf, terms, query);
    else message('This document has no reading view. Download the original to open it.');
  }

  function initTraining() {
    const nav = document.querySelector('.training-nav');
    nav.classList.add('active');
    nav.setAttribute('aria-current', 'page');
    $('print-codes').hidden = false;
    $('print-codes').onclick = () => window.print();

    for (const row of document.querySelectorAll('.qr-row')) {
      const actions = row.querySelector('.qr-actions');
      const download = actions.querySelector('a');
      const title = row.parentElement.querySelector('h2').textContent;
      const target = row.parentElement.querySelector('.primary, .menu-link');
      const url = new URL(target.getAttribute('href'), 'https://jjf-frozen-foods.github.io/').href;
      function addAction(label, fn) {
        const button = document.createElement('button');
        button.textContent = label;
        button.setAttribute('aria-label', label + ' for ' + title);
        button.onclick = fn;
        actions.append(button);
        return button;
      }
      download.setAttribute('aria-label', 'Download QR for ' + title);
      const copy = addAction('Copy link', async () => {
        try {
          await navigator.clipboard.writeText(url);
          copy.textContent = 'Copied!';
          $('share-status').textContent = 'Copied link for ' + title;
          setTimeout(() => { copy.textContent = 'Copy link'; }, 2000);
        } catch {
          window.prompt('Copy this link', url);
        }
      });
      // Prepare the image before the click so native sharing keeps user activation.
      if (navigator.canShare && navigator.share) {
        fetch(download.href).then(response => {
          if (!response.ok) throw new Error('QR image unavailable');
          return response.blob();
        }).then(blob => {
          const files = [new File([blob], download.download, {type:'image/png'})];
          if (navigator.canShare({files})) addAction('Share QR', async () => {
            try { await navigator.share({files, title}); }
            catch (error) { if (error.name !== 'AbortError') download.click(); }
          });
        }).catch(() => {}); // The download link always works without Web Share.
      }
    }
  }

  // ---------- Shared app shell ----------

  function badge() {
    const b = $('connection');
    if (!b) return;
    b.hidden = navigator.onLine;
    b.textContent = 'Offline · saved copies';
    b.classList.toggle('offline', !navigator.onLine);
  }
  addEventListener('online', badge);
  addEventListener('offline', badge);
  badge();

  let installPrompt = null;
  addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; $('install').hidden = false; });
  $('install')?.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => {});
    installPrompt = null;
    $('install').hidden = true;
  });
  if (canCache) navigator.serviceWorker.register('sw.js').catch(() => {});
  else { const note = $('side-offline'); if (note) note.hidden = true; }

  const page = document.body.dataset.page;
  if (page === 'training') initTraining();
  else (page === 'reader' ? initReader : initLibrary)().catch(error => console.error(error));
})();
