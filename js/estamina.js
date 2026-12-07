/* Helper de Fôlego (estamina) do jogador. */
'use strict';

const $ = s => document.querySelector(s);
const DICE = [4, 6, 8, 10, 12, 20];

let S = Object.assign({
  advs: 1, caps: 0, fad: 0, roupa: 0, ajuste: 0,
  folego: 16, guarda: 0, desgaste: 0, hist: [], undo: [],
}, Store.get('folego', {}));

function maxFolego() {
  const advs = n(S.advs), caps = n(S.caps);
  const extraAdv = Math.max(0, advs - 1);
  const extraCap = advs >= 1 ? caps : Math.max(0, caps - 1);
  return Math.max(0, 16 + 6 * extraAdv + 10 * extraCap - 2 * n(S.fad) - n(S.roupa) + n(S.ajuste));
}
function limiteAtaque() {
  const advs = n(S.advs), caps = n(S.caps);
  const extra = Math.max(0, advs - 1) + (advs >= 1 ? caps : Math.max(0, caps - 1));
  return 10 + 6 * extra;
}

function save() { Store.set('folego', S); }
function snap() {
  const { undo, ...rest } = S;
  S.undo = [JSON.stringify(rest)].concat(undo || []).slice(0, 40);
}
function hist(txt) { S.hist.unshift(txt); S.hist = S.hist.slice(0, 30); }

function spend(v, label, isDie) {
  snap();
  const reacao = $('#modoReacao').checked;
  let rest = v, fromG = 0, fromF = 0;
  if (reacao) { fromG = Math.min(S.guarda, rest); S.guarda -= fromG; rest -= fromG; }
  fromF = Math.min(Math.max(0, S.folego), rest); S.folego -= fromF; rest -= fromF;
  if (!reacao && rest > 0) { const g = Math.min(S.guarda, rest); S.guarda -= g; fromG += g; rest -= g; }
  if (rest > 0) { S.folego -= rest; }
  if (isDie && $('#contaAcao').checked) S.desgaste = Math.min(9, n(S.desgaste) + 1);
  hist(`${label}: −${v}${fromG ? ` (${fromG} da Guarda)` : ''}${rest > 0 ? ' (faltou Fôlego)' : ''}`);
  save(); render();
}

function render() {
  const m = maxFolego();
  $('#big').textContent = S.folego;
  $('#big').classList.toggle('low', S.folego < 4);
  $('#maxLine').textContent = `de ${m}`;
  $('#barFill').style.width = (m ? Math.max(0, Math.min(100, (S.folego / m) * 100)) : 0) + '%';
  $('#guarda').textContent = S.guarda;
  const total = Math.max(0, S.folego) + S.guarda;
  const best = DICE.filter(d => d <= total).pop();
  $('#reagir').textContent = best ? 'd' + best : 'nada';
  $('#reagir').className = 'v ' + (best ? '' : 'bad');
  const des = n(S.desgaste);
  $('#desg').innerHTML = ['0', '−1', '−2'].map((t, i) =>
    `<div class="${Math.min(des, 2) === i ? (i === 0 ? 'on0' : 'on') : ''}">${t}</div>`).join('') +
    `<div style="width:auto;padding:8px 10px">${des} ação(ões)</div>`;
  $('#dice').innerHTML = DICE.map(d => {
    const ok = d <= ($('#modoReacao').checked ? total : Math.max(0, S.folego) + S.guarda);
    return `<button data-die="${d}" ${ok ? '' : 'style="opacity:.45"'}>d${d}<small>custa ${d}</small></button>`;
  }).join('');
  $('#limite').textContent = limiteAtaque();
  $('#hist').innerHTML = S.hist.length ? S.hist.map(h => `<div>${esc(h)}</div>`).join('') : 'Nada ainda.';
  ['advs', 'caps', 'fad', 'ajuste'].forEach(k => { if (document.activeElement !== $('#' + k)) $('#' + k).value = S[k]; });
  $('#roupa').value = String(S.roupa);
}

/* ---------------- Eventos ---------------- */
$('#dice').addEventListener('click', e => {
  const b = e.target.closest('[data-die]');
  if (b) spend(n(b.dataset.die), 'd' + b.dataset.die, true);
});
document.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => {
  const v = n(b.dataset.v);
  if (v < 0) spend(-v, 'Gasto', false);
  else { snap(); S.folego += v; hist(`+${v}`); save(); render(); }
}));
$('#btnCustom').onclick = () => {
  const v = n($('#custom').value);
  if (!v) return;
  spend(v, 'Gasto', false);
  $('#custom').value = '';
};
$('#btnTurn').onclick = () => {
  snap();
  S.guarda = Math.min(6, Math.max(0, S.folego));
  S.folego = maxFolego();
  S.desgaste = 0;
  S.hist = [`Novo turno: Fôlego ${S.folego}, Guarda ${S.guarda}`];
  save(); render();
};
$('#btnReset').onclick = () => {
  snap();
  S.folego = maxFolego(); S.guarda = 0; S.desgaste = 0;
  S.hist = ['Resetado'];
  save(); render();
};
$('#btnUndo').onclick = () => {
  if (!S.undo.length) return toast('Nada para desfazer');
  const prev = JSON.parse(S.undo[0]);
  S = Object.assign(prev, { undo: S.undo.slice(1) });
  save(); render();
};
['advs', 'caps', 'fad', 'ajuste', 'roupa'].forEach(k => $('#' + k).addEventListener('input', e => {
  const before = maxFolego();
  S[k] = n(e.target.value);
  const after = maxFolego();
  if (S.folego === before || S.folego > after) S.folego = after;
  save(); render();
}));
$('#modoReacao').addEventListener('change', render);

render();
