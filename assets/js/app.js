/* ==========================================================================
   BASIL - site behaviour
   --------------------------------------------------------------------------
   One file, loaded on every page. Each part checks for the elements it
   needs and does nothing if they are missing, so it is safe everywhere.

   The publication DATA lives in publications.js - edit that, not this.

    1. Shared helpers (storage, escaping, toast, clipboard)
    2. Display preferences: dark theme, text size
    3. Navigation: mobile menu, reading progress, back to top
    4. News ticker (home page)
    5. Home page: publication count, latest papers
    6. Publications: search, filters, sort, saved papers, citations
    7. Facilities: instrument table filter and sort
    8. Contact: PDF requests, FAQ search
    9. Image viewer (gallery and press clippings)
   10. Site search
   11. Keyboard shortcuts
   12. Share and copy buttons
   13. Visitor counter (footer)
   ========================================================================== */

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Surnames + initials of group members, underlined in every author list.
// Add a line when someone joins; matching is on the start of the name.
const GROUP_AUTHORS = [
  'Jha, D.',        // Deepak Kumar Jha (PI)
  'Vaishnav, H.',
  'Tripathi, V.',
  'Shrote, A.',
  'Shrey, S.',
  'Goel, S.',
];

// Every page on the site, for the search box. Add a line if you add a page.
const SITE_PAGES = [
  { url: 'index.html',        title: 'Home' },
  { url: 'research.html',     title: 'Research & Projects' },
  { url: 'team.html',         title: 'Team' },
  { url: 'publications.html', title: 'Publications' },
  { url: 'facilities.html',   title: 'Facilities' },
  { url: 'achievements.html', title: 'News & Achievements' },
  { url: 'gallery.html',      title: 'Gallery' },
  { url: 'contact.html',      title: 'Contact' },
  { url: 'privacy.html',      title: 'Privacy policy' },
  { url: 'terms.html',        title: 'Terms of use' },
];

const PUBS = (typeof PUBLICATIONS !== 'undefined') ? PUBLICATIONS : [];

document.addEventListener('DOMContentLoaded', () => {
  initPreferences();
  initNavigation();
  initTicker();
  initHome();
  initPublications();
  initInstrumentTable();
  initPdfRequest();
  initFaq();
  initLightbox();
  initSiteSearch();
  initShortcuts();
  initShareAndCopy();
  initVisitorCount();
});


// --------------------------------------------------------------------------
// 1. Shared helpers
// --------------------------------------------------------------------------

// localStorage can throw (private windows, blocked storage), so every read
// and write goes through these and simply does nothing if it fails.
const store = {
  get(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }
};

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Wraps the search term in <mark> inside text that is already escaped
function highlight(escaped, query) {
  if (!query) return escaped;
  const terms = query.split(/\s+/).filter(t => t.length > 1)
    .map(t => escapeHtml(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!terms.length) return escaped;
  return escaped.replace(new RegExp(`(${terms.join('|')})`, 'gi'), '<mark>$1</mark>');
}

let toastTimer = null;
function toast(message, icon = 'fa-check') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.innerHTML = `<i class="fa-solid ${icon}" aria-hidden="true"></i> ${escapeHtml(message)}`;
  el.classList.add('is-shown');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-shown'), 2600);
}

function copyText(text, message = 'Copied to clipboard') {
  const fallback = () => {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    area.remove();
    return ok;
  };

  const done = ok => toast(ok ? message : 'Could not copy. Select the text and copy it by hand.',
                           ok ? 'fa-check' : 'fa-triangle-exclamation');

  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).then(() => done(true), () => done(fallback()));
  }
  done(fallback());
  return Promise.resolve();
}

function isTyping(target) {
  return target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}


// --------------------------------------------------------------------------
// 2. Display preferences
//    The saved choice is applied by a short script in each page's <head>
//    before anything paints, so there is no flash of the wrong theme.
// --------------------------------------------------------------------------
const TEXT_SIZES = ['normal', 'large', 'larger'];

