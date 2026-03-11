(() => {
  'use strict';

  // Selectors that identify a TYPO3 backend content iframe
  const SELECTORS = [
    '#typo3-contentIframe',
    'iframe.scaffold-content-module-iframe',
    'iframe.t3js-scaffold-content-module-iframe',
    'iframe[name="list_frame"]',
  ];

  const DEFAULTS = { pos: 'left', offsetX: 10, offsetY: 10, hotkey: 'Alt+R' };
  const BTN_SIZE  = 34; // px – must match .reframe-btn width/height in CSS

  let settings = { ...DEFAULTS };

  /** iframe element → button element */
  const registry    = new WeakMap();
  const knownIframes = new Set();

  // ── Reload helper ────────────────────────────────────────────────────────────

  function reloadIframe(iframe) {
    try {
      // Replicates right-click → "Reload frame" exactly
      iframe.contentWindow.location.reload();
    } catch {
      // Cross-origin fallback (unlikely in TYPO3 backend, but safe)
      // eslint-disable-next-line no-self-assign
      iframe.src = iframe.src;
    }
  }

  // ── Hotkey matching ──────────────────────────────────────────────────────────

  function matchesHotkey(e, hotkey) {
    if (!hotkey) return false;
    const parts = hotkey.toLowerCase().split('+');
    const key   = parts[parts.length - 1];
    return (
      e.key.toLowerCase()  === key &&
      e.ctrlKey  === parts.includes('ctrl')  &&
      e.altKey   === parts.includes('alt')   &&
      e.shiftKey === parts.includes('shift') &&
      e.metaKey  === parts.includes('meta')
    );
  }

  // ── Positioning ──────────────────────────────────────────────────────────────

  function positionButton(btn, iframe) {
    const rect   = iframe.getBoundingClientRect();
    const hidden = rect.width === 0 || rect.height === 0 || rect.top < 0;
    btn.style.display = hidden ? 'none' : '';
    if (hidden) return;

    const offX = Number(settings.offsetX) || 0;
    const offY = Number(settings.offsetY) || 0;
    const top  = rect.top + offY;

    let left;
    switch (settings.pos) {
      case 'right':  left = rect.right - BTN_SIZE - offX;             break;
      case 'center': left = rect.left + rect.width / 2 - BTN_SIZE / 2; break;
      default:       left = rect.left + offX;                         break; // 'left'
    }

    btn.style.top  = `${top}px`;
    btn.style.left = `${left}px`;
  }

  // ── Button factory ───────────────────────────────────────────────────────────

  function triggerReload(iframe, btn) {
    btn.classList.add('reframe-btn--spinning');
    reloadIframe(iframe);
    setTimeout(() => btn.classList.remove('reframe-btn--spinning'), 700);
  }

  function createButton(iframe) {
    const btn = document.createElement('button');
    btn.className = 'reframe-btn';
    btn.title = 'Reload frame';
    btn.setAttribute('aria-label', 'Reload frame');
    btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
           fill="none" stroke="currentColor"
           stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M23 4v6h-6"/>
        <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
      </svg>`;

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerReload(iframe, btn);
    });

    document.body.appendChild(btn);
    registry.set(iframe, btn);
    positionButton(btn, iframe);
    attachHotkeyToIframe(iframe);
  }

  // ── Discovery (light DOM + shadow DOM) ───────────────────────────────────────

  function collectIframes(root, found) {
    for (const sel of SELECTORS) {
      try { root.querySelectorAll(sel).forEach(el => found.add(el)); } catch { /* noop */ }
    }
    // Pierce shadow roots
    root.querySelectorAll('*').forEach(el => {
      if (el.shadowRoot) collectIframes(el.shadowRoot, found);
    });
  }

  function syncButtons() {
    const found = new Set();
    collectIframes(document, found);

    found.forEach(iframe => {
      if (!registry.has(iframe)) {
        knownIframes.add(iframe);
        createButton(iframe);
      } else {
        positionButton(registry.get(iframe), iframe);
      }
    });
  }

  // ── Debounce helper ──────────────────────────────────────────────────────────

  let syncTimer;
  function debouncedSync() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncButtons, 80);
  }

  // ── Hotkey listener ──────────────────────────────────────────────────────────

  function handleHotkey(e) {
    if (!matchesHotkey(e, settings.hotkey)) return;
    e.preventDefault();
    knownIframes.forEach(iframe => {
      const btn = registry.get(iframe);
      if (btn) triggerReload(iframe, btn);
    });
  }

  // Listen on the parent document (hotkey works when focus is outside the iframe)
  document.addEventListener('keydown', handleHotkey);

  // Also listen inside each iframe's document so the hotkey keeps working
  // after the user has clicked inside the frame. Re-attaches on every navigation.
  function attachHotkeyToIframe(iframe) {
    const attach = () => {
      try {
        iframe.contentDocument.addEventListener('keydown', handleHotkey);
      } catch {
        // cross-origin – silently skip
      }
    };
    iframe.addEventListener('load', attach);
    attach(); // in case the iframe is already loaded
  }

  // ── Bootstrap (load settings first, then inject buttons) ────────────────────

  chrome.storage.sync.get(DEFAULTS, (stored) => {
    settings = { ...DEFAULTS, ...stored };
    syncButtons();
  });

  // Reflect live settings changes while the TYPO3 tab is open
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    if (changes.pos)     settings.pos     = changes.pos.newValue;
    if (changes.offsetX) settings.offsetX = changes.offsetX.newValue;
    if (changes.offsetY) settings.offsetY = changes.offsetY.newValue;
    if (changes.hotkey)  settings.hotkey  = changes.hotkey.newValue;
    syncButtons(); // reposition all buttons
  });

  window.addEventListener('scroll', debouncedSync, { passive: true });
  window.addEventListener('resize', debouncedSync, { passive: true });

  // Watch for TYPO3 dynamically injecting / replacing the iframe
  new MutationObserver((mutations) => {
    const relevant = mutations.some(m =>
      [...m.addedNodes].some(n => n.nodeType === Node.ELEMENT_NODE)
    );
    if (relevant) debouncedSync();
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
