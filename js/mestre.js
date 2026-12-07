/* Painel do mestre: inimigos importados por JSON, PV / Ki / Fôlego e dano em tempo real. */
'use strict';

const $ = s => document.querySelector(s);

let cfg = Object.assign({ jogadores: 1 }, Store.get('mestreCfg', {}));
let atacantes = Store.get('mestreAtacantes', []);
let enemies = Store.enemies().map(ensureEnemy);
const draft = {}; // valores digitados no painel de dano de cada inimigo (não são salvos)

function saveAll() { Store.saveEnemies(enemies); }
function pick(o, ...keys) {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k];
  return undefined;
}

/* ================= Normalização ================= */
function stdForm(f, estagio) {
  return { id: f.id, ref: f.id, nome: f.nome, dano: f.dano, def: f.def, corpo: f.corpo, pbc: f.pbc, bp: f.bp, estagio, kkOk: !!f.kkOk };
}
function findStdForm(key) {
  const k = String(key).toLowerCase().trim();
  return R.ALL_FORMS.find(f => f.id === k || f.nome.toLowerCase() === k);
}

function kaiokenIndex(v) {
  if (v === undefined || v === null || v === '' || v === false) return 0;
  if (typeof v === 'string') {
    const i = R.KAIOKEN.findIndex(k => k.id === v.toLowerCase().replace('×', 'x'));
    if (i >= 0) return i + 1;
    v = n(v.replace(/[^\d]/g, ''));
  }
  const map = { 2: 1, 4: 2, 10: 3, 20: 4, 1: 1, 3: 3 };
  return map[n(v)] || 0;
}

function normalizeEnemy(raw) {
  raw = raw || {};
  const e = {
    uid: uid(), nome: pick(raw, 'nome', 'name') || 'Inimigo', raca: raw.raca || '',
    capanga: !!(raw.capanga || /capanga/i.test(raw.tipo || '')), notas: raw.notas || '',
    formasLista: [], kaioken: 0, tecnicas: [],
  };
  const pv = pick(raw, 'pv', 'vida', 'hp', 'PV');
  const fo = pick(raw, 'for', 'forca', 'força', 'FOR');
  const re = pick(raw, 'res', 'resistencia', 'resistência', 'RES');
  const ki = pick(raw, 'ki', 'KI');
  const pbIn = n(pick(raw, 'pb', 'PB'));
  const bpIn = n(pick(raw, 'bp', 'BP'));
  if ([pv, fo, re, ki].every(x => x === undefined)) {
    const pb = pbIn || (bpIn ? R.pbFromBP(bpIn) : 10);
    Object.assign(e, R.npcFromPB(pb));
  } else {
    e.pv = n(pv); e.for = n(fo); e.res = n(re); e.ki = n(ki);
  }
  if (pbIn) e.pbFixo = pbIn;
  if (bpIn) e.bpFixo = bpIn;
  e.danoFixo = n(pick(raw, 'dano', 'danoFixo'));
  e.defesaFixa = n(pick(raw, 'defesa', 'defesaFixa'));
  e.pvMaxFixo = n(pick(raw, 'pvMax', 'pvMaximo', 'pvmax', 'pvMaxFixo'));
  e.marcasFixas = n(pick(raw, 'marcas', 'marcasKi', 'marcasFixas'));
  e.couracaPico = n(raw.couracaPico);

  const isSheet = (raw.formas && !Array.isArray(raw.formas)) || raw.majin || (raw.compras && raw.criacao);
  if (isSheet) {
    const c = R.normalizeChar(raw);
    e.raca = c.raca;
    R.formsFor(c).forEach(f => { const st = R.formState(c, f); if (st.tem) e.formasLista.push(stdForm(f, st.estagio)); });
    e.kaioken = n(c.kaioken);
    e.tecnicas = c.tecnicas.map(t => ({ ...t }));
  } else {
    (Array.isArray(raw.formas) ? raw.formas : []).forEach(fr => {
      if (typeof fr === 'string') {
        const f = findStdForm(fr);
        if (f) e.formasLista.push(stdForm(f, 3));
        return;
      }
      const f = fr.id && fr.dano === undefined ? findStdForm(fr.id) : (fr.nome && fr.dano === undefined ? findStdForm(fr.nome) : null);
      if (f) { e.formasLista.push(stdForm(f, fr.estagio === undefined ? 3 : R.parseStage(fr.estagio))); return; }
      const bp = n(fr.bp, 1) || 1;
      e.formasLista.push({
        id: 'c_' + uid(), nome: fr.nome || 'Forma', dano: n(fr.dano, 1) || 1, def: n(pick(fr, 'defesa', 'def'), 1) || 1,
        corpo: n(fr.corpo, 1) || 1, bp, pbc: n(fr.pbc) || Math.cbrt(bp), estagio: R.parseStage(fr.estagio),
        ativar: n(fr.ativar), manter: n(fr.manter), folego: n(fr.folego),
      });
    });
    e.kaioken = kaiokenIndex(raw.kaioken);
    (Array.isArray(raw.tecnicas) ? raw.tecnicas : []).forEach(t => {
      if (typeof t === 'string') {
        const c = R.CATALOGO.find(x => x.nome.toLowerCase() === t.toLowerCase());
        if (c) e.tecnicas.push({ nome: c.nome, categoria: c.categoria, formato: c.formato, p1: c.props[0] || '', p2: c.props[1] || '' });
        return;
      }
      const props = t.propriedades || t.props || [t.p1, t.p2];
      const tt = {
        nome: t.nome || 'Técnica', categoria: R.TEC_CAT[t.categoria] ? t.categoria : 'comum',
        formato: R.TEC_FORMATO[t.formato] ? t.formato : 'golpe', p1: (props && props[0]) || '', p2: (props && props[1]) || '',
      };
      if (t.dano !== undefined) tt.danoFixo = n(t.dano);
      if (t.ki !== undefined) tt.kiFixo = n(t.ki);
      e.tecnicas.push(tt);
    });
  }
  e.estado = Object.assign(baseEstado(e), raw.estado && raw.estado.pv !== undefined ? raw.estado : {});
  return ensureEnemy(e);
}