function currentTheme() {
  const set = document.documentElement.dataset.theme;
  if (set) return set;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function setTheme(theme, announce) {
  document.documentElement.dataset.theme = theme;
  store.set('basil-theme', theme);
  syncThemeButton();
  if (announce) toast(theme === 'dark' ? 'Dark theme on' : 'Light theme on', theme === 'dark' ? 'fa-moon' : 'fa-sun');
}

function syncThemeButton() {
  const btn = document.getElementById('theme-btn');
  if (!btn) return;
  const dark = currentTheme() === 'dark';
  btn.innerHTML = `<i class="fa-solid ${dark ? 'fa-sun' : 'fa-moon'}" aria-hidden="true"></i>`;
  btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  btn.title = dark ? 'Light theme (T)' : 'Dark theme (T)';
}

function toggleTheme() { setTheme(currentTheme() === 'dark' ? 'light' : 'dark', true); }

function initPreferences() {
  const themeBtn = document.getElementById('theme-btn');
  if (themeBtn) {
    syncThemeButton();
    themeBtn.addEventListener('click', () => toggleTheme());
    // Follow the system setting live until the visitor picks a theme
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncThemeButton);
  }

  const sizeBtn = document.getElementById('text-size-btn');
  if (sizeBtn) {
    const sync = () => {
      const size = document.documentElement.dataset.textSize || 'normal';
      sizeBtn.setAttribute('aria-label', `Text size: ${size}. Click to change.`);
      sizeBtn.title = `Text size: ${size}`;
      sizeBtn.setAttribute('aria-pressed', String(size !== 'normal'));
    };
    sync();
    sizeBtn.addEventListener('click', () => {
      const now = document.documentElement.dataset.textSize || 'normal';
      const next = TEXT_SIZES[(TEXT_SIZES.indexOf(now) + 1) % TEXT_SIZES.length];
      if (next === 'normal') delete document.documentElement.dataset.textSize;
      else document.documentElement.dataset.textSize = next;
      store.set('basil-text-size', next === 'normal' ? null : next);
      sync();
      toast(`Text size: ${next}`, 'fa-text-height');
    });
  }
}


// --------------------------------------------------------------------------
// 3. Navigation, reading progress, back to top
// --------------------------------------------------------------------------
function initNavigation() {
  const btn = document.getElementById('menu-btn');
  const links = document.getElementById('nav-links');

  if (btn && links) {
    const setOpen = open => {
      links.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      btn.innerHTML = `<i class="fa-solid ${open ? 'fa-xmark' : 'fa-bars'}" aria-hidden="true"></i>`;
    };
    btn.addEventListener('click', () => setOpen(!links.classList.contains('is-open')));
    links.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && links.classList.contains('is-open')) { setOpen(false); btn.focus(); }
    });
    // Close when clicking outside the navigation. composedPath() is used
    // because the button's icon is replaced on click, so e.target may no
    // longer be in the page by the time this runs.
    document.addEventListener('click', e => {
      const inside = e.composedPath().some(n => n.classList && n.classList.contains('site-nav'));
      if (links.classList.contains('is-open') && !inside) setOpen(false);
    });

    // Switch to the menu button whenever the links do not fit on one row.
    // The CSS breakpoint covers narrow windows; this also covers larger
    // text (our text-size button, browser zoom or the system font size).
    const nav = btn.closest('.site-nav');
    const inner = nav && nav.querySelector('.nav-inner');
    if (inner && 'ResizeObserver' in window) {
      const fit = () => {
        const wasCompact = nav.classList.contains('is-compact');
        nav.classList.remove('is-compact');
        const fits = inner.scrollWidth <= inner.clientWidth + 1;
        nav.classList.toggle('is-compact', !fits);
        if (wasCompact && fits) setOpen(false);
      };
      // The page's size changes when the window or the text size changes.
      // Toggling the class does not change the page's size (the menu drops
      // over the content), so this cannot loop.
      new ResizeObserver(fit).observe(document.documentElement);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    }
  }

  const progress = document.getElementById('scroll-progress');
  const toTop = document.getElementById('to-top');

  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
    if (progress) progress.style.transform = `scaleX(${ratio})`;
    if (toTop) toTop.classList.toggle('is-shown', window.scrollY > 700);
  };

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
      const main = document.getElementById('main');
      if (main) main.focus({ preventScroll: true });
    });
  }
}


// --------------------------------------------------------------------------
// 4. News ticker
//    The list is copied once so the strip can slide by half its width and
//    loop without a jump. The speed stays the same however many items
//    there are. It pauses on hover, on keyboard focus, and with the button.
// --------------------------------------------------------------------------
function initTicker() {
  const ticker = document.getElementById('ticker');
  const track = document.getElementById('ticker-track');
  if (!ticker || !track || REDUCED_MOTION) return;

  Array.from(track.children).forEach(item => {
    const copy = item.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('a').forEach(a => a.setAttribute('tabindex', '-1'));
    track.appendChild(copy);
  });

  const setSpeed = () => {
    const distance = track.scrollWidth / 2;
    track.style.setProperty('--ticker-duration', `${Math.max(25, distance / 55)}s`);
  };
  setSpeed();
  window.addEventListener('resize', setSpeed, { passive: true });

  const toggle = document.getElementById('ticker-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const paused = ticker.classList.toggle('is-paused');
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.setAttribute('aria-label', paused ? 'Play news ticker' : 'Pause news ticker');
      toggle.innerHTML = `<i class="fa-solid ${paused ? 'fa-play' : 'fa-pause'}" aria-hidden="true"></i>`;
    });
  }
}


