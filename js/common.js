/* Utilidades compartilhadas por todas as páginas: armazenamento, navegação, formatação. */
'use strict';

const Store = {
  get(key, def) {
    try {
      const raw = localStorage.getItem('dbrpg.' + key);
      return raw == null ? def : JSON.parse(raw);
    } catch (e) { return def; }
  },
  set(key, val) { localStorage.setItem('dbrpg.' + key, JSON.stringify(val)); },
  del(key) { localStorage.removeItem('dbrpg.' + key); },

  // Personagens dos jogadores
  chars() { return Store.get('chars', []); },
  saveChars(list) { Store.set('chars', list); },
  currentId() { return Store.get('currentChar', null); },
  setCurrentId(id) { Store.set('currentChar', id); },

  // Inimigos do mestre
  enemies() { return Store.get('enemies', []); },
  saveEnemies(list) { Store.set('enemies', list); },
};

function uid() { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }

const NAV_ITEMS = [
  ['index.html', 'Início'],
  ['ficha.html', 'Ficha'],
  ['majin.html', 'Majin'],
  ['calculadora.html', 'Calculadora'],
  ['mestre.html', 'Mestre'],
  ['estamina.html', 'Fôlego'],
  ['tokens.html', 'Tokens'],
];

function renderNav() {
  const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const nav = document.createElement('nav');
  nav.className = 'topnav';
  nav.innerHTML = `<a class="brand" href="index.html">DB RPG <span>v5</span></a>` +
    NAV_ITEMS.map(([href, label]) =>
      `<a class="nav${here === href ? ' active' : ''}" href="${href}">${label}</a>`).join('');
  document.body.prepend(nav);
}

/* ---------- Números ---------- */
const EPS = 1e-9;
function ceilS(x) { return Math.ceil(x - EPS); }
function floorS(x) { return Math.floor(x + EPS); }
function n(v, def = 0) { const x = Number(v); return Number.isFinite(x) ? x : def; }

function fmt(x, dec = 0) {
  if (x == null || !Number.isFinite(x)) return '—';
  return x.toLocaleString('pt-BR', { maximumFractionDigits: dec, minimumFractionDigits: 0 });
}
function fmt1(x) { return fmt(x, 1); }
function pct(x, dec = 0) { return fmt(x * 100, dec) + '%'; }
function mult(x) { return '×' + fmt(x, 2); }

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- Caminhos em objetos (para binding de inputs) ---------- */
function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function setPath(obj, path, val) {
  const keys = path.split('.');
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (o[k] == null || typeof o[k] !== 'object') o[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
    o = o[k];
  }
  o[keys[keys.length - 1]] = val;
}
function inputValue(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.type === 'number') return el.value === '' ? '' : Number(el.value);
  if (el.dataset.num !== undefined) return Number(el.value);
  return el.value;
}

/* ---------- Arquivos ---------- */
function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function readFileText(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsText(file);
  });
}

function toast(msg, ms = 2200) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

function slug(s) {
  return String(s || 'ficha').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'ficha';
}

document.addEventListener('DOMContentLoaded', renderNav);
