/* Ficha: entrada compacta e saída pronta para copiar na ficha de papel. */
'use strict';

const $ = s => document.querySelector(s);

let chars = Store.chars().map(R.normalizeChar);
let ch = null;
let tpOpen = false; // painel "Melhorias com TP" aberto

function save() {
  const i = chars.findIndex(c => c.id === ch.id);
  if (i >= 0) chars[i] = ch; else chars.push(ch);
  Store.saveChars(chars);
  Store.setCurrentId(ch.id);
}

function applyCreation(c) {
  const s = R.startAttrs(c);
  const a = c.criacao;
  c.pv = s.pv + 6 * n(a.pv);
  c.for = s.for + n(a.for);
  c.res = s.res + n(a.res);
  c.ki = s.ki + n(a.ki);
  c.couracaPico = 0;
  if (c.raca === 'arcosiano') c.formas.f2 = { semanas: 0, ...(c.formas.f2 || {}), tem: true, estagio: Math.max(1, n((c.formas.f2 || {}).estagio)) };
}
function freshChar() {
  const c = R.newChar();
  applyCreation(c);
  return c;
}
function opt(value, label, cur) {
  return `<option value="${esc(value)}" ${String(value) === String(cur) ? 'selected' : ''}>${esc(label)}</option>`;
}
function curLines() { return R.lines(ch); }