function baseEstado(e) {
  const b = R.compute(e);
  return { pv: b.pvMax, ki: b.marcas, folego: 0, guarda: 0, desgaste: 0, fadiga: 0, ajuste: 0, forma: '', kk: 0, recem: false, log: [], undo: [] };
}

function ensureEnemy(e) {
  e.uid = e.uid || uid();
  e.formasLista = e.formasLista || [];
  e.tecnicas = e.tecnicas || [];
  e.estado = Object.assign(baseEstado(e), e.estado || {});
  if (!e.estado._init) { e.estado.folego = folegoMax(e); e.estado._init = true; }
  return e;
}

/* ================= Valores atuais ================= */
function formOf(e, id) { return id ? e.formasLista.find(x => x.id === id) : null; }
function corpoOf(e, formaId, kkIdx) {
  const f = formOf(e, formaId);
  const kk = kkIdx ? R.KAIOKEN[kkIdx - 1] : null;
  return (f ? f.corpo : 1) * (kk ? kk.mult : 1);
}
function eView(e, over = {}) {
  const st = Object.assign({}, e.estado, over);
  const b = R.compute(e);
  const f = formOf(e, st.forma);
  const kk = st.kk ? R.KAIOKEN[st.kk - 1] : null;
  const line = {
    d: (f ? f.dano : 1) * (kk ? kk.mult : 1), df: (f ? f.def : 1) * (kk ? kk.mult : 1), c: (f ? f.corpo : 1) * (kk ? kk.mult : 1),
    pbc: (f ? f.pbc : 1) * (kk ? kk.pbc : 1), bp: (f ? f.bp : 1) * (kk ? kk.bp : 1), kk,
  };
  return { b, f, kk, line, ls: R.lineStats(e, b, line) };
}
function formCost(e, f, marcas) {
  if (!f) return { at: 0, ma: 0, fol: 0 };
  if (f.ref) return R.formCosts(R.formById(f.ref), f.estagio, marcas);
  return { at: n(f.ativar), ma: n(f.manter), fol: n(f.folego) };
}
function folegoMax(e) {
  if (e.capanga) return 0;
  const st = e.estado || {};
  let m = 16 + 6 * Math.max(0, n(cfg.jogadores, 1) - 1) - 2 * n(st.fadiga) + n(st.ajuste);
  const f = formOf(e, st.forma);
  if (f && f.ref === 'ssj_g3') m -= 2;
  return Math.max(0, m);
}
function deathAt(e, ls) { return -Math.ceil(ls.pv * (e.raca === 'arcosiano' ? 1 : 0.5)); }

function enemyAttacks(e) {
  const { b, line, ls } = eView(e);
  const list = [
    { nome: 'Soco', dano: ls.dano, ki: 0, perf: false },
    { nome: 'Rajada de Ki', dano: ls.dano, ki: R.scaleKi(1, b.pb), perf: false },
  ];
  e.tecnicas.forEach(t => {
    const s = R.tecStats(t, b, line.d);
    list.push({
      nome: t.nome, dano: t.danoFixo ? ceilS(t.danoFixo * line.d) : s.dano, ki: t.kiFixo !== undefined ? t.kiFixo : s.ki,
      perf: s.perfurante, preciso: s.preciso, carregado: s.carregado,
    });
  });
  return list;
}

/* ================= Ações ================= */
function log(e, txt) {
  e.estado.log.unshift(txt);
  e.estado.log = e.estado.log.slice(0, 40);
}
function pushUndo(e) {
  const { undo, log: lg, ...rest } = e.estado;
  e.estado.undo = [JSON.stringify({ ...rest, log: lg })].concat(undo || []).slice(0, 30);
}
function undo(e) {
  const u = e.estado.undo || [];
  if (!u.length) return toast('Nada para desfazer');
  const prev = JSON.parse(u[0]);
  e.estado = Object.assign(prev, { undo: u.slice(1) });
}

