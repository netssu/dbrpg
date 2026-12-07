/* Absorção Majin: PB (ou ficha) + BP da vítima → temporária ou slot permanente. */
'use strict';

const $ = s => document.querySelector(s);

const DEF = {
  fonte: 'pb', charId: '',
  pb: 20, slots: 0, estagio: 0, dano: '', defesa: '', pv: '',
  vitModo: 'bp', vitNome: '', vitBp: 1000, vitPb: 10,
  tipo: 'temp', pag: 'vitima',
};
let S = Object.assign({}, DEF, Store.get('majin', {}));
let chars = Store.chars().map(R.normalizeChar);
const majins = () => chars.filter(c => c.raca === 'majin');
const sheet = () => (S.fonte === 'ficha' ? chars.find(c => c.id === S.charId) || majins()[0] || chars[0] || null : null);
const canWrite = () => { const sh = sheet(); return !!sh && sh.raca === 'majin'; };
const saveS = () => Store.set('majin', S);

/* ---------- Dados ---------- */
function majin() {
  const sh = sheet();
  if (sh) {
    const filled = R.majinSlotsFilled(sh);
    return {
      c: sh, b: R.compute(sh), nome: sh.nome, filled,
      estagio: filled ? R.formState(sh, R.FORMS.majin[filled - 1]).estagio : 0,
      tem: { dano: true, defesa: true, pv: true }, tp: n(sh.tp), ess: n(sh.majin.essencias),
    };
  }
  const c = R.newChar();
  const filled = Math.max(0, Math.min(4, n(S.slots)));
  Object.assign(c, {
    nome: 'Majin', raca: 'majin', pbFixo: n(S.pb),
    danoFixo: n(S.dano), defesaFixa: n(S.defesa), pvMaxFixo: n(S.pv),
  });
  for (let i = 0; i < filled; i++) {
    c.majin.slots[i].tem = true;
    c.formas['slot' + (i + 1)] = { tem: true, estagio: i === filled - 1 ? n(S.estagio) : 3 };
  }
  return {
    c, b: R.compute(c), nome: 'Majin', filled, estagio: filled ? n(S.estagio) : 0,
    tem: { dano: n(S.dano) > 0, defesa: n(S.defesa) > 0, pv: n(S.pv) > 0 }, tp: null, ess: null,
  };
}

function vitima() {
  if (S.vitModo === 'pb') return { nome: S.vitNome, pb: n(S.vitPb), bp: R.bpFromPB(n(S.vitPb)) };
  return { nome: S.vitNome, bp: n(S.vitBp), pb: R.pbFromBP(n(S.vitBp)) };
}