/* ================= ENTRADA ================= */
function renderIn() {
  const sai = ch.raca === 'saiyajin';
  const forms = R.formsFor(ch);
  const isMajin = ch.raca === 'majin';
  const slots = R.majinSlotsFilled(ch);
  const d = ch.compras;
  const num = (path, label, v, ph = '') =>
    `<label class="f"><span>${label}</span><input type="number" inputmode="numeric" min="0" data-path="${path}" value="${v}" placeholder="${ph}"></label>`;
  const sel = (path, obj, cur, empty) => `<select class="sm" data-path="${path}" data-rr>${empty ? opt('', '—', cur) : ''}
    ${Object.entries(obj).map(([k, v]) => opt(k, v.nome, cur)).join('')}</select>`;

  $('#secIn').innerHTML = `
    <div class="grid fi-top">
      <label class="f"><span>Raça</span><select data-path="raca" data-rr>${Object.entries(R.RACAS).map(([k, v]) => opt(k, v, ch.raca)).join('')}</select></label>
      ${sai ? `<label class="f"><span>Classe</span><select data-path="classe" data-rr>${Object.entries(R.CLASSES).map(([k, v]) => opt(k, v.replace('Classe ', ''), ch.classe)).join('')}</select></label>` : ''}
      ${num('tp', 'TP', n(ch.tp) || '', '0')}
    </div>

    <div class="grid attrs" style="margin-top:8px">
      ${num('pv', 'PV', n(ch.pv))}${num('for', 'FOR', n(ch.for))}${num('res', 'RES', n(ch.res))}${num('ki', 'KI', n(ch.ki))}
    </div>

    <div class="row" style="margin-top:10px">
      <label class="chk small"><input type="checkbox" data-path="habilidades.controleAvancado" ${ch.habilidades.controleAvancado ? 'checked' : ''}> Controle Avançado</label>
      <span class="spacer"></span>
      <button class="sm" data-act="tpToggle">${tpOpen ? 'Fechar melhorias' : 'Melhorias com TP'}</button>
    </div>

    ${tpOpen ? `<div class="distrib">
      <div class="grid attrs">
        ${num('compras.pv', 'Vida (+6)', n(d.pv) || '', '0')}${num('compras.for', 'FOR', n(d.for) || '', '0')}${num('compras.res', 'RES', n(d.res) || '', '0')}${num('compras.ki', 'KI', n(d.ki) || '', '0')}
      </div>
      <div class="small" data-o="distrib" style="margin:8px 0"></div>
      <div class="row" style="gap:6px">
        <select class="sm" id="maxAttr">${opt('for', 'FOR')}${opt('res', 'RES')}${opt('ki', 'KI')}${opt('pv', 'Vida')}</select>
        <button class="sm" data-act="max">Máximo</button>
        <span class="spacer"></span>
        <button class="sm" data-act="clearDist">Limpar</button>
        <button class="sm primary" data-act="applyDist">Aplicar</button>
      </div>
    </div>` : ''}

    <div class="fi-sec">
      <div class="fi-h">${isMajin ? 'Slots' : 'Formas'}</div>
      <div class="row" style="gap:6px">
      ${isMajin ? `<select class="sm" data-act-sel="slots">${[0, 1, 2, 3, 4].map(i => opt(i, i + ' preenchido' + (i === 1 ? '' : 's'), slots)).join('')}</select>` : ''}
      ${forms.map(f => {
        const st = R.formState(ch, f);
        if (f.slot && !st.tem) return '';
        return `<span class="chip ${st.tem ? 'on' : ''}">
          ${f.slot ? `<b>${f.nome}</b>` : `<label class="chk"><input type="checkbox" data-path="formas.${f.id}.tem" data-rr ${st.tem ? 'checked' : ''}>${f.nome}</label>`}
          ${st.tem && !f.semEstagio ? `<select class="sm" data-path="formas.${f.id}.estagio" data-num data-rr>${R.stageNames(f).map((s, i) => opt(i, s, st.estagio)).join('')}</select>` : ''}
        </span>`;
      }).join('')}
      <span class="chip ${n(ch.kaioken) ? 'on' : ''}"><select class="sm" data-path="kaioken" data-num data-rr>
        ${opt(0, 'Sem Kaioken', n(ch.kaioken))}${R.KAIOKEN.map((k, i) => opt(i + 1, 'Até ' + k.nome, n(ch.kaioken))).join('')}</select></span>
      ${isMajin ? '<a class="small" href="majin.html">absorção →</a>' : ''}
      </div>
    </div>

    <div class="fi-sec">
      <div class="fi-h">Técnicas</div>
      <div class="row" style="gap:6px">
        <select id="catSel" class="sm" style="flex:1;min-width:0">${R.CATALOGO.filter(c => !c.raca || c.raca === ch.raca).map(c => `<option value="${R.CATALOGO.indexOf(c)}">${c.nome}</option>`).join('')}</select>
        <button class="sm" data-act="addCat">Adicionar</button>
        <button class="sm" data-act="addTec">Própria</button>
      </div>
      ${ch.tecnicas.map((t, i) => `<div class="tec">
        <div class="row" style="gap:6px;flex-wrap:nowrap">
          <input class="sm" data-path="tecnicas.${i}.nome" value="${esc(t.nome)}" style="flex:1;min-width:0">
          <button class="sm danger" data-act="delTec" data-i="${i}" aria-label="Remover">✕</button>
        </div>
        <div class="tec-sel">
          ${sel(`tecnicas.${i}.categoria`, R.TEC_CAT, t.categoria)}
          ${sel(`tecnicas.${i}.formato`, R.TEC_FORMATO, t.formato)}
          ${sel(`tecnicas.${i}.p1`, R.TEC_PROP, t.p1, true)}
          ${sel(`tecnicas.${i}.p2`, R.TEC_PROP, t.p2, true)}
        </div>
        <div class="tiny bad" data-o="terr:${i}"></div>
      </div>`).join('')}
    </div>

    <div class="row" style="margin-top:14px;gap:6px">
      <button class="sm" data-act="export">Exportar</button>
      <label class="btn sm" style="cursor:pointer">Importar<input id="fileImport" type="file" accept=".json,application/json" hidden></label>
    </div>`;
  renderNowPick();
}