function calcDamage(e) {
  const d = draft[e.uid] || {};
  const { ls } = eView(e);
  const dano = n(d.dano);
  let acertos = d.acertos === undefined || d.acertos === '' ? 1 : n(d.acertos);
  let margemTxt = '';
  if (d.rolAtk !== undefined && d.rolAtk !== '') {
    const def = d.rolDef === undefined || d.rolDef === '' ? 1 : n(d.rolDef);
    const margem = n(d.rolAtk) - def;
    acertos = R.hitsFromMargin(margem);
    margemTxt = `margem ${margem} → ${acertos} acerto(s) · `;
  }
  const ph = R.perHit(dano, ls.defesa, !!d.perf);
  const abismo = n(d.pbc) > 0 && ls.pbc >= 3 * n(d.pbc) && !(d.perf || d.disco);
  const per = abismo ? 0 : ph.dmg;
  return { dano, acertos, ph, per, total: per * acertos, abismo, margemTxt, def: ls.defesa };
}

function applyDamage(e, total, desc) {
  const st = e.estado;
  const before = st.pv;
  if (e.capanga) { if (total > 0) st.pv = Math.min(st.pv, 0); }
  else if (st.pv > 0) st.pv = Math.max(0, st.pv - total);
  else st.pv -= total;
  if (before > 0 && st.pv <= 0) { if (!e.capanga) st.fadiga = Math.min(3, n(st.fadiga) + 1); log(e, `${e.nome} caiu`); }
  log(e, `${desc}: −${fmt(total)} PV (${fmt(before)} → ${fmt(st.pv)})`);
}

function changeForm(e, newForma, newKK) {
  const st = e.estado;
  const old = { forma: st.forma, kk: st.kk };
  const oldC = corpoOf(e, st.forma, st.kk);
  const newC = corpoOf(e, newForma, newKK);
  if (st.pv > 0) st.pv = ceilS(floorS(st.pv / oldC) * newC);
  st.forma = newForma; st.kk = newKK;
  const { b, ls } = eView(e);
  if (newForma !== old.forma) {
    if (newForma) {
      const f = formOf(e, newForma);
      const c = formCost(e, f, b.marcas);
      st.ki -= c.at; st.folego -= c.fol; st.recem = true;
      log(e, `Transformou: ${f.nome} (−${c.at} Ki, −${c.fol} Fôlego) · PV × ${fmt(f.corpo, 2)}`);
    } else log(e, 'Voltou à forma base');
  }
  if (newKK !== old.kk) {
    if (newKK) {
      const kk = R.KAIOKEN[newKK - 1];
      const loss = ceilS(ls.pv * kk.pv);
      st.folego -= 2;
      log(e, `Ligou ${kk.nome} (−2 Fôlego)`);
      applyDamage(e, loss, `${kk.nome} (${pct(kk.pv)} dos PV)`);
    } else log(e, 'Desligou o Kaioken');
  }
  if (st.folego < 0) { log(e, 'Fôlego ficou negativo'); }
  if (st.ki <= 0) log(e, 'Ki zerado: Esgotado (cai incapacitado)');
}

function newTurn(e) {
  const st = e.estado;
  if (!e.capanga) {
    st.guarda = Math.min(6, Math.max(0, st.folego));
    st.folego = folegoMax(e);
  }
  st.desgaste = 0;
  const { b, ls, kk } = eView(e);
  const f = formOf(e, st.forma);
  if (f) {
    if (st.recem) st.recem = false;
    else {
      const c = formCost(e, f, b.marcas);
      if (c.ma) { st.ki -= c.ma; log(e, `Manutenção de ${f.nome}: −${c.ma} Ki`); }
    }
  }
  if (kk) applyDamage(e, ceilS(ls.pv * kk.pv), `${kk.nome} no início do turno`);
  if (st.ki <= 0 && f) log(e, 'Ki zerado pela manutenção: cai Esgotado');
  log(e, `— Novo turno: Fôlego ${st.folego}, Guarda ${st.guarda} —`);
}

function restore(e) {
  const keep = { log: e.estado.log, undo: e.estado.undo };
  e.estado = Object.assign(baseEstado(e), keep, { _init: true });
  e.estado.folego = folegoMax(e);
  log(e, 'Restaurado (PV, Ki e Fôlego cheios)');
}