// --------------------------------------------------------------------------
// 5. Home page
// --------------------------------------------------------------------------
function initHome() {
  const heroBtn = document.getElementById('hero-pubs');
  if (heroBtn && PUBS.length) heroBtn.textContent = `Browse ${PUBS.length} publications`;

  const list = document.getElementById('recent-papers');
  if (!list || !PUBS.length) return;

  // The catalogue is kept newest-first, so the first journal articles are
  // the latest ones.
  const latest = PUBS.filter(p => p.type === 'journal').slice(0, 4);
  list.innerHTML = latest.map(p => {
    const title = escapeHtml(p.title);
    const link = p.doi
      ? `<a class="paper-title" href="https://doi.org/${escapeHtml(p.doi)}" target="_blank" rel="noopener">${title}</a>`
      : `<span class="paper-title">${title}</span>`;
    return `<li><span class="paper-year">${p.year || ''}</span>
      <div>${link}<span class="paper-journal"><i>${escapeHtml(p.journal || '')}</i></span></div></li>`;
  }).join('');
}


// --------------------------------------------------------------------------
// 6. Publications
// --------------------------------------------------------------------------
function initPublications() {
  const container = document.getElementById('pub-list');
  if (!container) return;

  const search = document.getElementById('pub-search');
  const yearSelect = document.getElementById('pub-year');
  const sortSelect = document.getElementById('pub-sort');
  const count = document.getElementById('pub-count');

  // Filter buttons and the year list are built from the data, so the
  // numbers on them can never disagree with the list.
  const counts = {
    all: PUBS.length,
    journal: PUBS.filter(p => p.type === 'journal').length,
    conference: PUBS.filter(p => p.type === 'conference').length,
    chapter: PUBS.filter(p => p.type === 'chapter').length,
    thesis: PUBS.filter(p => p.type === 'thesis').length,
  };

  // Chapter and Thesis buttons appear only if the catalogue contains one
  const savedSlot = document.querySelector('[data-pub-type="saved"]');
  if (counts.chapter && savedSlot) {
    savedSlot.insertAdjacentHTML('beforebegin',
      '<button type="button" data-pub-type="chapter" aria-pressed="false">Chapters &amp; proceedings <span class="n"></span></button>');
  }
  if (counts.thesis && savedSlot) {
    savedSlot.insertAdjacentHTML('beforebegin',
      '<button type="button" data-pub-type="thesis" aria-pressed="false">Theses <span class="n"></span></button>');
  }
  const typeBtns = Array.from(document.querySelectorAll('[data-pub-type]'));
  typeBtns.forEach(btn => {
    const type = btn.dataset.pubType;
    if (counts[type] !== undefined) btn.querySelector('.n').textContent = counts[type];
  });

  const years = [...new Set(PUBS.map(p => p.year).filter(Boolean))].sort((a, b) => b - a);
  if (yearSelect) {
    yearSelect.innerHTML = `<option value="all">All years</option>` +
      years.map(y => `<option value="${y}">${y}</option>`).join('');
  }

  let saved = new Set(store.get('basil-saved', []));
  const savedBtn = typeBtns.find(b => b.dataset.pubType === 'saved');
  const syncSavedCount = () => { if (savedBtn) savedBtn.querySelector('.n').textContent = saved.size; };
  syncSavedCount();

  // A link may arrive pre-filtered: publications.html?q=fire or ?type=journal
  const params = new URLSearchParams(location.search);
  const state = {
    type: ['journal', 'conference', 'chapter', 'thesis', 'saved'].includes(params.get('type')) ? params.get('type') : 'all',
    year: 'all',
    sort: 'new',
    query: (params.get('q') || '').trim(),
  };
  if (search && state.query) search.value = state.query;

  const render = () => {
    const q = state.query.toLowerCase();
    const terms = q.split(/\s+/).filter(Boolean);

    let items = PUBS.filter(p => {
      if (state.type === 'saved' ? !saved.has(p.id) : (state.type !== 'all' && p.type !== state.type)) return false;
      if (state.year !== 'all' && String(p.year) !== state.year) return false;
      if (!terms.length) return true;
      const hay = [p.title, (p.authors || []).join(' '), p.journal, p.year].join(' ').toLowerCase();
      return terms.every(t => hay.includes(t));
    });

    // Stable sorts keep the catalogue's own order within a year
    if (state.sort === 'old') items = items.slice().reverse();
    if (state.sort === 'title') items = items.slice().sort((a, b) => a.title.localeCompare(b.title));

    typeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pubType === state.type)));

    if (count) {
      count.textContent = items.length === PUBS.length
        ? `Showing all ${items.length}`
        : `Showing ${items.length} of ${PUBS.length}`;
    }

    if (!items.length) {
      container.innerHTML = state.type === 'saved' && !saved.size
        ? `<div class="empty-state"><strong>No saved papers yet</strong>Press <i class="fa-regular fa-bookmark"></i> Save on any paper to keep it here. Your list is stored only in this browser.</div>`
        : `<div class="empty-state"><strong>Nothing matches</strong>Try another word, or <button class="action" type="button" data-clear-filters>clear all filters</button>.</div>`;
      return;
    }

    container.innerHTML = items.map(p => renderPub(p, state.query, saved.has(p.id))).join('');
    container.querySelectorAll('.pub-cover img').forEach(img => img.addEventListener('error', () => img.remove()));
  };

  container.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.hasAttribute('data-clear-filters')) {
      Object.assign(state, { type: 'all', year: 'all', query: '' });
      if (search) search.value = '';
      if (yearSelect) yearSelect.value = 'all';
      render();
      return;
    }
    const pub = PUBS.find(p => String(p.id) === btn.closest('.pub')?.dataset.id);
    if (!pub) return;

    if (btn.dataset.act === 'cite') copyText(buildCitation(pub), 'Citation copied');
    if (btn.dataset.act === 'bibtex') copyText(buildBibtex(pub), 'BibTeX copied');
    if (btn.dataset.act === 'save') {
      if (saved.has(pub.id)) saved.delete(pub.id); else saved.add(pub.id);
      store.set('basil-saved', [...saved]);
      syncSavedCount();
      const on = saved.has(pub.id);
      toast(on ? 'Saved. Find it under Saved.' : 'Removed from Saved', on ? 'fa-bookmark' : 'fa-check');
      if (state.type === 'saved') render();
      else {
        btn.setAttribute('aria-pressed', String(on));
        btn.innerHTML = saveLabel(on);
      }
    }
  });

  typeBtns.forEach(btn => btn.addEventListener('click', () => { state.type = btn.dataset.pubType; render(); }));
  if (yearSelect) yearSelect.addEventListener('change', () => { state.year = yearSelect.value; render(); });
  if (sortSelect) sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; render(); });
  if (search) search.addEventListener('input', () => { state.query = search.value.trim(); render(); });

  render();
}

