/* Calculadora geral. */
'use strict';

const $ = s => document.querySelector(s);
const v = id => n($('#' + id).value);
const vs = id => $('#' + id).value;
const chk = id => $('#' + id).checked;

function stat(k, val, sub = '', cls = '') {
  return `<div class="stat ${cls}"><div class="k">${k}</div><div class="v">${val}</div>${sub ? `<div class="tiny muted">${sub}</div>` : ''}</div>`;
}

function fillSelects() {
  $('#t_cat').innerHTML = Object.entries(R.TEC_CAT).map(([k, c]) => `<option value="${k}" ${k === 'comum' ? 'selected' : ''}>${c.nome}</option>`).join('');
  $('#t_fmt').innerHTML = Object.entries(R.TEC_FORMATO).map(([k, f]) => `<option value="${k}">${f.nome} (${f.fam === 'ki' ? 'Ki' : 'física'})</option>`).join('');
  const props = '<option value="">—</option>' + Object.entries(R.TEC_PROP).map(([k, p]) => `<option value="${k}">${p.nome}</option>`).join('');
  $('#t_p1').innerHTML = props;
  $('#t_p2').innerHTML = props;
}

function calcAttr() {
  const b = R.compute({ pv: v('a_pv'), for: v('a_for'), res: v('a_res'), ki: v('a_ki') });
  $('#o_attr').innerHTML = `<div class="grid g4">
    ${stat('BP', `<span style="color:var(--scouter)">${fmt(b.bp)}</span>`, '', 'gold')}
    ${stat('PB', fmt1(b.pb))}
    ${stat('Dano / Piso', `${b.dano} <small>/ ${b.piso}</small>`)}
    ${stat('Defesa', b.defesa)}
    ${stat('PV máx', fmt(b.pvMax), `Couraça +${b.couraca}`)}
    ${stat('Marcas de Ki', b.marcas)}
    ${stat('Reunir Ki', '+' + b.reunir)}
    ${stat('Testes', `+${R.attrBonus(b.for)}`, 'bônus de FOR')}
  </div>`;
  const pb = v('c_pb'), bp = v('c_bp');
  $('#o_conv').innerHTML = `PB ${fmt1(pb)} → BP <b>${fmt(R.bpFromPB(pb))}</b> · BP ${fmt(bp)} → PB <b>${fmt(R.pbFromBP(bp), 2)}</b>
    <span class="muted">(BP = PB³; o dobro do PB = 8× o BP)</span>`;
}

function calcDano() {
  const dano = v('d_dano'), def = v('d_def');
  const perf = chk('d_perf'), disco = chk('d_disco');
  let acertos = v('d_ac');
  let extra = '';
  if (vs('d_ra') !== '') {
    const ra = v('d_ra');
    const semReacao = vs('d_rd') === '';
    const rd = semReacao ? 1 : v('d_rd');
    if (vs('d_esq') === '1' && !semReacao) {
      if (rd >= ra) { acertos = 0; extra = `Esquiva ${rd} ≥ ataque ${ra}: <b>evitou tudo</b>. `; }
      else { const m = ra - 1; acertos = R.hitsFromMargin(m); extra = `Esquiva falhou: conta como sem reação, margem ${m} → <b>${acertos}</b> acerto(s). `; }
    } else {
      const m = ra - rd;
      acertos = R.hitsFromMargin(m);
      extra = m <= 0 ? `Ataque ${ra} contra ${rd}: <b>não acertou</b> (empate defende). ` : `Margem ${m} → <b>${acertos}</b> acerto(s). `;
    }
  }
  const ph = R.perHit(dano, def, perf);
  const pa = v('d_pa'), pd = v('d_pd');
  const abismo = pa > 0 && pd >= 3 * pa && !(perf || disco);
  const per = abismo ? 0 : ph.dmg;
  $('#o_dano').innerHTML = `
    <div class="note">${extra}${abismo ? '<span class="bad">Abismo de poder (alvo com 3× o PB de combate ou mais): só Perfurante ou disco fere.</span><br>' : ''}
      Dano ${dano} contra Defesa ${ph.def}${perf ? ' (metade, Perfurante)' : ''}: <b>${per}</b> por acerto <span class="muted">(${ph.regra}; piso ${ph.piso})</span>
      × ${acertos} = <b style="font-size:20px">${fmt(per * acertos)}</b></div>
    <p class="tiny muted" style="margin:0">Acertos: 1 a cada 3 pontos de margem (1–3: 1 · 4–6: 2 · 7–9: 3 · 10–12: 4). Sem reação, a defesa conta como 1.</p>`;
}