function enemyAction(e, a, el) {
  const st = e.estado;
  const { b, ls } = eView(e);
  pushUndo(e);
  switch (a) {
    case 'turn': newTurn(e); break;
    case 'die': {
      const d = n(el.dataset.d);
      let rest = d;
      const fromFol = Math.min(Math.max(0, st.folego), rest); st.folego -= fromFol; rest -= fromFol;
      const fromG = Math.min(st.guarda, rest); st.guarda -= fromG; rest -= fromG;
      if (rest > 0) { st.folego -= rest; log(e, `d${d} sem Fôlego suficiente`); }
      st.desgaste = n(st.desgaste) + 1;
      log(e, `Pagou d${d}${fromG ? ` (${fromG} da Guarda)` : ''} · ação nº ${st.desgaste}`);
      break;
    }
    case 'fol': st.folego += n(el.dataset.v); break;
    case 'gua': st.guarda = Math.max(0, st.guarda + n(el.dataset.v)); break;
    case 'des': st.desgaste = Math.max(0, n(st.desgaste) + n(el.dataset.v)); break;
    case 'ki': st.ki = Math.min(b.marcas, st.ki + n(el.dataset.v)); break;
    case 'reunir': {
      const custo = 6;
      st.folego -= custo; st.ki = Math.min(b.marcas, st.ki + b.reunir); st.desgaste = n(st.desgaste) + 1;
      log(e, `Reunir Ki: +${b.reunir} Ki (−${custo} Fôlego)`);
      break;
    }
    case 'fad': st.fadiga = Math.max(0, Math.min(3, n(st.fadiga) + n(el.dataset.v))); break;
    case 'dmg': {
      const c = calcDamage(e);
      if (!c.dano) { e.estado.undo.shift(); return toast('Informe o Dano do ataque'); }
      const name = (draft[e.uid] && draft[e.uid].atkNome) || 'Ataque';
      if (c.abismo) log(e, `${name}: abismo de poder, só Perfurante ou disco fere`);
      applyDamage(e, c.total, `${name} ${c.acertos}× (${c.per}/acerto)`);
      if (draft[e.uid]) { draft[e.uid].rolAtk = ''; draft[e.uid].rolDef = ''; }
      break;
    }
    case 'raw': {
      const v = n((draft[e.uid] || {}).raw);
      if (!v) { e.estado.undo.shift(); return toast('Informe o valor'); }
      applyDamage(e, v, 'Dano direto');
      break;
    }
    case 'heal': {
      const v = n((draft[e.uid] || {}).raw);
      if (!v) { e.estado.undo.shift(); return toast('Informe o valor'); }
      const before = st.pv; st.pv = Math.min(ls.pv, st.pv + v);
      log(e, `Curou +${fmt(st.pv - before)} PV`);
      break;
    }
    case 'tec': {
      const atk = enemyAttacks(e)[n(el.dataset.i)];
      st.ki -= atk.ki;
      log(e, `Usou ${atk.nome}${atk.ki ? ` (−${atk.ki} Ki)` : ''} · Dano ${atk.dano}`);
      if (st.ki <= 0 && atk.ki) log(e, 'Última marca: a técnica resolve e ele cai Esgotado');
      break;
    }
    case 'undo': e.estado.undo.shift(); undo(e); break;
    case 'reset': restore(e); break;
    case 'dup': {
      e.estado.undo.shift();
      const copy = JSON.parse(JSON.stringify(e));
      copy.uid = uid(); copy.nome = nextName(e.nome);
      copy.estado.log = []; copy.estado.undo = [];
      enemies.splice(enemies.indexOf(e) + 1, 0, copy);
      saveAll(); return renderAllCards();
    }
    case 'del':
      if (!confirm(`Remover ${e.nome}?`)) { e.estado.undo.shift(); return; }
      enemies = enemies.filter(x => x !== e); saveAll(); return renderAllCards();
    case 'fold': e.estado.undo.shift(); e.fechado = !e.fechado; break;
    default: e.estado.undo.shift(); return;
  }
  saveAll();
  renderCard(e);
}

function nextName(nome) {
  const m = nome.match(/^(.*?)(\d+)$/);
  const base = m ? m[1].trim() : nome;
  let i = 2;
  while (enemies.some(x => x.nome === `${base} ${i}`)) i++;
  return `${base} ${i}`;
}

/* ================= Render ================= */
function opt(value, label, cur) {
  return `<option value="${esc(value)}" ${String(value) === String(cur) ? 'selected' : ''}>${esc(label)}</option>`;
}
function bar(cls, cur, max, txt) {
  const w = max > 0 ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
  return `<div class="bar ${cls}"><div style="width:${w}%"></div><span class="t">${txt}</span></div>`;
}