function saveLabel(on) {
  return `<i class="fa-${on ? 'solid' : 'regular'} fa-bookmark" aria-hidden="true"></i> ${on ? 'Saved' : 'Save'}`;
}

function renderPub(p, query, isSaved) {
  const LABEL = { journal: 'Journal article', conference: 'Conference talk', chapter: 'Chapter or proceedings paper', thesis: 'Thesis' };
  const mark = v => highlight(escapeHtml(v), query);
  const authors = (p.authors || []).map(name => {
    const marked = mark(name);
    return isGroupMember(name) ? `<span class="pub-author-me">${marked}</span>` : marked;
  }).join('; ');

  const cover = p.journal ? `
    <div class="pub-cover" aria-hidden="true">
      <span class="pub-cover-fallback">${escapeHtml(p.journal)}</span>
      ${p.cover ? `<img src="${escapeHtml(p.cover)}" alt="" loading="lazy">` : ''}
    </div>` : '<div></div>';

  return `
  <article class="pub" data-id="${p.id}">
    <div>
      <p class="pub-meta"><span class="pub-type">${LABEL[p.type] || 'Publication'}</span> &middot; ${p.year || ''}</p>
      <p class="pub-cite">${authors ? authors + ' ' : ''}(${p.year}).
        <span class="pub-title">${mark(p.title)}</span>.
        ${p.journal ? `<i>${mark(p.journal)}</i>` : ''}${p.details ? `, ${escapeHtml(p.details)}` : ''}.</p>
      <div class="pub-actions">
        ${p.doi ? `<a class="action" href="https://doi.org/${escapeHtml(p.doi)}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> View article</a>` : ''}
        <a class="action" href="contact.html?paper=${encodeURIComponent(p.title)}#request-pdf"><i class="fa-regular fa-file-pdf" aria-hidden="true"></i> Request PDF</a>
        <button class="action" type="button" data-act="cite"><i class="fa-regular fa-copy" aria-hidden="true"></i> Copy citation</button>
        <button class="action" type="button" data-act="bibtex"><i class="fa-solid fa-code" aria-hidden="true"></i> BibTeX</button>
        <button class="action" type="button" data-act="save" aria-pressed="${isSaved}">${saveLabel(isSaved)}</button>
      </div>
    </div>
    ${cover}
  </article>`;
}

function isGroupMember(name) {
  return GROUP_AUTHORS.some(g => name.toLowerCase().startsWith(g.toLowerCase()));
}

function buildCitation(p) {
  const bits = [];
  if (p.authors && p.authors.length) bits.push(p.authors.join('; '));
  if (p.year) bits.push(`(${p.year}).`);
  bits.push(`${p.title}.`);
  if (p.journal) bits.push(p.journal + (p.details ? `, ${p.details}` : '') + '.');
  if (p.doi) bits.push(`https://doi.org/${p.doi}`);
  return bits.join(' ');
}