function calcVant() {
  const a = v('v_a'), b = v('v_b');
  const r = Math.max(a, b) / Math.max(0.0001, Math.min(a, b));
  const lvl = R.vantagem(r);
  const forte = a >= b ? 'Você' : 'O outro';
  $('#o_vant').innerHTML = `<div class="grid g3">
    ${stat('Razão de PB comb.', fmt(r, 2) + '×', `≈ ${fmt(r ** 3, 0)}× o BP`)}
    ${stat('Nível de vantagem', lvl, lvl ? `${forte} tem a vantagem` : 'menos de 2×')}
    ${stat('Na CD', '+' + 5 * lvl, 'testes de resistência')}
  </div>
  <div class="small" style="margin-top:8px">
    ${lvl >= 1 ? `<span class="warn">O mais fraco não pode esquivar do mais forte, só bloquear (ou Deflexão, Barreira, feixes). Técnicas mentais: imune sem rolar.</span><br>` : 'Esquiva liberada para os dois.<br>'}
    ${r >= 3 ? '<span class="bad">Abismo de poder: o mais fraco só fere com técnicas Perfurantes ou de disco.</span>' : ''}
  </div>`;
  const bx = R.disputaBonus(v('v_x'), v('v_y'));
  $('#o_disp').innerHTML = `Bônus de disputa: <b>${bx >= 0 ? '+' : ''}${bx}</b> no seu resultado ${bx < 0 ? `(o outro soma +${-bx})` : ''} <span class="muted">(+2 a cada vez que um atributo dobra o outro)</span>`;
}

function calcTec() {
  const t = { categoria: vs('t_cat'), formato: vs('t_fmt'), p1: vs('t_p1'), p2: vs('t_p2') };
  const pb = v('t_pb');
  const s = R.tecStats(t, { dano: v('t_dano'), pb }, 1);
  $('#o_tec').innerHTML = `<div class="grid g4">
    ${stat('TP', fmt(s.tp))}${stat('Ki (PB 10)', s.kiPB10)}${stat(`Ki no PB ${fmt1(pb)}`, s.ki, '', 'gold')}
    ${stat('Dano / Piso', `${fmt(s.dano)} <small>/ ${s.piso}</small>`, s.carregado ? `carregado ${fmt(s.carregado)}` : '×' + fmt(s.cat.mult, 2))}
  </div>
  <p class="small" style="margin:8px 0 0">${s.familia} · alcance ${s.fo.alcance} · ${s.fo.txt}${s.props.map(p => ' · ' + R.TEC_PROP[p].nome + ': ' + R.TEC_PROP[p].txt).join('')}</p>
  ${s.erros.length ? `<p class="small bad" style="margin:4px 0 0">${s.erros.join(' · ')}</p>` : ''}
  <p class="tiny muted" style="margin:4px 0 0">Aprender: com mestre TP ÷ 10 horas · criando a própria TP ÷ 5 horas · por observação preço × 1,5 (teste de aprendizado CD 13/18/23, +5 por propriedade).</p>`;
  $('#o_ki').innerHTML = `Custo ${v('k_c')} em PB ${fmt1(v('k_pb'))} = <b>${R.scaleKi(v('k_c'), v('k_pb'))} marcas</b> <span class="muted">(custo × PB ÷ 10, para cima)</span>`;
}

function calcFormas() {
  const raca = vs('f_raca');
  const base = { dano: v('f_dano'), defesa: v('f_def'), pvMax: v('f_pv'), pb: v('f_pb'), bp: R.bpFromPB(v('f_pb')), ki: v('f_ki'), marcas: floorS(v('f_pb') * 1.2) };
  const rows = [{ nome: 'Base', d: 1, df: 1, c: 1, pbc: 1, bp: 1 }];
  R.KAIOKEN.forEach(k => rows.push({ nome: k.nome, d: k.mult, df: k.mult, c: k.mult, pbc: k.pbc, bp: k.bp, kk: k }));
  R.FORMS[raca].forEach(f => {
    rows.push({ nome: f.nome, form: f, stage: 0, d: f.dano, df: f.def, c: f.corpo, pbc: f.pbc, bp: f.bp });
    if (f.kkOk) {
      const k = R.KAIOKEN[0];
      rows.push({ nome: f.nome + ' + KK ×2', form: f, stage: 3, kk: k, d: f.dano * k.mult, df: f.def * k.mult, c: f.corpo * k.mult, pbc: f.pbc * k.pbc, bp: f.bp * k.bp });
    }
  });
  $('#o_formas').innerHTML = `<table>
    <tr><th>Linha</th><th class="num">Dano / Piso</th><th class="num">Defesa</th><th class="num">PV máx</th><th class="num">KK/turno</th><th class="num">PB comb.</th>
      <th class="num">KI comb.</th><th class="num">BP</th><th>Ativar (D/C/Do/M)</th><th>Manter (D/C/Do/M)</th></tr>
    ${rows.map(r => {
      const s = R.lineStats({}, base, r);
      const f = r.form;
      const at = f && f.ki && !r.kk ? [0, 1, 2, 3].map(i => R.formCosts(f, i, base.marcas).at).join(' / ') : '';
      const ma = f && f.ki && !r.kk ? [0, 1, 2, 3].map(i => R.formCosts(f, i, base.marcas).ma).join(' / ') : '';
      return `<tr class="${r.kk && f ? 'dim' : ''}"><td><b>${r.nome}</b></td><td class="num">${fmt(s.dano)} / ${fmt(s.piso)}</td><td class="num">${fmt(s.defesa)}</td>
        <td class="num">${fmt(s.pv)}</td><td class="num">${s.kkPv ? '−' + fmt(s.kkPv) : '—'}</td><td class="num">${fmt1(s.pbc)}</td>
        <td class="num">${fmt(s.kiCombate)}</td><td class="num" style="font-weight:600">${fmt(s.bp)}</td><td>${at}</td><td>${ma}</td></tr>`;
    }).join('')}
  </table>
  <p class="small muted">Custos em marcas para ${base.marcas} marcas (PB × 1,2). Linhas "+ KK ×2" só valem com a forma Masterizada.</p>`;
}