function cardHTML(e) {
  const st = e.estado;
  const { b, f, kk, ls } = eView(e);
  const d = draft[e.uid] || (draft[e.uid] = {});
  const morto = st.pv <= deathAt(e, ls);
  const caido = st.pv <= 0 || (!e.capanga && st.ki <= 0);
  const fm = folegoMax(e);
  const des = n(st.desgaste);
  const nextMod = des === 0 ? '0' : des === 1 ? '−1' : '−2';
  const c = calcDamage(e);
  const badges = [
    e.capanga ? '<span class="badge yl">capanga</span>' : '',
    f ? `<span class="badge or">${esc(f.nome)}</span>` : '',
    kk ? `<span class="badge or">${kk.nome}</span>` : '',
    morto ? '<span class="badge rd">MORTO</span>' : st.pv <= 0 ? '<span class="badge rd">caído</span>' : '',
    !e.capanga && st.ki <= 0 ? '<span class="badge rd">Esgotado</span>' : '',
    st.fadiga ? `<span class="badge">Fadiga ${st.fadiga}</span>` : '',
  ].join(' ');
  const atks = enemyAttacks(e);
  const fCost = f ? formCost(e, f, b.marcas) : null;

  return `
  <div class="head">
    <div style="flex:1;min-width:0">
      <div class="name">${esc(e.nome)} ${badges}</div>
      <div class="bpmini">BP ${fmt(ls.bp)}</div>
      <div class="tiny muted">PB ${fmt1(b.pb)} · PB comb. ${fmt1(ls.pbc)} · <b style="color:var(--text)">Dano ${fmt(ls.dano)}</b> (piso ${ls.piso})
        · <b style="color:var(--text)">Defesa ${fmt(ls.defesa)}</b>${e.capanga ? '' : ` · ${b.marcas} marcas`}</div>
    </div>
    <div class="row" style="gap:4px">
      <button class="sm" data-a="undo" title="Desfazer">↶</button>
      <button class="sm" data-a="fold" title="Recolher">${e.fechado ? '▸' : '▾'}</button>
      <button class="sm" data-a="dup" title="Duplicar">⧉</button>
      <button class="sm" data-a="reset" title="Restaurar PV/Ki/Fôlego">⟲</button>
      <button class="sm danger" data-a="del" title="Remover">✕</button>
    </div>
  </div>

  <div class="sec" style="display:grid;gap:6px">
    ${bar('', st.pv, ls.pv, `PV ${fmt(st.pv)} / ${fmt(ls.pv)}`)}
    ${e.capanga ? '' : bar('ki', st.ki, b.marcas, `Ki ${st.ki} / ${b.marcas} · ${R.kiStateName(st.ki, b.marcas)}`)}
    ${e.capanga ? '' : bar('fo', st.folego, fm, `Fôlego ${st.folego} / ${fm}${st.guarda ? ` · Guarda ${st.guarda}` : ''}`)}
  </div>

  ${e.fechado ? '' : `
  ${e.capanga ? `<div class="sec small muted">Capanga: 1 ataque por turno com um d8 próprio, sem gastar nada. Não reage (defesa 1) e cai com qualquer acerto que cause dano.</div>` : `
  <div class="sec">
    <div class="row" style="justify-content:space-between">
      <div class="dice">${R.DICE.map(x => `<button class="sm" data-a="die" data-d="${x}" title="Pagar d${x}">d${x}</button>`).join('')}</div>
    </div>
    <div class="row" style="margin-top:6px">
      <span class="small">Fôlego</span>
      <button class="sm" data-a="fol" data-v="-1">−1</button><button class="sm" data-a="fol" data-v="-2">−2</button><button class="sm" data-a="fol" data-v="1">+1</button>
      <span class="small">Guarda</span><button class="sm" data-a="gua" data-v="-1">−1</button><button class="sm" data-a="gua" data-v="1">+1</button>
      <span class="small">Ki</span><button class="sm" data-a="ki" data-v="-1">−1</button><button class="sm" data-a="ki" data-v="1">+1</button>
      <button class="sm" data-a="reunir" title="Reunir Ki">Reunir +${b.reunir}</button>
    </div>
    <div class="row" style="margin-top:6px">
      <span class="small">Desgaste: <b>${des}</b> ações · próxima com <b class="${des ? 'bad' : 'good'}">${nextMod}</b></span>
      <button class="sm" data-a="des" data-v="-1">−</button><button class="sm" data-a="des" data-v="1">+</button>
      <span class="small">Fadiga</span><button class="sm" data-a="fad" data-v="-1">−</button><button class="sm" data-a="fad" data-v="1">+</button>
      <span class="spacer"></span>
      <button class="sm primary" data-a="turn">Novo turno</button>
    </div>
  </div>`}

  ${e.formasLista.length || e.kaioken ? `
  <div class="sec row">
    ${e.formasLista.length ? `<select class="sm" data-c="forma">${opt('', 'Forma base', st.forma)}${e.formasLista.map(x => opt(x.id, x.nome, st.forma)).join('')}</select>` : ''}
    ${f && f.ref && !R.formById(f.ref).semEstagio ? `<select class="sm" data-c="estagio">${R.stageNames(R.formById(f.ref)).map((s, i) => opt(i, s, f.estagio)).join('')}</select>` : ''}
    ${e.kaioken ? `<select class="sm" data-c="kk">${opt(0, 'Sem Kaioken', st.kk)}${R.KAIOKEN.slice(0, e.kaioken).map((k, i) => opt(i + 1, k.nome, st.kk)).join('')}</select>` : ''}
    ${fCost ? `<span class="tiny muted">Manter: ${fCost.ma} Ki/turno${st.recem ? ' (começa no próximo turno)' : ''}</span>` : ''}
    ${kk && f && (!f.kkOk || f.estagio < 3 || st.kk > 1) ? '<span class="tiny warn">Kaioken sobre forma: só Masterizada e até ×2</span>' : ''}
  </div>` : ''}

  <div class="sec">
    <div class="row" style="margin-bottom:6px">
      <b class="small">Dano recebido</b><span class="spacer"></span>
      ${atacantes.length ? `<select class="sm" data-dr="preset" style="max-width:220px">${opt('', 'Ataque de jogador…', '')}
        ${atacantes.map((a, i) => opt(i, `${a.nome} (${a.dano}${a.perf ? ', perf.' : ''})`, '')).join('')}</select>` : ''}
    </div>
    <div class="grid g4" style="gap:6px">
      <label class="f"><span>Dano</span><input type="number" class="sm" data-dr="dano" value="${esc(d.dano ?? '')}"></label>
      <label class="f"><span>Acertos</span><input type="number" class="sm" min="0" data-dr="acertos" value="${esc(d.acertos ?? 1)}"></label>
      <label class="f"><span>Dado ataque</span><input type="number" class="sm" data-dr="rolAtk" value="${esc(d.rolAtk ?? '')}" placeholder="opcional"></label>
      <label class="f"><span>Dado defesa</span><input type="number" class="sm" data-dr="rolDef" value="${esc(d.rolDef ?? '')}" placeholder="vazio = 1"></label>
    </div>
    <div class="row" style="margin-top:6px">
      <label class="chk small"><input type="checkbox" data-dr="perf" ${d.perf ? 'checked' : ''}> Perfurante</label>
      <label class="chk small"><input type="checkbox" data-dr="disco" ${d.disco ? 'checked' : ''}> Disco</label>
      <label class="small muted">PB comb. atacante <input type="number" class="sm w60" data-dr="pbc" value="${esc(d.pbc ?? '')}"></label>
    </div>
    <div class="note small" data-prev style="margin:8px 0">${previewText(e, c)}</div>
    <div class="row">
      <button class="primary sm" data-a="dmg">Aplicar dano</button>
      <span class="spacer"></span>
      <input type="number" class="sm w80" data-dr="raw" value="${esc(d.raw ?? '')}" placeholder="valor">
      <button class="sm" data-a="raw">Dano direto</button>
      <button class="sm ok" data-a="heal">Curar</button>
    </div>
  </div>

  <div class="sec">
    <div class="row" style="margin-bottom:4px"><b class="small">Ataques dele</b><span class="spacer"></span>
      <label class="tiny muted">Defesa do jogador <input type="number" class="sm w60" data-dr="defAlvo" value="${esc(d.defAlvo ?? '')}"></label></div>
    <table class="small">
      ${atks.map((a, i) => {
        const vs = d.defAlvo !== undefined && d.defAlvo !== '' ? R.perHit(a.dano, n(d.defAlvo), a.perf) : null;
        return `<tr><td>${esc(a.nome)}${a.perf ? ' <span class="tiny muted">perf.</span>' : ''}${a.preciso ? ' <span class="tiny muted">+1</span>' : ''}</td>
          <td class="num">${fmt(a.dano)}${a.carregado ? ` <span class="tiny muted">(${fmt(a.carregado)})</span>` : ''}</td>
          <td class="num muted">${a.ki ? a.ki + ' Ki' : '—'}</td>
          <td class="num">${vs ? `<b>${vs.dmg}</b>/acerto` : ''}</td>
          <td>${e.capanga ? '' : `<button class="sm" data-a="tec" data-i="${i}">usar</button>`}</td></tr>`;
      }).join('')}
    </table>
  </div>

  <div class="sec log">${st.log.slice(0, 12).map(l => `<div>${esc(l)}</div>`).join('') || '<div>Sem eventos.</div>'}</div>`}`;
}