function buildBibtex(p) {
  const first = ((p.authors && p.authors[0]) || 'basil').split(',')[0].replace(/[^A-Za-z]/g, '');
  const word = (p.title.match(/[A-Za-z]{4,}/) || ['paper'])[0];
  const key = `${first}${p.year || ''}${word}`.toLowerCase();
  const fields = [['author', (p.authors || []).join(' and ')], ['title', `{${p.title}}`], ['year', p.year]];

  if (p.type === 'conference' || p.type === 'chapter') fields.push(['booktitle', p.journal]);
  else fields.push(['journal', p.journal]);

  // details look like "394(6829), 1220-1225", "12, 100098" or just "113556"
  const d = (p.details || '').trim();
  let m;
  if ((m = d.match(/^(\d+)\(([^)]+)\),\s*(.+)$/))) fields.push(['volume', m[1]], ['number', m[2]], ['pages', m[3].replace('-', '--')]);
  else if ((m = d.match(/^(\d+),\s*(.+)$/))) fields.push(['volume', m[1]], ['pages', m[2].replace('-', '--')]);
  else if (d) fields.push(['pages', d.replace('-', '--')]);
  if (p.doi) fields.push(['doi', p.doi]);

  const body = fields.filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(',\n');
  const entry = { conference: 'inproceedings', chapter: 'incollection' }[p.type] || 'article';
  return `@${entry}{${key},\n${body}\n}`;
}