/* ================= SAÍDA ================= */
function box(l, x, s = '', cls = '') {
  return `<div class="box ${cls}"><div class="l">${l}</div><div class="x">${x}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
}

/* ================= EM COMBATE ================= */
/* A vida atual fica guardada na forma em que foi digitada (pvLinha);
   nas outras formas ela aparece convertida: ÷ Corpo antigo × Corpo novo, para baixo. */
function curLine(lines = curLines()) { return lines.find(l => l.id === ch.linha) || lines[0]; }
function corpoOf(id, lines = curLines()) { return (lines.find(l => l.id === id) || lines[0]).c; }
function pvNow(lines = curLines()) {
  if (ch.pvAtual === '' || ch.pvAtual == null) return null;
  return floorS(n(ch.pvAtual) / corpoOf(ch.pvLinha || 'base', lines) * corpoOf(curLine(lines).id, lines));
}

function renderNowPick() {
  const lines = curLines();
  const cur = curLine(lines);
  const pv = pvNow(lines);
  $('#nowPick').innerHTML = `
    <div class="pick">${lines.map(l => `<button type="button" class="sm ${l.id === cur.id ? 'on' : ''}" data-act="pick" data-id="${esc(l.id)}">${esc(l.nome)}</button>`).join('')}</div>
    <div class="row" style="margin:10px 0;gap:8px;flex-wrap:nowrap">
      <label class="f" style="flex:1"><span>Vida atual (${esc(cur.nome)})</span>
        <input type="number" inputmode="numeric" min="0" id="pvNow" value="${pv == null ? '' : pv}" placeholder="vida cheia"></label>
      <button class="sm" data-act="pvFull" style="align-self:end">Cheia</button>
    </div>`;
}


function renderOut() {
  const b = R.compute(ch);
  const lines = curLines();
  const nx = R.nextPB(ch);
  const reunirFol = ch.habilidades.controleAvancado ? 4 : 6;
  const cortes = `Pleno &gt; ${fmt1(b.marcas * 0.75)} · Firme ≥ ${fmt1(b.marcas / 2)} · Ofegante ≥ ${fmt1(b.marcas / 4)}`;

  /* As caixas seguem a forma escolhida nos botões acima (Base, Kaioken, formas). */
  const l = curLine(lines);
  const s = R.lineStats(ch, b, l);
  const base = l.id === 'base';
  const pv = pvNow(lines);
  const chg = base ? '' : 'chg';
  const kv = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  $('#sheetVals').innerHTML = `
    <p class="small muted noprint" style="margin:0 0 8px">Próximo PB: +${nx.falta} melhoria(s) = ${fmt(nx.tp)} TP → PB ${nx.alvo} · BP ${fmt(nx.bpAlvo)}</p>
    ${base ? '' : `<p class="small" style="margin:0 0 8px">Valores em <b>${esc(l.nome)}</b> <span class="muted">· em destaque o que mudou da base</span></p>`}
    <div class="sheet">
      ${box('BP', fmt(s.bp), base ? 'PB³' : `base ${fmt(b.bp)}`, 'bp ' + chg)}
      ${box(base ? 'PB' : 'PB de combate', fmt1(s.pbc), base ? '' : `base ${fmt1(b.pb)}`, chg)}
      ${pv == null
        ? box('PV máximos', fmt(s.pv), base ? `${fmt(b.pv)} + ${b.couraca} Couraça` : `base ${fmt(b.pvMax)}`, chg)
        : box('Vida', fmt(pv), `de ${fmt(s.pv)} máx`, chg)}
      ${box('FOR', b.for, `teste +${R.attrBonus(b.for)}`)}
      ${box('RES', b.res, `teste +${R.attrBonus(b.res)}`)}
      ${box('KI', b.ki, base ? `teste +${R.attrBonus(b.ki)}` : `combate ${fmt(s.kiCombate)}`)}
      ${box('Dano', fmt(s.dano), `piso ${fmt(s.piso)}${base ? '' : ` · base ${b.dano}`}`, chg)}
      ${box('Defesa', fmt(s.defesa), base ? '' : `base ${b.defesa}`, chg)}
      ${box('Marcas de Ki', b.marcas, cortes)}
      ${box('Reunir Ki', '+' + b.reunir, `${reunirFol} de Fôlego`)}
      ${box('Rajada de Ki', R.scaleKi(1, b.pb) + ' Ki', 'soco: 0 Ki')}
      ${box('Morte em', '−' + fmt(ch.raca === 'arcosiano' ? s.pv : Math.ceil(s.pv / 2)) + ' PV', ch.raca === 'arcosiano' ? '−100%' : '−50%', chg)}
      ${s.kkPv ? box('Kaioken', `−${fmt(s.kkPv)} PV`, 'por turno', chg) : ''}
      ${s.costs ? box('Manter forma', `${s.costs.ma} marcas`, `por turno · ativar ${s.costs.at} + ${s.costs.fol} Fôlego`, chg) : ''}
    </div>
    ${ch.tecnicas.length ? `<div class="kv" style="margin-top:6px">${ch.tecnicas.map(t => { const ts = R.tecStats(t, b, l.d); return kv(esc(t.nome), `${fmt(ts.dano)} / ${fmt(ts.piso)}`); }).join('')}</div>` : ''}
    ${base ? '' : '<p class="tiny muted noprint" style="margin:6px 0 0">Trocar de forma nos botões converte a vida: × Corpo ao transformar, ÷ Corpo ao voltar (para baixo).</p>'}`;

  /* Custos das formas em marcas, por estágio */
  const owned = R.formsFor(ch).filter(f => R.formState(ch, f).tem && f.ki);
  $('#secForms').innerHTML = `
    <h2 style="margin-bottom:6px">Formas · custo em marcas</h2>
    ${owned.length ? `${owned.map(f => {
        const st = R.formState(ch, f).estagio;
        const c = [0, 1, 2, 3].map(i => R.formCosts(f, i, b.marcas));
        const mark = key => f.semEstagio ? String(c[0][key]) : c.map((x, i) => i === st ? `<u>${x[key]}</u>` : x[key]).join(' / ');
        return `<div class="lcard">
          <div class="row"><b>${f.nome}</b><span class="muted small">${f.semEstagio ? '' : R.stageNames(f)[st] + ' · '}Corpo ×${fmt(f.corpo, 2)}</span></div>
          <div class="kv"><div><span>Ativar</span><b>${mark('at')}</b></div><div><span>Manter</span><b>${mark('ma')}</b></div><div><span>Fôlego</span><b>${mark('fol')}</b></div></div>
        </div>`;
      }).join('')}
    <p class="tiny muted" style="margin:4px 0 0">${owned.some(f => f.slot) ? 'Instável / Estabilizada / Integrada / Perfeita' : 'Despertada / Controlada / Dominada / Masterizada'} · sublinhado: o estágio atual · refaça quando o PB subir.</p>`
    : '<p class="small muted" style="margin:0">Nenhuma forma com custo de Ki marcada.</p>'}
    ${n(ch.kaioken) ? `<p class="small" style="margin:6px 0 0">Kaioken: ligar custa 2 de Fôlego (não é ação); a perda de PV por turno está no bloco de combate.</p>` : ''}`;

  /* Técnicas: custo já ajustado ao PB */
  $('#secTec').innerHTML = `
    <h2 style="margin-bottom:6px">Técnicas · Ki ajustado ao PB ${fmt1(b.pb)}</h2>
    <div class="tablewrap"><table class="tight">
      <tr><th>Técnica</th><th>Tipo</th><th class="num">Ki</th><th class="num">Alc.</th><th class="num">TP</th></tr>
      <tr><td><b>Soco</b></td><td class="small">Física</td><td class="num">0</td><td class="num">1</td><td class="num">—</td></tr>
      <tr><td><b>Rajada de Ki</b></td><td class="small">Ki</td><td class="num">${R.scaleKi(1, b.pb)}</td><td class="num">12</td><td class="num">—</td></tr>
      ${ch.tecnicas.map(t => {
        const s = R.tecStats(t, b, 1);
        const props = s.props.map(p => R.TEC_PROP[p].nome + (p === 'preciso' ? ' +1' : '')).join(', ');
        return `<tr><td class="wrap"><b>${esc(t.nome)}</b></td><td class="small wrap">${s.familia} ${s.cat.nome} · ${s.fo.nome}${props ? ' · ' + props : ''}</td>
          <td class="num"><b>${s.ki}</b></td><td class="num">${s.fo.alcance}</td><td class="num">${fmt(s.tp)}</td></tr>`;
      }).join('')}
    </table></div>`;

  /* Resumo da distribuição (entrada) */
  const d = ch.compras;
  const tot = n(d.pv) + n(d.for) + n(d.res) + n(d.ki);
  const cost = R.improveCostFrom(ch, b.soma, tot);
  const prev = R.compute({ ...ch, pv: n(ch.pv) + 6 * n(d.pv), for: n(ch.for) + n(d.for), res: n(ch.res) + n(d.res), ki: n(ch.ki) + n(d.ki), couracaPico: b.couraca });
  const sobra = n(ch.tp) - cost;
  const txt = `${tot} melhoria(s) = <b>${fmt(cost)} TP</b> · <span class="${sobra < 0 ? 'bad' : 'good'}">sobram ${fmt(sobra)}</span><br>
    PB ${fmt1(prev.pb)} · BP <b>${fmt(prev.bp)}</b> · Dano ${prev.dano} · Def ${prev.defesa} · PV ${prev.pvMax}`;
  const O = { distrib: txt };
  ch.tecnicas.forEach((t, i) => { O['terr:' + i] = R.tecStats(t, b, 1).erros.join(' · '); });
  document.querySelectorAll('[data-o]').forEach(el => { if (O[el.dataset.o] !== undefined) el.innerHTML = O[el.dataset.o]; });
  syncInputs();
}

function syncInputs() {
  document.querySelectorAll('#secIn [data-path]').forEach(el => {
    if (el === document.activeElement) return;
    const v = getPath(ch, el.dataset.path);
    if (el.type === 'checkbox') el.checked = !!v;
    else if (el.type === 'number') { const s = !v ? '' : String(v); if (el.value !== s && !(el.value === '' && !v)) el.value = s; }
  });
}

/* ================= TEXTO PARA COPIAR ================= */
function plainText() {
  const b = R.compute(ch);
  const L = [];
  L.push(`PV ${b.pvMax} (${b.pv} + ${b.couraca} Couraça) · FOR ${b.for} (+${R.attrBonus(b.for)}) · RES ${b.res} (+${R.attrBonus(b.res)}) · KI ${b.ki} (+${R.attrBonus(b.ki)})`);
  L.push(`PB ${fmt1(b.pb)} · BP ${fmt(b.bp)} · Marcas de Ki ${b.marcas} · Reunir Ki +${b.reunir}`);
  L.push(`Dano ${b.dano} (piso ${b.piso}) · Defesa ${b.defesa}`);
  const owned = R.formsFor(ch).filter(f => R.formState(ch, f).tem && f.ki);
  if (owned.length) {
    L.push('');
    L.push('FORMAS (marcas por estágio)');
    owned.forEach(f => {
      const c = [0, 1, 2, 3].map(i => R.formCosts(f, i, b.marcas));
      L.push(`${f.nome} [${R.stageNames(f).map(x => x.slice(0, 3)).join('/')}]: ativar ${c.map(x => x.at).join('/')} (+${c.map(x => x.fol).join('/')} Fôlego) · manter ${c.map(x => x.ma).join('/')}`);
    });
  }
  L.push('');
  L.push(`TÉCNICAS: Soco 0 Ki · Rajada ${R.scaleKi(1, b.pb)} Ki` + ch.tecnicas.map(t => ` · ${t.nome} ${R.tecStats(t, b, 1).ki} Ki`).join(''));
  return L.join('\n');
}

/* ================= AÇÕES ================= */
function act(a, el) {
  const b = R.compute(ch);
  switch (a) {
    case 'tpToggle': tpOpen = !tpOpen; renderIn(); return renderOut();
    case 'pick': {
      // guarda a vida já convertida na forma nova, para a conta seguir dali
      const pv = pvNow();
      ch.linha = el.dataset.id;
      if (pv != null) { ch.pvAtual = floorS(pv / corpoOf(ch.pvLinha || 'base') * corpoOf(ch.linha)); ch.pvLinha = ch.linha; }
      save(); renderNowPick(); return renderOut();
    }
    case 'pvFull': ch.pvAtual = ''; ch.pvLinha = ch.linha; save(); renderNowPick(); return renderOut();
    case 'export': return downloadJSON('ficha-' + slug(R.RACAS[ch.raca] || 'personagem') + '.json', ch);
    case 'clearDist': ch.compras = { pv: 0, for: 0, res: 0, ki: 0 }; break;
    case 'max': {
      const k = $('#maxAttr').value;
      const d = ch.compras;
      const others = ['pv', 'for', 'res', 'ki'].filter(x => x !== k).reduce((s, x) => s + n(d[x]), 0);
      let q = 0;
      while (q < 100000 && R.improveCostFrom(ch, b.soma, others + q + 1) <= n(ch.tp)) q++;
      d[k] = q;
      break;
    }
    case 'applyDist': {
      const d = ch.compras;
      const tot = n(d.pv) + n(d.for) + n(d.res) + n(d.ki);
      {
        if (!tot) return toast('Nenhuma melhoria');
        const cost = R.improveCostFrom(ch, b.soma, tot);
        if (cost > n(ch.tp) && !confirm(`Custa ${cost} TP e você tem ${n(ch.tp)}. Aplicar mesmo assim?`)) return;
        const after = { pv: n(ch.pv) + 6 * n(d.pv), for: n(ch.for) + n(d.for), res: n(ch.res) + n(d.res), ki: n(ch.ki) + n(d.ki) };
        ch.couracaPico = n(d.res) > 0 ? Math.max(b.couraca, R.couraca(after.res, R.compute({ ...ch, ...after, couracaPico: 0 }).pb)) : b.couraca;
        Object.assign(ch, after);
        ch.tp = n(ch.tp) - cost;
        ch.tpGasto = n(ch.tpGasto) + cost;
        ch.log.unshift({ quando: new Date().toLocaleString('pt-BR'), txt: `${tot} melhorias`, tp: -cost });
        ch.compras = { pv: 0, for: 0, res: 0, ki: 0 };
        toast(`BP ${fmt(b.bp)} → ${fmt(R.compute(ch).bp)}`);
      }
      break;
    }
    case 'addTec': ch.tecnicas.push({ nome: 'Técnica', categoria: 'comum', formato: 'golpe', p1: '', p2: '' }); break;
    case 'addCat': {
      const c = R.CATALOGO[n($('#catSel').value)];
      ch.tecnicas.push({ nome: c.nome, categoria: c.categoria, formato: c.formato, p1: c.props[0] || '', p2: c.props[1] || '' });
      break;
    }
    case 'delTec': ch.tecnicas.splice(n(el.dataset.i), 1); break;
    default: return;
  }
  save();
  renderIn();
  renderOut();
}

/* ================= EVENTOS ================= */
const app = $('#app');
app.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.actSel === 'slots') {
    const k = n(t.value);
    ch.majin.slots.forEach((s, i) => { s.tem = i < k; });
    save(); renderIn(); return renderOut();
  }
  if (t.id === 'pvNow') {
    ch.pvAtual = t.value === '' ? '' : Math.max(0, n(t.value));
    ch.pvLinha = curLine().id;
    save(); return renderOut();
  }
  if (!t.dataset.path) return;
  // marcar uma forma já mostra os valores dela em "Em combate"
  const fm = /^formas\.([^.]+)\.tem$/.exec(t.dataset.path);
  if (fm) {
    if (t.checked) ch.linha = fm[1];
    else if (String(ch.linha).startsWith(fm[1])) ch.linha = 'base';
  }
  if (t.dataset.path === 'kaioken' && String(ch.linha).startsWith('base+') && !curLines().some(l => l.id === ch.linha)) ch.linha = 'base';
  setPath(ch, t.dataset.path, inputValue(t));
  save();
  if (t.dataset.rr !== undefined) renderIn();
  renderOut();
});
app.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el) act(el.dataset.act, el);
});
app.addEventListener('change', async e => {
  if (e.target.id !== 'fileImport') return;
  for (const file of e.target.files) {
    try {
      const data = JSON.parse(await readFileText(file));
      (Array.isArray(data) ? data : [data]).forEach(d => {
        const c = R.normalizeChar(d);
        if (chars.some(x => x.id === c.id)) c.id = uid();
        chars.push(c); ch = c;
      });
    } catch (err) { alert('Arquivo inválido: ' + file.name); }
  }
  save(); renderIn(); renderOut();
});
$('#btnPrint').onclick = () => window.print();
$('#btnCopy').onclick = async () => {
  try { await navigator.clipboard.writeText(plainText()); toast('Copiado'); }
  catch (e) { prompt('Copie o texto:', plainText()); }
};

(function init() {
  ch = chars.find(c => c.id === Store.currentId()) || chars[0];
  if (!ch) { ch = freshChar(); chars.push(ch); }
  save();
  renderIn();
  renderOut();
})();
