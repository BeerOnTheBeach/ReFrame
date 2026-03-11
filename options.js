'use strict';

const DEFAULTS = { pos: 'left', offsetX: 10, offsetY: 10, hotkey: 'Alt+R' };

const form         = document.getElementById('settings-form');
const offsetXInput = document.getElementById('offset-x');
const offsetYInput = document.getElementById('offset-y');
const hotkeyInput   = document.getElementById('hotkey');
const clearBtn      = document.getElementById('clear-hotkey');
const savedMsg      = document.getElementById('saved-msg');

// ── Load saved settings ───────────────────────────────────────────────────────

chrome.storage.sync.get(DEFAULTS, (s) => {
  const radio = document.querySelector(`input[name="pos"][value="${s.pos}"]`);
  if (radio) radio.checked = true;
  offsetXInput.value = s.offsetX ?? DEFAULTS.offsetX;
  offsetYInput.value = s.offsetY ?? DEFAULTS.offsetY;
  hotkeyInput.value  = s.hotkey ?? '';
});

// ── Hotkey recording ──────────────────────────────────────────────────────────

hotkeyInput.addEventListener('focus', () => {
  hotkeyInput.classList.add('recording');
  hotkeyInput.placeholder = 'Press a key combination…';
});

hotkeyInput.addEventListener('blur', () => {
  hotkeyInput.classList.remove('recording');
  hotkeyInput.placeholder = 'Click here, then press a key combo…';
});

hotkeyInput.addEventListener('keydown', (e) => {
  e.preventDefault();
  const parts = [];
  if (e.ctrlKey)  parts.push('Ctrl');
  if (e.altKey)   parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  if (e.metaKey)  parts.push('Meta');

  // Only register if a non-modifier key is also pressed
  const key = e.key;
  if (['Control', 'Alt', 'Shift', 'Meta'].includes(key)) return;

  parts.push(key.length === 1 ? key.toUpperCase() : key);
  hotkeyInput.value = parts.join('+');
  hotkeyInput.blur();
});

clearBtn.addEventListener('click', () => {
  hotkeyInput.value = '';
  hotkeyInput.focus();
});

// ── Save ──────────────────────────────────────────────────────────────────────

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const checkedPos = document.querySelector('input[name="pos"]:checked');
  const newSettings = {
    pos:     checkedPos ? checkedPos.value : DEFAULTS.pos,
    offsetX: parseInt(offsetXInput.value, 10) ?? DEFAULTS.offsetX,
    offsetY: parseInt(offsetYInput.value, 10) ?? DEFAULTS.offsetY,
    hotkey:  hotkeyInput.value.trim(),
  };

  chrome.storage.sync.set(newSettings, () => {
    savedMsg.hidden = false;
    setTimeout(() => { savedMsg.hidden = true; }, 2200);
  });
});