function calcEnc() {
  const nP = v('e_n'), bp = v('e_bp'), st = n(vs('e_st'));
  const ef = bp * st;
  $('#o_enc').innerHTML = `
    <p class="small" style="margin-top:0">BP que conta para o encontro: ${fmt(bp)} × ${fmt(st, 2)} = <b>${fmt(ef)}</b></p>
    <table>
      <tr><th>Dificuldade</th><th class="num">× BP</th><th class="num">BP do chefe</th><th class="num">PB</th><th class="num">PV / Dano / Defesa (NPC pronto)</th></tr>
      ${R.BOSS.map(([nome, arr]) => {
        const m = arr[nP - 1];
        const bossBP = ef * m;
        const pb = R.pbFromBP(bossBP);
        const npc = R.npcFromPB(pb);
        const b = R.compute({ ...npc, bpFixo: bossBP });
        return `<tr><td>${nome}</td><td class="num">${fmt(m, 1)}×</td><td class="num" style="font-weight:600">${fmt(bossBP)}</td>
          <td class="num">${fmt1(pb)}</td><td class="num">${fmt(b.pvMax)} / ${fmt(b.dano)} / ${fmt(b.defesa)}</td></tr>`;
      }).join('')}
    </table>
    <p class="small muted">Kit padrão de chefe: Golpe Certeiro, uma Comum Perfurante, uma Poderosa e uma técnica de área (Explosão).
      Chefe de arco (opcional): +100% dos PV por personagem além do primeiro (só até 2× o BP do mais forte; acima disso, +25%).
      Capangas: use pelo menos 4; cada um dá +10 de Fôlego ao personagem.</p>`;
}

function calcTP() {
  const bonus = n(vs('g_bonus'));
  const treino = (v('g_sem') * 200 + v('g_h') * 10) * (1 + bonus);
  const mast = v('g_ms') * 100 * (1 + bonus);
  const comb = v('g_c1') * 10 + v('g_c2') * 30 + v('g_c3') * 60;
  const zk = vs('g_zr') !== '' ? R.zenkai(v('g_zr'), chk('g_zn')) : 0;
  const total = Math.round(treino + mast + comb + zk);
  $('#o_tp').innerHTML = `<div class="grid g4">
    ${stat('Treino', fmt(treino), '200 por semana · 10 por hora')}
    ${stat('Masterização', fmt(mast), '100 por semana + avanço')}
    ${stat('Combates', fmt(comb), 'baixo 10 · relevante 30 · decisivo 60')}
    ${stat('Zenkai', fmt(zk), 'igual 60 · 4× 120 · 16× 180')}
  </div>
  <div class="note ok" style="margin-top:10px">Total: <b style="font-size:20px">${fmt(total)} TP</b>
    ${zk ? '<br><span class="small">Os TP do Zenkai só compram atributos.</span>' : ''}</div>
  <p class="tiny muted">Máximo de 20 horas produtivas por semana; combates não gastam horas. Sede de Conquista (Arcosiano): 2,5 × a recompensa do combate.</p>`;
}

function calcTest() {
  const bonus = vs('x_attr') !== '' ? R.attrBonus(v('x_attr')) : v('x_b');
  const add = 5 * v('x_v');
  $('#o_test').innerHTML = `<table>
    <tr><th>Dificuldade</th><th class="num">CD</th><th class="num">Precisa tirar</th><th class="num">Chance</th></tr>
    ${R.CD.map(([nome, cd]) => {
      const alvo = cd + add;
      const need = Math.max(2, Math.min(20, alvo - bonus));
      const chance = need > 20 ? 0.05 : (21 - need) / 20;
      return `<tr><td>${nome}</td><td class="num">${alvo}</td><td class="num">${alvo - bonus <= 1 ? '2+ (1 sempre falha)' : alvo - bonus > 20 ? '20 natural' : need + '+'}</td>
        <td class="num">${pct(Math.max(0.05, Math.min(0.95, chance)))}</td></tr>`;
    }).join('')}
  </table>
  <p class="small muted">Bônus usado: +${bonus}${vs('x_attr') !== '' ? ` (atributo ${v('x_attr')})` : ''}. 20 natural sempre passa; 1 natural sempre falha. Perícia: +2 por nível; resistência: d20 + 2 × Vontade + 4.</p>`;
}

function all() {
  [calcAttr, calcDano, calcVant, calcTec, calcFormas, calcEnc, calcTP, calcTest].forEach(f => {
    try { f(); } catch (e) { console.error(e); }
  });
}

fillSelects();
$('#t_p1').value = 'preciso';
document.getElementById('app').addEventListener('input', all);
all();