// --------------------------------------------------------------------------
// 7. Facilities: instrument table
// --------------------------------------------------------------------------
function initInstrumentTable() {
  const table = document.getElementById('instrument-table');
  if (!table) return;

  const tbody = table.tBodies[0];
  const rows = Array.from(tbody.rows);
  const filter = document.getElementById('instrument-filter');
  const empty = document.getElementById('instrument-empty');

  if (filter) {
    filter.addEventListener('input', () => {
      const terms = filter.value.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      rows.forEach(row => {
        const match = terms.every(t => row.textContent.toLowerCase().includes(t));
        row.hidden = !match;
        if (match) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    });
  }

  table.querySelectorAll('th[data-sort]').forEach(th => {
    const btn = th.querySelector('button');
    btn.addEventListener('click', () => {
      const col = Number(th.dataset.sort);
      const asc = th.getAttribute('aria-sort') !== 'ascending';
      table.querySelectorAll('th[data-sort]').forEach(h => h.removeAttribute('aria-sort'));
      th.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
      rows.slice().sort((a, b) => {
        const x = a.cells[col].textContent.trim();
        const y = b.cells[col].textContent.trim();
        return asc ? x.localeCompare(y) : y.localeCompare(x);
      }).forEach(r => tbody.appendChild(r));
    });
  });
}


// --------------------------------------------------------------------------
// 8. Contact page
//    "Request PDF" on the Publications page links to
//    contact.html?paper=<title>#request-pdf. The paper is named here and
//    its title goes into the subject line of both email links.
// --------------------------------------------------------------------------
function initPdfRequest() {
  const note = document.getElementById('pdf-request-note');
  if (!note) return;
  const paper = new URLSearchParams(location.search).get('paper');
  if (!paper) return;

  const title = paper.trim().slice(0, 300);
  note.innerHTML = `<i class="fa-regular fa-file-pdf" aria-hidden="true"></i> You asked for a PDF of
    <strong>${escapeHtml(title)}</strong>. The subject line is filled in for you: choose either address above.`;
  note.hidden = false;

  const subject = encodeURIComponent(`PDF request: ${title}`);
  document.querySelectorAll('.contact-mail').forEach(link => {
    link.href = `${link.getAttribute('href').split('?')[0]}?subject=${subject}`;
  });

  const block = document.getElementById('request-pdf');
  if (block) {
    block.classList.add('is-flagged');
    setTimeout(() => block.classList.remove('is-flagged'), 3000);
  }
}

function initFaq() {
  const input = document.getElementById('faq-search');
  const list = document.getElementById('faq-list');
  if (!input || !list) return;

  const items = Array.from(list.querySelectorAll('details'));
  const empty = document.getElementById('faq-empty');

  input.addEventListener('input', () => {
    const terms = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    items.forEach(item => {
      const match = terms.every(t => item.textContent.toLowerCase().includes(t));
      item.hidden = !match;
      // Open the matches so the answer is visible straight away
      if (terms.length) item.open = match;
      if (match) shown++;
    });
    if (!terms.length) items.forEach(item => { item.open = false; });
    if (empty) empty.hidden = shown > 0;
  });
}


// --------------------------------------------------------------------------
// 9. Image viewer
//    Any button with data-lightbox opens its image full size. Arrow keys
//    move between the images on the page; Escape closes.
// --------------------------------------------------------------------------
function initLightbox() {
  const triggers = Array.from(document.querySelectorAll('[data-lightbox]'));
  if (!triggers.length) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', 'Image viewer');
  dialog.innerHTML = `
    <div class="lightbox-stage"><img alt=""></div>
    <button class="lightbox-btn lightbox-close" type="button" aria-label="Close viewer"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
    <button class="lightbox-btn lightbox-prev" type="button" aria-label="Previous image"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
    <button class="lightbox-btn lightbox-next" type="button" aria-label="Next image"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
    <p class="lightbox-count" aria-live="polite"></p>`;
  document.body.appendChild(dialog);

  const img = dialog.querySelector('img');
  const countEl = dialog.querySelector('.lightbox-count');
  const items = triggers.map(t => {
    const thumb = t.querySelector('img');
    return { src: t.dataset.lightbox || (thumb && thumb.src), alt: thumb ? thumb.alt : '' };
  });
  let index = 0;

  const show = i => {
    index = (i + items.length) % items.length;
    img.src = items[index].src;
    img.alt = items[index].alt;
    countEl.textContent = `${index + 1} of ${items.length}`;
  };

  triggers.forEach((t, i) => {
    if (!t.getAttribute('aria-label')) {
      const alt = items[i].alt || `image ${i + 1}`;
      t.setAttribute('aria-label', `View larger: ${alt}`);
    }
    t.addEventListener('click', () => { show(i); dialog.showModal(); });
  });

  dialog.querySelector('.lightbox-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.lightbox-prev').addEventListener('click', () => show(index - 1));
  dialog.querySelector('.lightbox-next').addEventListener('click', () => show(index + 1));
  dialog.addEventListener('click', e => { if (e.target === dialog || e.target.classList.contains('lightbox-stage')) dialog.close(); });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
}


// --------------------------------------------------------------------------
// 10. Site search
//     Opens with the Search button, "/" or Ctrl+K. On first use it reads
//     the other pages of the site and indexes their headings, so it stays
//     up to date by itself. Publications come from publications.js.
// --------------------------------------------------------------------------
let searchIndex = null;

function initSiteSearch() {
  const dialog = document.createElement('dialog');
  dialog.className = 'search-dialog';
  dialog.setAttribute('aria-label', 'Search this site');
  dialog.innerHTML = `
    <label class="field">
      <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
      <span class="visually-hidden">Search this site</span>
      <input type="search" id="site-search-input" placeholder="Search pages, people, instruments, papers" autocomplete="off"
             role="combobox" aria-expanded="true" aria-controls="site-search-results">
      <kbd>Esc</kbd>
    </label>
    <div class="search-results" id="site-search-results" role="listbox" aria-label="Results"></div>
    <div class="dialog-foot"><span><kbd>&uarr;</kbd> <kbd>&darr;</kbd> to move</span><span><kbd>Enter</kbd> to open</span><span><kbd>Esc</kbd> to close</span></div>`;
  document.body.appendChild(dialog);

  const input = dialog.querySelector('input');
  const results = dialog.querySelector('.search-results');
  let selected = -1;

  const hits = () => Array.from(results.querySelectorAll('.search-hit'));
  const select = i => {
    const list = hits();
    if (!list.length) return;
    selected = (i + list.length) % list.length;
    list.forEach((h, n) => h.setAttribute('aria-selected', String(n === selected)));
    list[selected].scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', list[selected].id);
  };

  const run = () => {
    const q = input.value.trim().toLowerCase();
    selected = -1;
    input.removeAttribute('aria-activedescendant');

    if (!q) {
      results.innerHTML = `<p class="search-status">Type to search all ${SITE_PAGES.length} pages and ${PUBS.length} publications.</p>`;
      return;
    }
    if (!searchIndex) {
      results.innerHTML = `<p class="search-status">Loading the search index&hellip;</p>`;
      return;
    }

    const terms = q.split(/\s+/).filter(Boolean);
    const scored = searchIndex
      .filter(e => terms.every(t => e.hay.includes(t)))
      .map(e => ({ e, score: terms.every(t => e.title.toLowerCase().includes(t)) ? 0 : 1 }))
      .sort((a, b) => a.score - b.score);

    if (!scored.length) {
      results.innerHTML = `<p class="search-status">Nothing found for &ldquo;${escapeHtml(input.value.trim())}&rdquo;. Try a shorter word.</p>`;
      return;
    }

    const groups = {};
    scored.forEach(({ e }) => { (groups[e.group] = groups[e.group] || []).push(e); });

    let n = 0;
    results.innerHTML = ['Pages', 'On the site', 'Publications'].filter(g => groups[g]).map(g =>
      `<p class="search-group">${g}</p>` + groups[g].slice(0, 8).map(e => `
        <a class="search-hit" id="hit-${n++}" role="option" aria-selected="false" href="${escapeHtml(e.url)}">
          ${highlight(escapeHtml(e.title), q)}<small>${escapeHtml(e.context)}</small>
        </a>`).join('')
    ).join('');

    if (searchIndex.partial) {
      results.insertAdjacentHTML('beforeend',
        `<p class="search-status">Only publications are searchable when the site is opened as a file. It searches everything once it is online.</p>`);
    }
  };

  const open = () => {
    if (!dialog.open) dialog.showModal();
    input.select();
    run();
    if (!searchIndex) buildSearchIndex().then(index => { searchIndex = index; run(); });
  };

  document.querySelectorAll('[data-open-search]').forEach(b => b.addEventListener('click', open));
  input.addEventListener('input', run);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); select(selected + 1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); select(selected - 1); }
    if (e.key === 'Enter') {
      const list = hits();
      const target = list[selected >= 0 ? selected : 0];
      if (target) { e.preventDefault(); location.href = target.href; dialog.close(); }
    }
  });
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  results.addEventListener('click', e => { if (e.target.closest('.search-hit')) dialog.close(); });

  window.openSiteSearch = open;
}