function previewText(e, c) {
  if (!c.dano) return '<span class="muted">Escolha um ataque ou digite o Dano. Cada acerto causa Dano − Defesa, no mínimo o piso.</span>';
  if (c.abismo) return `<span class="bad">Abismo de poder: o PB de combate dele é 3× o do atacante ou mais. Só técnicas Perfurantes ou de disco ferem.</span>`;
  const capTxt = e.capanga && c.total > 0 ? ' → <b>capanga cai</b>' : '';
  return `${c.margemTxt}Dano ${c.dano} contra Defesa ${c.ph.def}${c.ph.def !== c.def ? ' (metade: Perfurante)' : ''}: <b>${c.per}</b> por acerto
    <span class="muted">(${c.ph.regra})</span> × ${c.acertos} = <b style="font-size:16px">${fmt(c.total)}</b> de dano${capTxt}`;
}

function renderCard(e) {
  const el = document.querySelector(`[data-card="${e.uid}"]`);
  if (!el) return renderAllCards();
  const { ls } = eView(e);
  el.className = 'enemy' + (e.estado.pv <= 0 ? ' down' : '');
  el.innerHTML = cardHTML(e);
}

function renderAllCards() {
  $('#enemies').innerHTML = enemies.map(e => `<div class="enemy${e.estado.pv <= 0 ? ' down' : ''}" data-card="${e.uid}">${cardHTML(e)}</div>`).join('');
  $('#empty').classList.toggle('hidden', enemies.length > 0);
}