/* ---------- Entradas ---------- */
const opt = (v, l, cur) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`;
const seg = (name, cur, items, cls = '') =>
  `<div class="seg ${cls}">${items.map(([k, l]) => `<button type="button" data-seg="${name}" data-v="${k}" class="${cur === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;

function renderInputs() {
  const ms = [...majins(), ...chars.filter(c => c.raca !== 'majin')];
  const sh = sheet();
  $('#secMajin').innerHTML = `
    <div class="row" style="margin-bottom:10px"><h2 style="margin:0">Seu Majin</h2><span class="spacer"></span>
      ${seg('fonte', S.fonte, [['pb', 'Digitar o PB'], ['ficha', 'Usar a ficha']])}</div>
    ${S.fonte === 'ficha' ? (ms.length ? `
      <label class="f"><span>Ficha</span><select data-s="charId">${ms.map(c => opt(c.id, `${c.nome} · ${R.RACAS[c.raca] || c.raca}`, sh && sh.id)).join('')}</select></label>
      <p class="small muted" style="margin:6px 0 0">${(() => { const b = R.compute(sh); return `PB ${fmt1(b.pb)} · Dano ${b.dano} · Defesa ${b.defesa} · PV ${b.pvMax}`; })()}<br>
        ${sh.raca === 'majin' ? 'Slots e TP vêm da <a href="ficha.html">ficha</a>.' : 'Essa ficha não é Majin: as contas usam os valores dela, mas nada é salvo nela.'}</p>` :
      `<p class="small muted" style="margin:0">Nenhuma ficha neste navegador. Use "Digitar o PB".</p>`) : `
      <div class="grid g3 keep3">
        <label class="f"><span>PB atual</span><input type="number" min="0" step="0.1" data-s="pb" value="${esc(S.pb)}"></label>
        <label class="f"><span>Slots cheios</span><select data-s="slots" data-num data-rr>${[0, 1, 2, 3, 4].map(i => opt(i, i, S.slots)).join('')}</select></label>
        ${n(S.slots) ? `<label class="f"><span>Estágio do último</span><select data-s="estagio" data-num>${R.STAGES_MAJIN.map((s, i) => opt(i, s, S.estagio)).join('')}</select></label>` : '<span></span>'}
        <label class="f"><span>Seu Dano</span><input type="number" min="0" data-s="dano" value="${esc(S.dano)}" placeholder="base"></label>
        <label class="f"><span>Sua Defesa</span><input type="number" min="0" data-s="defesa" value="${esc(S.defesa)}" placeholder="base"></label>
        <label class="f"><span>Seus PV máx.</span><input type="number" min="0" data-s="pv" value="${esc(S.pv)}" placeholder="base"></label>
      </div>`}`;

  $('#secVitima').innerHTML = `
    <div class="row" style="margin-bottom:10px"><h2 style="margin:0">A vítima</h2><span class="spacer"></span>
      ${seg('vitModo', S.vitModo, [['bp', 'BP'], ['pb', 'PB']])}</div>
    <div class="grid g2">
      ${S.vitModo === 'pb'
        ? `<label class="f"><span>PB da vítima</span><input type="number" min="0" step="0.1" data-s="vitPb" value="${esc(S.vitPb)}"></label>`
        : `<label class="f"><span>BP da vítima</span><input type="number" min="0" data-s="vitBp" value="${esc(S.vitBp)}"></label>`}
      <label class="f"><span>Nome (opcional)</span><input data-s="vitNome" value="${esc(S.vitNome)}"></label>
    </div>`;
}

/* ---------- Resultado ---------- */
function facts(list) {
  return `<div class="facts">${list.filter(Boolean).map(([k, v]) => `<div><span>${k}</span> <b>${v}</b></div>`).join('')}</div>`;
}
/** Dano, Defesa e PV: o valor real em destaque e a conta embaixo. */
function statBoxes(m, s, line) {
  const box = (k, tem, base, mult, val, extra = '') => `<div class="stat"><div class="k">${k}</div>
    ${tem ? `<div class="v">${fmt(val)}${extra}</div><div class="tiny muted">${fmt(base)} × ${fmt(mult, 1)}</div>`
      : `<div class="v">×${fmt(mult, 1)}</div><div class="tiny muted">preencha acima</div>`}</div>`;
  return `<div class="grid g3 keep3" style="margin-top:10px">
    ${box('Dano', m.tem.dano, m.b.dano, line.d, s.dano, ` <small>piso ${fmt(s.piso)}</small>`)}
    ${box('Defesa', m.tem.defesa, m.b.defesa, line.df, s.defesa)}
    ${box('PV', m.tem.pv, m.b.pvMax, line.c, s.pv)}
  </div>`;
}

function render() {
  const m = majin();
  const v = vitima();
  const b = m.b;
  const ratio = v.bp / Math.max(1, b.bp);
  const slotBp = m.filled ? R.FORMS.majin[m.filled - 1].bp : 1;
  const tp80 = ratio >= 0.5;

  let body = '';
  if (S.tipo === 'temp') {
    const t = R.absTier(ratio);
    const line = { d: t.dano, df: t.def, c: t.corpo, pbc: Math.cbrt(t.bp), bp: t.bp };
    const s = R.lineStats(m.c, b, line);
    const slotsMelhor = m.filled && slotBp >= t.bp;
    body = `
      <div class="big-line"><span class="from">BP ${fmt(b.bp)} →</span><span class="to">${fmt(s.bp)}</span></div>
      ${statBoxes(m, s, line)}
      ${facts([['Dura', t.dura]])}
      ${slotsMelhor ? `<p class="note">Seus ${m.filled} slot(s) já dão BP ${fmt(Math.round(b.bp * slotBp))}. A absorção não soma com eles: vale o maior, então fique nos slots.</p>` : ''}
      <ul class="checks">
        <li class="${tp80 ? '' : 'no'}">+80 TP ${tp80 ? '' : `<span class="muted">(precisa de BP ${fmt(Math.ceil(b.bp / 2))})</span>`}</li>
        <li class="${ratio >= 0.25 ? '' : 'no'}">+1 Essência <span class="muted">${ratio >= 0.25 ? 'se for o adversário principal de um combate relevante ou decisivo' : `(precisa de BP ${fmt(Math.ceil(b.bp / 4))})`}</span></li>
      </ul>
      <p class="small muted" style="margin:0">Pode usar 1 técnica da vítima enquanto ela estiver dentro. Só uma absorção temporária por vez.</p>
      ${canWrite() ? `<div class="row" style="margin-top:12px">
        <button class="primary" data-act="useTemp">Registrar na ficha</button>
        ${tp80 ? '<button data-act="tp80">+80 TP na ficha</button>' : ''}
        ${ratio >= 0.25 ? '<button data-act="ess">+1 Essência na ficha</button>' : ''}</div>` : ''}`;
  } else if (m.filled >= 4) {
    body = '<p style="margin:0">Os 4 slots já estão cheios. Para trocar, solte uma vítima antiga; a nova precisa ter metade do seu BP.</p>';
  } else {
    const next = m.filled + 1;
    const f = R.FORMS.majin[next - 1];
    let reqOk, reqTxt;
    if (next === 1) {
      reqOk = b.pb >= 22.5;
      reqTxt = `PB 22,5 <span class="muted">(tem ${fmt1(b.pb)}${!reqOk && b.pb >= 20 ? '; dá para despertar no PB 20 por 200 TP num combate decisivo' : ''})</span>`;
    } else {
      reqOk = m.estagio >= (next === 2 ? 1 : 3);
      reqTxt = `${f.exige} <span class="muted">(está em ${R.STAGES_MAJIN[m.estagio]})</span>`;
    }
    const vitOk = ratio >= 0.5;
    const line = { d: f.dano, df: f.def, c: f.corpo, pbc: f.pbc, bp: f.bp, form: f, stage: 0 };
    const s = R.lineStats(m.c, b, line);
    const pags = [['vitima', 'Com a vítima', f.tpSlot[0]], ['sem', 'Sem vítima', f.tpSlot[1]], ['essencias', 'Sem vítima + 3 Essências', f.tpSlot[0]]];
    if (next === 1) pags.push(['despertar', 'Despertar (PB 20)', 200]);
    body = `
      <p style="margin:0 0 4px"><b>${next}º slot</b> <span class="muted">· igual a ${f.equivale}</span></p>
      <div class="big-line"><span class="from">BP ${fmt(b.bp)} →</span><span class="to">${fmt(s.bp)}</span></div>
      ${statBoxes(m, s, line)}
      ${facts([['Ativar', `${s.costs.at} marcas + ${s.costs.fol} Fôlego`], ['Manter', `${s.costs.ma}/turno`]])}
      <ul class="checks">
        <li class="${reqOk ? '' : 'no'}">${reqTxt}</li>
        <li class="${vitOk ? '' : 'no'}">Vítima com metade do seu BP <span class="muted">(${fmt(Math.ceil(b.bp / 2))} ou mais)</span></li>
      </ul>
      <table style="max-width:460px">
        ${pags.map(([k, l, tp]) => `<tr><td>${l}</td><td class="num"><b>${fmt(tp)}</b> TP</td></tr>`).join('')}
      </table>
      <p class="small muted" style="margin:8px 0 0">${tp80 ? 'Ganha +80 TP pela absorção. ' : ''}O slot começa Instável e copia 1 técnica da vítima.${m.tp !== null ? ` Você tem ${fmt(m.tp)} TP e ${m.ess} Essência(s).` : ''}</p>
      ${canWrite() ? `<div class="row" style="margin-top:12px">
        <select class="sm" data-s="pag">${pags.map(([k, l, tp]) => opt(k, `${l} (${tp} TP)`, S.pag)).join('')}</select>
        <label class="chk small"><input type="checkbox" id="payTP" checked> descontar TP</label>
        <button class="primary" data-act="fillSlot">Preencher o ${next}º slot na ficha</button></div>` : ''}`;
  }

  $('#secOut').innerHTML = `
    <div class="row" style="margin-bottom:14px">
      ${seg('tipo', S.tipo, [['temp', 'Temporária'], ['slot', 'Permanente (slot)']], 'big')}
      <span class="spacer"></span>
      <span class="muted">a vítima tem <b style="color:var(--text)">${pct(ratio, 1)}</b> do seu BP</span>
    </div>${body}`;

  renderRef(m);
}

function renderRef(m) {
  const b = m.b;
  const open = $('#secRef').open;
  $('#secRef').innerHTML = `
    <summary>Tabelas e regras</summary>
    <table style="margin-bottom:14px">
      <tr><th>Vítima ÷ seu BP</th><th class="num">Dano</th><th class="num">Def.</th><th class="num">PV</th><th class="num">BP</th><th>Dura</th></tr>
      ${R.ABS_TEMP.map(t => `<tr><td>${t.label}</td><td class="num">×${fmt(t.dano, 1)}</td><td class="num">×${t.def}</td><td class="num">×${t.corpo}</td><td class="num">×${t.bp}</td><td>${t.dura}</td></tr>`).join('')}
    </table>
    <div class="tablewrap"><table style="margin-bottom:14px">
      <tr><th>Slots</th><th>Igual a</th><th class="num">Dano</th><th class="num">Def.</th><th class="num">PV</th><th class="num">BP</th><th class="num">Seu BP</th><th class="num">TP c/ vítima</th><th class="num">TP sem</th></tr>
      ${R.FORMS.majin.map((f, i) => `<tr class="${i < m.filled ? 'hl' : ''}"><td>${f.slot}</td><td>${f.equivale}</td><td class="num">×${fmt(f.dano, 1)}</td><td class="num">×${f.def}</td>
        <td class="num">×${f.corpo}</td><td class="num">×${f.bp}</td><td class="num">${fmt(Math.round(b.bp * f.bp))}</td><td class="num">${f.tpSlot[0]}</td><td class="num">${f.tpSlot[1]}</td></tr>`).join('')}
    </table></div>
    <ol class="small" style="padding-left:18px;margin:0">
      <li>Só adversários derrotados em combate (0 PV ou 0 Ki). Aliados, voluntários e quem se esgotou de propósito não servem.</li>
      <li>A vítima a até 2 quadrados. Custa 6 de Fôlego + 3 marcas de Ki; é uma ação.</li>
      <li>Concentre até o início do próximo turno. Pode se defender, mas se sofrer dano, falha.</li>
      <li>Depois escolha: absorção temporária ou slot permanente.</li>
      <li>Capangas só servem para absorção temporária.</li>
      <li>Libertar (só com o Majin nocauteado): vítima temporária faz Vontade CD 13 a cada 10 min; vítima de slot gasta 2 marcas e faz Vontade CD 23.</li>
    </ol>`;
  $('#secRef').open = open;
}

/* ---------- Ações na ficha ---------- */
function sheetAction(a) {
  const c = sheet();
  if (!canWrite()) return;
  if (!c) return;
  const v = vitima();
  const quando = new Date().toLocaleString('pt-BR');
  if (a === 'useTemp') {
    c.majin.temp = { ativa: true, nome: v.nome || 'vítima', bp: v.bp };
    c.log.unshift({ quando, txt: `Absorção temporária: ${v.nome || 'vítima'} (BP ${fmt(v.bp)})`, tp: 0 });
    toast('Absorção registrada');
  }
  if (a === 'tp80') { c.tp = n(c.tp) + 80; c.log.unshift({ quando, txt: 'Absorção (+80 TP)', tp: 80 }); toast('+80 TP'); }
  if (a === 'ess') { c.majin.essencias = n(c.majin.essencias) + 1; toast('+1 Essência'); }
  if (a === 'fillSlot') {
    const filled = R.majinSlotsFilled(c);
    if (filled >= 4) return;
    const f = R.FORMS.majin[filled];
    const cost = { vitima: f.tpSlot[0], sem: f.tpSlot[1], essencias: f.tpSlot[0], despertar: 200 }[S.pag] || f.tpSlot[0];
    if (!confirm(`Preencher o ${filled + 1}º slot por ${cost} TP?`)) return;
    const comVitima = S.pag === 'vitima' || S.pag === 'despertar';
    c.majin.slots[filled] = { tem: true, nome: comVitima ? (v.nome || 'vítima') : '', bp: comVitima ? v.bp : 0 };
    c.formas[f.id] = { tem: true, estagio: 0, semanas: 0 };
    if ($('#payTP') && $('#payTP').checked) { c.tp = n(c.tp) - cost; c.tpGasto = n(c.tpGasto) + cost; }
    if (S.pag === 'essencias') c.majin.essencias = Math.max(0, n(c.majin.essencias) - 3);
    c.log.unshift({ quando, txt: `${f.nome} preenchido`, tp: -cost });
    toast(`${filled + 1}º slot preenchido`);
  }
  Store.saveChars(chars);
  render();
}

/* ---------- Eventos ---------- */
const app = $('#app');
app.addEventListener('input', e => {
  const t = e.target;
  if (!t.dataset.s) return;
  setPath(S, t.dataset.s, inputValue(t));
  saveS();
  if (t.dataset.rr !== undefined || t.dataset.s === 'charId') renderInputs();
  render();
});
app.addEventListener('click', e => {
  const sg = e.target.closest('[data-seg]');
  if (sg) {
    S[sg.dataset.seg] = sg.dataset.v;
    saveS();
    if (sg.dataset.seg !== 'tipo') renderInputs();
    return render();
  }
  const el = e.target.closest('[data-act]');
  if (el) sheetAction(el.dataset.act);
});
window.addEventListener('storage', () => { chars = Store.chars().map(R.normalizeChar); renderInputs(); render(); });

if (!S.charId && majins()[0]) S.charId = majins()[0].id;
renderInputs();
render();