function buildSearchIndex() {
  const entries = [];
  const add = (group, title, url, context) => {
    title = (title || '').replace(/\s+/g, ' ').trim();
    context = (context || '').replace(/\s+/g, ' ').trim();
    if (!title) return;
    entries.push({ group, title, url, context, hay: `${title} ${context}`.toLowerCase() });
  };

  SITE_PAGES.forEach(p => add('Pages', p.title, p.url, ''));

  PUBS.forEach(p => add('Publications', p.title,
    `publications.html?q=${encodeURIComponent(p.title.slice(0, 60))}`,
    `${p.year} · ${p.journal || ''} · ${(p.authors || []).join(', ')}`));

  const parser = new DOMParser();
  const pages = SITE_PAGES.map(page =>
    fetch(page.url)
      .then(r => (r.ok ? r.text() : Promise.reject(r.status)))
      .then(html => {
        const doc = parser.parseFromString(html, 'text/html');
        const main = doc.querySelector('main');
        if (!main) return;
        main.querySelectorAll('h2, h3, .instrument-name, summary').forEach(el => {
          if (el.closest('[aria-hidden="true"]')) return;
          const anchor = el.id ? el : el.closest('[id]');
          const url = page.url + (anchor && anchor.id !== 'main' ? `#${anchor.id}` : '');
          const box = el.closest('article, tr, details, section');
          let text = '';
          if (box) {
            // Put a space after each element so words from neighbouring
            // tags ("2026" and "Publication") do not run together
            const copy = box.cloneNode(true);
            copy.querySelectorAll('*').forEach(child => child.append(' '));
            text = copy.textContent.replace(el.textContent, '');
          }
          const context = page.title + ' · ' + text.replace(/\s+/g, ' ').trim().slice(0, 140);
          add('On the site', el.textContent, url, context);
        });
      })
  );

  return Promise.allSettled(pages).then(outcomes => {
    if (outcomes.every(o => o.status === 'rejected')) entries.partial = true;
    return entries;
  });
}