function renderAtk() {
  $('#atkList').innerHTML = atacantes.length ? atacantes.map((a, i) =>
    `<div class="row" style="gap:4px;padding:2px 0"><span style="flex:1">${esc(a.nome)} · <b>${a.dano}</b>${a.perf ? ' · perf.' : ''}${a.disco ? ' · disco' : ''}${a.pbc ? ' · PB ' + fmt1(a.pbc) : ''}</span>
      <button class="sm danger" data-atkdel="${i}">✕</button></div>`).join('') +
    `<button class="sm danger" id="atkClear" style="margin-top:4px">Limpar lista</button>`
    : '<span class="muted">Adicione os ataques dos jogadores para escolher rápido em cada inimigo (ou use "Importar fichas deste navegador").</span>';
}

/* ================= Importação ================= */
function importData(data) {
  let list = Array.isArray(data) ? data : data && Array.isArray(data.inimigos) ? data.inimigos : [data];
  let count = 0;
  list.forEach(raw => {
    if (!raw || typeof raw !== 'object') return;
    const qtd = Math.max(1, n(raw.quantidade, 1));
    for (let i = 0; i < qtd; i++) {
      const e = normalizeEnemy(raw);
      if (qtd > 1) e.nome = `${e.nome} ${i + 1}`;
      enemies.push(e);
      count++;
    }
  });
  saveAll();
  renderAllCards();
  toast(`${count} inimigo(s) importado(s)`);
}

function addAttackersFromSheet(ch) {
  const c = R.normalizeChar(ch);
  const before = atacantes.length;
  R.lines(c).forEach(l => {
    const { stats, list } = R.attacksFor(c, l.id);
    list.filter(a => a.nome !== 'Rajada de Ki').forEach(a => {
      atacantes.push({ nome: `${c.nome} · ${l.nome} · ${a.nome}`, dano: a.dano, perf: !!a.perfurante, disco: !!a.disco, pbc: Math.round(stats.pbc * 10) / 10 });
    });
  });
  return atacantes.length - before;
}

const TEMPLATE = [
  { nome: 'Soldado de Elite', pv: 240, for: 40, res: 40, ki: 40, tecnicas: ['Golpe Certeiro'] },
  { nome: 'Saibaman', bp: 1200, capanga: true, quantidade: 4 },
  {
    nome: 'Chefe do Arco', pb: 30, raca: 'arcosiano',
    formas: [{ id: 'final', estagio: 'Controlada' }, { nome: 'Forma Secreta', dano: 4, defesa: 5, corpo: 5, bp: 100, ativar: 5, manter: 3 }],
    kaioken: 0,
    tecnicas: [
      { nome: 'Golpe Certeiro', categoria: 'comum', formato: 'golpe', propriedades: ['preciso'] },
      { nome: 'Golpe Penetrante', categoria: 'comum', formato: 'golpe', propriedades: ['perfurante'] },
      { nome: 'Onda Esmagadora', categoria: 'poderosa', formato: 'feixe', propriedades: [] },
      { nome: 'Explosão Devastadora', categoria: 'poderosa', formato: 'explosao', propriedades: [] },
    ],
  },
];