// --------------------------------------------------------------------------
// 11. Keyboard shortcuts
// --------------------------------------------------------------------------
function initShortcuts() {
  const dialog = document.createElement('dialog');
  dialog.className = 'shortcuts-dialog';
  dialog.setAttribute('aria-labelledby', 'shortcuts-title');
  dialog.innerHTML = `
    <div class="dialog-head">
      <h2 id="shortcuts-title">Keyboard shortcuts</h2>
      <button class="icon-btn" type="button" aria-label="Close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
    </div>
    <div class="shortcut-list">
      <div><span>Search the site</span><span><kbd>/</kbd> or <kbd>Ctrl</kbd> <kbd>K</kbd></span></div>
      <div><span>Switch light or dark theme</span><kbd>T</kbd></div>
      <div><span>Back to the top</span><kbd>Home</kbd></div>
      <div><span>Show this list</span><kbd>?</kbd></div>
      <div><span>Close a window or menu</span><kbd>Esc</kbd></div>
    </div>`;
  document.body.appendChild(dialog);
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

  const showHelp = () => { if (!dialog.open) dialog.showModal(); };
  document.querySelectorAll('[data-open-shortcuts]').forEach(b => b.addEventListener('click', showHelp));

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (window.openSiteSearch) window.openSiteSearch();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || document.querySelector('dialog[open]')) return;

    if (e.key === '/') { e.preventDefault(); if (window.openSiteSearch) window.openSiteSearch(); }
    else if (e.key === '?') { e.preventDefault(); showHelp(); }
    else if (e.key === 't' || e.key === 'T') { toggleTheme(); }
  });
}


// --------------------------------------------------------------------------
// 12. Share and copy buttons
//     <button data-copy="text">  copies the text
//     <button data-share>        opens the phone's share sheet, or copies
//                                the page address where there is none
// --------------------------------------------------------------------------
function initShareAndCopy() {
  document.addEventListener('click', e => {
    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      copyText(copyBtn.dataset.copy, copyBtn.dataset.copyMessage || 'Copied to clipboard');
      return;
    }
    const shareBtn = e.target.closest('[data-share]');
    if (shareBtn) {
      const data = { title: document.title, url: location.href.split('#')[0] };
      if (navigator.share) {
        navigator.share(data).catch(() => { /* closed by the visitor */ });
      } else {
        copyText(data.url, 'Link to this page copied');
      }
    }
  });
}


// --------------------------------------------------------------------------
// 13. Visitor counter (footer)
//     Two sources, tried in order. GoatCounter is the accurate number (the
//     same as the dashboard at basilrg.goatcounter.com) but ad blockers
//     stop it; counterapi.dev gets past most blockers but is less
//     reliable. Whichever answers first is shown; if neither does, the
//     counter stays hidden rather than showing a broken number.
// --------------------------------------------------------------------------
const COUNTER_SOURCES = [
  {
    url: 'https://basilrg.goatcounter.com/counter/TOTAL.json',
    read: data => data.count_unique || data.count,
    noun: 'visitor'
  },
  {
    url: 'https://api.counterapi.dev/v1/basil-research-group/site-visits/',
    read: data => (typeof data.count === 'number' ? data.count.toLocaleString('en-IN') : null),
    noun: 'visit'
  }
];

function initVisitorCount() {
  const el = document.getElementById('visitor-count');
  if (!el || location.protocol === 'file:') return;

  const attempt = i => {
    if (i >= COUNTER_SOURCES.length) return;
    const source = COUNTER_SOURCES[i];
    fetch(source.url, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(data => {
        const value = source.read(data);
        if (!value) return Promise.reject('no count');
        const plural = String(value).replace(/[^0-9]/g, '') === '1' ? '' : 's';
        el.innerHTML = `<i class="fa-regular fa-eye" aria-hidden="true"></i> ${escapeHtml(value)} ${source.noun}${plural}`;
        el.hidden = false;
      })
      .catch(() => attempt(i + 1));
  };
  attempt(0);
}