/* ================= Eventos ================= */
function bind() {
  const box = $('#enemies');
  box.addEventListener('click', e => {
    const btn = e.target.closest('[data-a]');
    if (!btn) return;
    const card = btn.closest('[data-card]');
    const en = enemies.find(x => x.uid === card.dataset.card);
    if (en) enemyAction(en, btn.dataset.a, btn);
  });
  box.addEventListener('input', e => {
    const t = e.target;
    const card = t.closest('[data-card]');
    if (!card) return;
    const en = enemies.find(x => x.uid === card.dataset.card);
    if (!en) return;
    if (t.dataset.dr) {
      const d = draft[en.uid] || (draft[en.uid] = {});
      if (t.dataset.dr === 'preset') {
        const a = atacantes[n(t.value)];
        if (a) Object.assign(d, { dano: a.dano, perf: a.perf, disco: a.disco, pbc: a.pbc || '', atkNome: a.nome });
        return renderCard(en);
      }
      d[t.dataset.dr] = t.type === 'checkbox' ? t.checked : t.value;
      if (t.dataset.dr === 'dano') d.atkNome = '';
      if (t.dataset.dr === 'defAlvo') return renderCardKeepFocus(en, t);
      const prev = card.querySelector('[data-prev]');
      if (prev) prev.innerHTML = previewText(en, calcDamage(en));
      return;
    }
    if (t.dataset.c) {
      pushUndo(en);
      const st = en.estado;
      if (t.dataset.c === 'forma') changeForm(en, t.value, st.kk);
      if (t.dataset.c === 'kk') changeForm(en, st.forma, n(t.value));
      if (t.dataset.c === 'estagio') { const f = formOf(en, st.forma); if (f) f.estagio = n(t.value); }
      saveAll();
      renderCard(en);
    }
  });

  $('#cfgJog').value = cfg.jogadores;
  $('#cfgJog').addEventListener('input', e => {
    cfg.jogadores = Math.max(1, n(e.target.value, 1));
    Store.set('mestreCfg', cfg);
    enemies.forEach(en => { en.estado.folego = Math.min(en.estado.folego, folegoMax(en)); });
    renderAllCards();
  });

  $('#btnRound').onclick = () => {
    enemies.forEach(en => { if (en.estado.pv > 0) { pushUndo(en); newTurn(en); } });
    saveAll(); renderAllCards(); toast('Nova rodada: turnos renovados');
  };
  $('#btnRestore').onclick = () => {
    if (!confirm('Restaurar PV, Ki e Fôlego de todos?')) return;
    enemies.forEach(en => { pushUndo(en); restore(en); });
    saveAll(); renderAllCards();
  };
  $('#btnExport').onclick = () => downloadJSON('inimigos.json', enemies.map(({ estado, ...rest }) => ({ ...rest, estado: { ...estado, undo: [] } })));
  $('#btnClear').onclick = () => {
    if (!confirm('Remover todos os inimigos?')) return;
    enemies = []; saveAll(); renderAllCards();
  };
  $('#btnTemplate').onclick = () => downloadJSON('modelo-inimigos.json', TEMPLATE);
  $('#fileImport').onchange = async e => {
    for (const file of e.target.files) {
      try { importData(JSON.parse(await readFileText(file))); }
      catch (err) { alert('JSON inválido em ' + file.name + ': ' + err.message); }
    }
    e.target.value = '';
  };
  $('#btnPaste').onclick = () => {
    const txt = $('#pasteJson').value.trim();
    if (!txt) return toast('Cole um JSON primeiro');
    try { importData(JSON.parse(txt)); $('#pasteJson').value = ''; }
    catch (err) { alert('JSON inválido: ' + err.message); }
  };
  $('#btnFromSheets').onclick = () => {
    const list = Store.chars();
    if (!list.length) return toast('Nenhuma ficha salva neste navegador');
    const nomes = list.map((c, i) => `${i + 1}. ${c.nome}`).join('\n');
    const resp = prompt(`Quais fichas? Digite os números separados por vírgula.\n${nomes}\n\nDigite "a" antes do número para adicionar como ATAQUES de jogador (ex.: a1, a2).`, '1');
    if (!resp) return;
    let atk = 0;
    resp.split(',').map(s => s.trim()).forEach(s => {
      const asAtk = s.startsWith('a');
      const c = list[n(s.replace(/^a/, '')) - 1];
      if (!c) return;
      if (asAtk) atk += addAttackersFromSheet(c);
      else importData(c);
    });
    if (atk) { Store.set('mestreAtacantes', atacantes); renderAtk(); renderAllCards(); toast(`${atk} ataques adicionados`); }
  };

  const qPrev = () => {
    const usePB = n($('#qPB').value) > 0;
    const pb = usePB ? n($('#qPB').value) : R.pbFromBP(n($('#qBP').value, 1000));
    const npc = R.npcFromPB(pb);
    const b = R.compute({ ...npc, bpFixo: usePB ? 0 : n($('#qBP').value, 1000), pbFixo: usePB ? pb : 0 });
    $('#qPrev').textContent = `PB ${fmt1(b.pb)} · PV ${fmt(b.pvMax)} · FOR/RES/KI ${npc.for} · Dano ${b.dano} (piso ${b.piso}) · Defesa ${b.defesa} · BP ${fmt(b.bp)} · ${b.marcas} marcas`;
  };
  ['#qPB', '#qBP'].forEach(s => $(s).addEventListener('input', qPrev));
  qPrev();
  $('#btnQuick').onclick = () => {
    const raw = { nome: $('#qNome').value || 'NPC', capanga: $('#qCap').checked, quantidade: Math.max(1, n($('#qQtd').value, 1)) };
    if (n($('#qPB').value) > 0) raw.pb = n($('#qPB').value); else raw.bp = n($('#qBP').value, 1000);
    importData(raw);
  };

  $('#btnAtk').onclick = () => {
    const dano = n($('#atkDano').value);
    if (!dano) return toast('Informe o Dano');
    atacantes.push({ nome: $('#atkNome').value || 'Ataque', dano, perf: $('#atkPerf').checked, disco: $('#atkDisco').checked, pbc: n($('#atkPBC').value) });
    Store.set('mestreAtacantes', atacantes);
    $('#atkNome').value = ''; $('#atkDano').value = '';
    renderAtk(); renderAllCards();
  };
  $('#atkList').addEventListener('click', e => {
    if (e.target.dataset.atkdel !== undefined) atacantes.splice(n(e.target.dataset.atkdel), 1);
    else if (e.target.id === 'atkClear') { if (!confirm('Limpar a lista de ataques?')) return; atacantes = []; }
    else return;
    Store.set('mestreAtacantes', atacantes);
    renderAtk(); renderAllCards();
  });
}

function renderCardKeepFocus(en, input) {
  const key = input.dataset.dr;
  const pos = input.selectionStart;
  renderCard(en);
  const again = document.querySelector(`[data-card="${en.uid}"] [data-dr="${key}"]`);
  if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) { /* number inputs */ } }
}

bind();
renderAtk();
renderAllCards();
