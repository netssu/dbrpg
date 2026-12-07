/* Regras do Livro de Regras v5.0 — todas as contas do jogo ficam aqui. */
'use strict';

const R = {};

/* ================= DADOS ================= */
R.DICE = [4, 6, 8, 10, 12, 20];
R.CD = [['Fácil', 8], ['Normal', 13], ['Difícil', 18], ['Muito difícil', 23], ['Extrema', 28], ['Extraordinária', 33]];

R.RACAS = {
  saiyajin: 'Saiyajin',
  majin: 'Majin',
  arcosiano: 'Arcosiano',
};

R.IDADES = [
  ['0-4', '0 a 4 anos'], ['5-9', '5 a 9 anos'], ['10-14', '10 a 14 anos'],
  ['15-19', '15 a 19 anos'], ['20-80', '20 a 80 anos'], ['81+', '81 anos ou mais'],
];
R.CLASSES = { baixa: 'Classe Baixa', media: 'Classe Média', elite: 'Elite' };

// [X, pontos livres] — PV = 6·X; FOR, RES e KI = X
R.SAIYAJIN_START = {
  baixa: { '0-4': [1, 10], '5-9': [3, 15], '10-14': [5, 20], '15-19': [7, 32], '20-80': [13, 52], '81+': [7, 32] },
  media: { '0-4': [2, 12], '5-9': [5, 20], '10-14': [7, 32], '15-19': [11, 46], '20-80': [15, 60], '81+': [11, 46] },
  elite: { '0-4': [3, 15], '5-9': [7, 25], '10-14': [10, 40], '15-19': [15, 60], '20-80': [16, 62], '81+': [15, 60] },
};
R.RACE_START = {
  majin: { pv: 90, for: 15, res: 15, ki: 15, livres: 60 },
  arcosiano: { pv: 90, for: 15, res: 15, ki: 15, livres: 53 },
};
R.VARIACAO = [[-0.2, '−20%'], [-0.1, '−10%'], [0, 'Normal'], [0.1, '+10%'], [0.2, '+20%']];
R.CLASS_COST = { baixa: 45, media: 50, elite: 60 };

R.ATTRS = [['pv', 'Vida (PV)'], ['for', 'Força (FOR)'], ['res', 'Resistência (RES)'], ['ki', 'Ki (KI)']];

/* ----- Estágios de forma ----- */
R.STAGES = ['Despertada', 'Controlada', 'Dominada', 'Masterizada'];
R.STAGES_MAJIN = ['Instável', 'Estabilizada', 'Integrada', 'Perfeita'];
R.STAGE_FACTOR = [0.35, 0.45, 0.65, 0.95]; // fator sobre o BP da forma para montar encontros

const KI_SSJ1 = { at: [15, 10, 5, 0], ma: [10, 5, '1', 0], fol: [4, 2, 2, 0] };
const KI_G2 = { at: [15, 10, 10, 5], ma: [10, 10, 5, '1'], fol: [4, 2, 2, 0] };
const KI_SSJ2 = { at: [15, 10, 10, 5], ma: [10, 10, 5, 0], fol: [4, 2, 2, 0] };
const KI_SSJ3 = { at: [20, 15, 10, 10], ma: [15, 15, 10, 5], fol: [6, 4, 4, 2] };

/* Formas: dano, def (Defesa), corpo (PV ×), pbc (fator de PB de combate), bp (× no scouter) */
R.FORMS = {
  saiyajin: [
    { id: 'oozaru', nome: 'Oozaru', dano: 2, def: 2, corpo: 3, pbc: 2.2, bp: 10, ki: null, semanas: [6, 6, 8], kkOk: false,
      exige: 'Cauda + lua cheia', nota: 'Não custa Ki enquanto durar o estímulo. Tamanho Gigante: quem ataca tem +2. Não combina com SSJ.' },
    { id: 'falso', nome: 'Falso SSJ', dano: 3, def: 3, corpo: 2, pbc: 2.5, bp: 16.1, semEstagio: true, kkOk: false,
      ki: { at: [10, 10, 10, 10], ma: [10, 10, 10, 10], fol: [2, 2, 2, 2] },
      exige: 'Falha ao tentar o SSJ1', nota: 'Não custa TP nem tem masterização. Não combina com Kaioken.' },
    { id: 'ssj1', nome: 'SSJ1', dano: 4, def: 4, corpo: 4, pbc: 3.9, bp: 60, ki: KI_SSJ1, semanas: [8, 8, 10.7], kkOk: true,
      tp: [600, 200], pbTreino: 22.5, pbDesp: 20, exige: 'Treino: PB 22,5 + Controle Avançado · Despertar: PB 20' },
    { id: 'ssj_g2', nome: 'SSJ Grau 2', dano: 5, def: 4, corpo: 4, pbc: 4.1, bp: 70, ki: KI_G2, semanas: [10, 10, 11.3], kkOk: true,
      tp: [300, 100], exige: 'SSJ1 Controlada (treino) · SSJ1 liberado (despertar)' },
    { id: 'ssj_g3', nome: 'SSJ Grau 3', dano: 6, def: 5, corpo: 5, pbc: 4, bp: 65, ki: KI_SSJ2, semanas: [4, 4, 4], kkOk: false,
      tp: [300, null], exige: 'SSJ Grau 2 Controlada',
      nota: 'Lenta: −1 nos seus ataques e esquivas, quem ataca você tem +1, Fôlego máximo −2.' },
    { id: 'ssj2', nome: 'SSJ2', dano: 5, def: 5, corpo: 5, pbc: 4.8, bp: 110, ki: KI_SSJ2, semanas: [12, 12, 14.7], kkOk: true,
      tp: [1500, 500], exige: 'SSJ1 Masterizada (treino) · SSJ1 Dominada (despertar)' },
    { id: 'ssj3', nome: 'SSJ3', dano: 8, def: 8, corpo: 8, pbc: 7.7, bp: 450, ki: KI_SSJ3, semanas: [16, 16, 21.3], kkOk: true,
      tp: [2100, 700], exige: 'SSJ2 Masterizada (treino) · SSJ2 Dominada (despertar)' },
  ],
  arcosiano: [
    { id: 'f2', nome: '2ª forma', dano: 1.1, def: 1.1, corpo: 1, pbc: 1.1, bp: 1.2, semanas: [2, 2, 2], kkOk: false,
      ki: { at: [5, 5, 0, 0], ma: [5, 0, 0, 0], fol: [2, 2, 0, 0] }, tp: [0, null], exige: 'Já vem na criação, Controlada' },
    { id: 'f3', nome: '3ª forma', dano: 1.2, def: 1.2, corpo: 1, pbc: 1.1, bp: 1.4, semanas: [3, 3, 3], kkOk: false,
      ki: { at: [5, 5, 5, 0], ma: [5, 5, 0, 0], fol: [2, 2, 2, 0] }, tp: [0, null], pbTreino: 18.5, exige: 'Libera sozinha no PB 18,5 (já nasce Controlada)' },
    { id: 'final', nome: 'Forma Final', dano: 3.5, def: 5, corpo: 4, pbc: 3.8, bp: 55, ki: KI_SSJ1, semanas: [8, 8, 10.7], kkOk: true,
      tp: [600, 200], pbTreino: 22.5, pbDesp: 20, exige: 'Treino: PB 22,5 + 3ª forma · Despertar: PB 20 + 3ª forma' },
    { id: 'fullpower', nome: 'Full Power (100%)', dano: 5.5, def: 4, corpo: 4, pbc: 3.9, bp: 60, ki: KI_G2, semanas: [10, 10, 11.3], kkOk: true,
      tp: [300, 100], exige: 'Forma Final Controlada',
      nota: 'Fôlego curto: a partir do 4º turno seguido, Fôlego máximo −2 por turno (até −6).' },
    { id: 'f5', nome: '5ª forma', dano: 4, def: 6, corpo: 6, pbc: 4.8, bp: 110, ki: KI_SSJ2, semanas: [12, 12, 14.7], kkOk: true,
      tp: [1500, 500], exige: 'Forma Final Masterizada (treino) · Dominada (evento)' },
    { id: 'metal', nome: 'Metal', dano: 7, def: 8, corpo: 8, pbc: 7.8, bp: 475, ki: KI_SSJ3, semanas: [16, 16, 21.3], kkOk: true,
      tp: [2100, 700], exige: '5ª forma Masterizada (treino) · 5ª Dominada + reconstrução (evento)',
      nota: 'Autorreparo de 5% dos PV no início de cada turno; imune a testes de Vontade de técnicas mentais.' },
  ],
  majin: [
    { id: 'slot1', slot: 1, nome: '1 slot', dano: 3.5, def: 6, corpo: 4, pbc: 4.2, bp: 75, ki: KI_SSJ1, semanas: [8, 8, 10.7], kkOk: true,
      tpSlot: [600, 1200], equivale: 'SSJ1', exige: 'PB 22,5 (ou despertar no PB 20 por 200 TP)' },
    { id: 'slot2', slot: 2, nome: '2 slots', dano: 4, def: 5, corpo: 5, pbc: 4.4, bp: 85, ki: KI_G2, semanas: [10, 10, 11.3], kkOk: true,
      tpSlot: [350, 700], equivale: 'SSJ Grau 2', exige: '1º slot Estabilizada' },
    { id: 'slot3', slot: 3, nome: '3 slots', dano: 4, def: 6, corpo: 6, pbc: 4.9, bp: 120, ki: KI_SSJ2, semanas: [12, 12, 14.7], kkOk: true,
      tpSlot: [500, 1000], equivale: 'SSJ2', exige: '2º slot Perfeita' },
    { id: 'slot4', slot: 4, nome: '4 slots', dano: 8, def: 8, corpo: 8, pbc: 7.8, bp: 475, ki: KI_SSJ3, semanas: [16, 16, 21.3], kkOk: true,
      tpSlot: [650, 1300], equivale: 'SSJ3', exige: '3º slot Perfeita' },
  ],
};
R.ALL_FORMS = [].concat(R.FORMS.saiyajin, R.FORMS.arcosiano, R.FORMS.majin);
R.formById = id => R.ALL_FORMS.find(f => f.id === id);

/* ----- Absorção temporária Majin ----- */
R.ABS_TEMP = [
  { min: 0, label: 'Menos de 25%', dano: 1, def: 1, corpo: 1, bp: 1, dura: '24 h' },
  { min: 0.25, label: '25% a 100%', dano: 1.5, def: 1, corpo: 1, bp: 2, dura: '4 a 12 h' },
  { min: 1, label: '100% ou mais', dano: 2, def: 2, corpo: 2, bp: 7, dura: '5 min a 1 h' },
];
R.absTier = ratio => (ratio >= 1 ? R.ABS_TEMP[2] : ratio >= 0.25 ? R.ABS_TEMP[1] : R.ABS_TEMP[0]);

R.MAJIN_MAGIAS = [
  { nome: 'Transmutação de Objetos', tp: 50, ki: 3, fol: 2, txt: 'Um objeto pequeno vira outro, por 30 minutos.' },
  { nome: 'Prisão de Massa', tp: 150, ki: 3, fol: 0, txt: 'Ação, alcance 12, d10 próprio sem dano. Acertou: o alvo não se move, não esquiva nem bloqueia até o próximo turno do Majin.' },
  { nome: 'Fragmentação Corporal', tp: 150, ki: 3, fol: 2, txt: 'Cria um fragmento com 10% dos PV que luta por 2 turnos com as ações do Majin.' },
  { nome: 'Absorção Predatória', tp: 200, ki: 3, fol: 6, txt: 'Absorve um alvo consciente, imobilizado e com até 25% dos PV.' },
  { nome: 'Feixe de Doce', tp: 300, ki: 4, fol: 0, txt: 'Ação, alcance 24, d10 próprio contra alvo com até metade dos PV. Vontade CD 13 (+5 por nível de vantagem) ou vira doce.' },
  { nome: 'Cura Mágica', tp: 300, ki: 5, fol: 4, txt: 'Cura 20% dos PV de um aliado adjacente. Com 7 Ki (PB 10), reanima.' },
  { nome: 'Manipulação Corporal Avançada', tp: 300, ki: 3, fol: 2, txt: '2 turnos: Corpo Alongado (alcance 3), Flexível (+1 numa esquiva por turno) ou Comprimido.' },
];

/* ----- Kaioken ----- */
R.KAIOKEN = [
  { id: 'x2', nome: 'Kaioken ×2', n: 2, mult: 1.5, bp: 2, pbc: 1.3, pv: 0.07, tp: 300 },
  { id: 'x4', nome: 'Kaioken ×4', n: 4, mult: 2, bp: 4, pbc: 1.6, pv: 0.06, tp: 200 },
  { id: 'x10', nome: 'Kaioken ×10', n: 10, mult: 2.5, bp: 10, pbc: 2.2, pv: 0.04, tp: 400, pb: 20 },
  { id: 'x20', nome: 'Kaioken ×20', n: 20, mult: 3.5, bp: 20, pbc: 2.7, pv: 0.07, tp: 500, pb: 25 },
];

/* ----- Técnicas ----- */
R.TEC_CAT = {
  basica: { nome: 'Básica', tp: 50, ki: 0, mult: 1 },
  comum: { nome: 'Comum', tp: 150, ki: 3, mult: 1.25 },
  poderosa: { nome: 'Poderosa', tp: 300, ki: 6, mult: 1.5 },
  suprema: { nome: 'Suprema', tp: 600, ki: 10, mult: 2 },
};
R.TEC_FORMATO = {
  golpe: { nome: 'Golpe', fam: 'fisica', ki: 0, alcance: '1', txt: 'Um alvo' },
  varredura: { nome: 'Varredura', fam: 'fisica', ki: 1, alcance: '1', txt: 'Dois alvos no alcance; um dado para cada' },
  investida: { nome: 'Investida', fam: 'fisica', ki: 1, alcance: '1', txt: 'Move até 6 quadrados em linha reta antes do golpe' },
  rajada: { nome: 'Rajada', fam: 'ki', ki: 0, alcance: '12', txt: 'Um alvo' },
  feixe: { nome: 'Feixe', fam: 'ki', ki: 0, alcance: '24', txt: 'Um alvo; pode entrar em disputa de feixes' },
  esfera: { nome: 'Esfera', fam: 'ki', ki: 0, alcance: '16', txt: '+1 Ki (opcional): atinge um 2º alvo adjacente com metade do Dano' },
  disco: { nome: 'Disco', fam: 'ki', ki: 0, alcance: '12', txt: 'Cortante; fere no abismo de poder' },
  onda: { nome: 'Onda', fam: 'ki', ki: 1, alcance: '8', txt: 'Dois alvos; um dado para cada' },
  explosao: { nome: 'Explosão', fam: 'ki', ki: 2, alcance: '8', txt: 'Só Poderosa/Suprema; raio de 2, aliados também, metade do Dano' },
};
R.TEC_PROP = {
  preciso: { nome: 'Preciso', tp: 100, ki: 2, txt: '+1 no ataque' },
  perfurante: { nome: 'Perfurante', tp: 100, ki: 2, txt: 'Usa metade da Defesa do alvo' },
  repulsivo: { nome: 'Repulsivo', tp: 50, ki: 1, txt: '+2 quadrados de empurrão' },
  carregamento: { nome: 'Carregamento', tp: 100, ki: 1, txt: '+50% de Dano após preparar no turno anterior' },
};
R.CATALOGO = [
  { nome: 'Feixe de Ki', categoria: 'comum', formato: 'feixe', props: [] },
  { nome: 'Kamehameha', categoria: 'poderosa', formato: 'feixe', props: [] },
  { nome: 'Galick Gun', categoria: 'poderosa', formato: 'feixe', props: ['repulsivo'] },
  { nome: 'Kienzan', categoria: 'poderosa', formato: 'disco', props: ['perfurante'] },
  { nome: 'Makankosappo', categoria: 'suprema', formato: 'feixe', props: ['perfurante', 'carregamento'] },
  { nome: 'Golpe Pesado', categoria: 'comum', formato: 'golpe', props: [] },
  { nome: 'Golpe Certeiro', categoria: 'comum', formato: 'golpe', props: ['preciso'] },
  { nome: 'Golpe Penetrante', categoria: 'comum', formato: 'golpe', props: ['perfurante'] },
  { nome: 'Investida Meteoro', categoria: 'poderosa', formato: 'investida', props: ['repulsivo'] },
  { nome: 'Martelo Duplo', categoria: 'poderosa', formato: 'varredura', props: [] },
  { nome: 'Punho Perfurante', categoria: 'suprema', formato: 'golpe', props: ['perfurante'] },
  { nome: 'Raio da Morte', categoria: 'comum', formato: 'rajada', props: ['perfurante'], raca: 'arcosiano' },
  { nome: 'Disco Mortal', categoria: 'poderosa', formato: 'disco', props: ['perfurante'], raca: 'arcosiano' },
  { nome: 'Supernova', categoria: 'suprema', formato: 'esfera', props: ['carregamento'], raca: 'arcosiano' },
  { nome: 'Bola da Morte', categoria: 'suprema', formato: 'explosao', props: ['carregamento'], raca: 'arcosiano' },
];

R.HABILIDADES = [
  { id: 'controleBasico', nome: 'Controle Básico de Ki', tp: 30, req: '—', txt: 'Rajada de Ki e Reunir Ki (6 de Fôlego)' },
  { id: 'voo', nome: 'Voo', tp: 50, req: 'Controle Básico', txt: 'Voar sem gastar Ki' },
  { id: 'sensoriamento', nome: 'Sensoriamento de Ki', tp: 70, req: 'Controle Básico', txt: 'Sentir e medir o Ki dos outros' },
  { id: 'supressao', nome: 'Supressão de Ki', tp: 70, req: 'Controle Básico', txt: 'Esconder o próprio Ki (scouter mostra até 5%)' },
  { id: 'percepcao', nome: 'Percepção Refinada de Ki', tp: 100, req: 'Sensoriamento', txt: '+4 para achar Ki fraco, distante ou suprimido' },
  { id: 'vooAcelerado', nome: 'Voo Acelerado', tp: 100, req: 'Voo', txt: 'Dobra a velocidade de viagem (1 marca por hora)' },
  { id: 'controleAvancado', nome: 'Controle Avançado de Ki', tp: 150, req: 'Controle Básico', txt: 'Reunir Ki por 4 de Fôlego; abre o SSJ1 por treino' },
  { id: 'meditacao', nome: 'Meditação Energética', tp: 150, req: 'Controle Avançado', txt: 'Recupera 25% das marcas a cada 30 min meditando' },
  { id: 'deflexao', nome: 'Deflexão', tp: 180, req: 'Controle Avançado', txt: 'Bloqueio um passo acima contra técnicas Comum+, por 1 marca (ajustada)' },
  { id: 'contragolpe', nome: 'Contragolpe', tp: 150, req: 'Controle Básico', txt: 'Contra-ataque com d8 próprio; pode ser técnica física Golpe; não conta no Desgaste' },
  { id: 'transferencia', nome: 'Transferência de Ki', tp: 225, req: 'Controle Avançado', txt: 'Ação e 2 de Fôlego: passa marcas a um aliado adjacente' },
  { id: 'reflexao', nome: 'Reflexão de Ki', tp: 270, req: 'Deflexão', txt: 'Devolve técnicas de Ki (menos Feixe)' },
];

R.PERICIAS = [
  ['atletismo', 'Atletismo'], ['acrobacia', 'Acrobacia'], ['percepcao', 'Percepção'], ['furtividade', 'Furtividade'],
  ['sobrevivencia', 'Sobrevivência'], ['intelecto', 'Intelecto'], ['tecnologia', 'Tecnologia'],
  ['influencia', 'Influência'], ['vontade', 'Vontade'], ['medicina', 'Medicina'],
];

R.BOSS = [
  ['Fácil (o grupo vence ~85%)', [0.5, 1.6, 3.3, 6.5, 8.7]],
  ['Média (~65%)', [0.8, 2.4, 5.1, 8.7, 12]],
  ['Difícil (~45%)', [1.1, 3.3, 7.0, 11, 17]],
  ['Quase impossível (≤15%)', [2.0, 5.8, 11, 19, 22]],
];

/* ================= FÓRMULAS ================= */

R.attrBonus = v => {
  v = n(v);
  if (v < 10) return 4;
  if (v < 20) return 7;
  if (v < 40) return 10;
  if (v < 80) return 13;
  if (v < 160) return 16;
  if (v < 320) return 19;
  return 22 + 3 * floorS(Math.log2(v / 320));
};

R.couraca = (res, pb) => {
  const pts = Math.min(Math.max(0, res - 2 * pb), pb / 2);
  return ceilS(pts * 3);
};

R.pbFrom = (pv, fo, re, ki) => floorS(((pv / 6 + fo + re + ki) / 8) * 10) / 10;
R.bpFromPB = pb => Math.round(pb ** 3);
R.pbFromBP = bp => Math.cbrt(Math.max(0, bp));

/** Calcula todos os valores-base de uma ficha (atributos permanentes). */
R.compute = ch => {
  const pv = n(ch.pv), fo = n(ch.for), re = n(ch.res), ki = n(ch.ki);
  const soma = pv / 6 + fo + re + ki;
  const pbExact = soma / 8;
  const pb = n(ch.pbFixo) > 0 ? n(ch.pbFixo) : n(ch.bpFixo) > 0 ? floorS(R.pbFromBP(n(ch.bpFixo)) * 10) / 10 : floorS(pbExact * 10) / 10;
  const bp = n(ch.bpFixo) > 0 ? Math.round(n(ch.bpFixo)) : R.bpFromPB(pb);
  const couracaFresh = R.couraca(re, pb);
  const couraca = Math.max(couracaFresh, n(ch.couracaPico));
  const pvMax = n(ch.pvMaxFixo) > 0 ? n(ch.pvMaxFixo) : pv + couraca;
  const dano = n(ch.danoFixo) > 0 ? n(ch.danoFixo) : ceilS((fo + ki) / 2 + pb);
  const defesa = n(ch.defesaFixa) > 0 ? n(ch.defesaFixa) : ceilS(re / 2);
  const piso = ceilS(dano / 3);
  const marcas = n(ch.marcasFixas) > 0 ? n(ch.marcasFixas) : floorS(pb * 1.2);
  const reunir = Math.max(1, floorS(ki / 20));
  return { pv, for: fo, res: re, ki, soma, pbExact, pb, bp, couraca, couracaFresh, pvMax, dano, defesa, piso, marcas, reunir };
};

R.classCost = ch => (ch.raca === 'saiyajin' ? (R.CLASS_COST[ch.classe] || 50) : 50);

/** Custo em TP de `qtd` melhorias a partir da soma atual (o custo muda no PB 40). */
R.improveCostFrom = (ch, soma, qtd) => {
  const c = R.classCost(ch);
  let tp = 0;
  for (let i = 0; i < qtd; i++) {
    const pbAt = floorS(((soma + i) / 8) * 10) / 10;
    tp += pbAt >= 40 ? 50 : c;
  }
  return tp;
};

/** Melhorias necessárias para o próximo PB inteiro. */
R.nextPB = ch => {
  const b = R.compute(ch);
  const alvo = floorS(b.pbExact) + 1;
  const falta = Math.max(1, ceilS(alvo * 8 - b.soma));
  const tp = R.improveCostFrom(ch, b.soma, falta);
  const feitas = 8 - falta;
  return { alvo, falta, tp, progresso: Math.max(0, Math.min(1, feitas / 8)), bpAlvo: R.bpFromPB(alvo) };
};

R.startAttrs = ch => {
  if (ch.raca === 'saiyajin') {
    const [x, pts] = (R.SAIYAJIN_START[ch.classe] || R.SAIYAJIN_START.media)[ch.idade] || [15, 60];
    const livres = ceilS(pts * (1 + n(ch.variacao)));
    return { pv: 6 * x, for: x, res: x, ki: x, livres, x };
  }
  const s = R.RACE_START[ch.raca] || R.RACE_START.majin;
  const livres = ceilS(s.livres * (1 + n(ch.variacao)));
  return { ...s, livres };
};

R.kiStates = marcas => [
  ['Pleno', `mais de ${fmt1(marcas * 0.75)}`],
  ['Firme', `${fmt1(marcas * 0.5)} a ${fmt1(marcas * 0.75)}`],
  ['Ofegante', `${fmt1(marcas * 0.25)} a ${fmt1(marcas * 0.5)}`],
  ['No limite', `1 a ${fmt1(marcas * 0.25)}`],
  ['Esgotado', '0'],
];
R.kiStateName = (atual, marcas) => {
  if (atual <= 0) return 'Esgotado';
  const r = atual / Math.max(1, marcas);
  if (r > 0.75) return 'Pleno';
  if (r >= 0.5) return 'Firme';
  if (r >= 0.25) return 'Ofegante';
  return 'No limite';
};

R.scaleKi = (custoPB10, pb) => ceilS((custoPB10 * pb) / 10);

/** Custo de uma forma em marcas: valor em % das marcas máximas, '1' = 1 marca. */
R.formKiCost = (pctOrMark, marcas) => {
  if (pctOrMark === '1') return 1;
  if (!pctOrMark) return 0;
  return ceilS((marcas * pctOrMark) / 100);
};
R.formCosts = (f, stage, marcas) => {
  if (!f.ki) return { at: 0, ma: 0, fol: 0, txtAt: '—', txtMa: '—' };
  const st = f.semEstagio ? 0 : stage;
  const a = f.ki.at[st], m = f.ki.ma[st];
  return {
    at: R.formKiCost(a, marcas), ma: R.formKiCost(m, marcas), fol: f.ki.fol[st],
    txtAt: a === '1' ? '1 marca' : a ? a + '%' : '0', txtMa: m === '1' ? '1 marca' : m ? m + '%' : '0',
  };
};

R.stageNames = f => (f && f.slot ? R.STAGES_MAJIN : R.STAGES);

/** Dano por acerto: Dano − Defesa, no mínimo o piso; passou por pouco: 8 × o que passou. */
R.perHit = (dano, defesa, perfurante = false) => {
  const def = perfurante ? floorS(defesa / 2) : defesa;
  if (dano <= def) return { dmg: 0, def, passou: 0, piso: ceilS(dano / 3), regra: 'Não passou a Defesa' };
  const passou = dano - def;
  const piso = ceilS(dano / 3);
  let dmg = passou, regra = 'Dano − Defesa';
  if (passou < piso) {
    if (8 * passou < piso) { dmg = 8 * passou; regra = 'Passou por pouco (8 × ' + passou + ')'; }
    else { dmg = piso; regra = 'Piso (Dano ÷ 3)'; }
  }
  return { dmg, def, passou, piso, regra };
};

R.hitsFromMargin = margem => (margem <= 0 ? 0 : ceilS(margem / 3));

R.vantagem = ratio => (ratio < 2 ? 0 : floorS(Math.log2(ratio)));
R.disputaBonus = (a, b) => {
  if (a <= 0 || b <= 0) return 0;
  const r = a >= b ? a / b : b / a;
  const bonus = 2 * floorS(Math.log2(r));
  return a >= b ? bonus : -bonus;
};

R.zenkai = (ratio, negativo) => {
  let tp = ratio >= 16 ? 180 : ratio >= 4 ? 120 : ratio >= 1 ? 60 : 0;
  if (negativo) tp = ceilS(tp * 1.5);
  return tp;
};

R.npcFromPB = pb => ({ pv: Math.round(12 * pb), for: Math.round(2 * pb), res: Math.round(2 * pb), ki: Math.round(2 * pb) });

/* ================= FICHA ================= */

R.newChar = () => {
  const ch = {
    id: uid(), nome: 'Novo guerreiro', jogador: '',
    raca: 'saiyajin', classe: 'media', idade: '20-80', variacao: 0, cauda: false,
    pv: 90, for: 15, res: 15, ki: 15, couracaPico: 0,
    tp: 0, tpGasto: 0, pp: 0,
    formas: {}, kaioken: 0, linha: 'base', linhaTec: 'base',
    tecnicas: [],
    habilidades: { controleBasico: true, voo: true },
    pericias: {},
    criacao: { pv: 0, for: 0, res: 0, ki: 0 },
    compras: { pv: 0, for: 0, res: 0, ki: 0 },
    majin: { slots: [0, 1, 2, 3].map(() => ({ tem: false, nome: '', bp: 0 })), essencias: 0, temp: { ativa: false, nome: '', bp: 0 } },
    log: [],
    notas: '',
  };
  R.PERICIAS.forEach(([k]) => { ch.pericias[k] = 1; });
  return ch;
};

/** Garante que fichas antigas/importadas tenham todos os campos. */
R.normalizeChar = raw => {
  const ch = Object.assign(R.newChar(), raw || {});
  ch.formas = ch.formas && typeof ch.formas === 'object' && !Array.isArray(ch.formas) ? ch.formas : {};
  if (Array.isArray(raw && raw.formas)) {
    raw.formas.forEach(f => {
      const id = typeof f === 'string' ? f : f.id;
      if (id) ch.formas[id] = { tem: true, estagio: R.parseStage(f.estagio), semanas: n(f.semanas) };
    });
  }
  ch.majin = Object.assign(R.newChar().majin, ch.majin || {});
  while (ch.majin.slots.length < 4) ch.majin.slots.push({ tem: false, nome: '', bp: 0 });
  ch.majin.temp = Object.assign({ ativa: false, nome: '', bp: 0 }, ch.majin.temp || {});
  ch.criacao = Object.assign({ pv: 0, for: 0, res: 0, ki: 0 }, ch.criacao || {});
  ch.compras = Object.assign({ pv: 0, for: 0, res: 0, ki: 0 }, ch.compras || {});
  ch.habilidades = Object.assign({}, ch.habilidades || {});
  ch.pericias = Object.assign({}, R.newChar().pericias, ch.pericias || {});
  ch.tecnicas = Array.isArray(ch.tecnicas) ? ch.tecnicas.map(t => Object.assign({ nome: 'Técnica', categoria: 'comum', formato: 'golpe', p1: '', p2: '' }, t)) : [];
  ch.tecnicas.forEach(t => { if (Array.isArray(t.props)) { t.p1 = t.props[0] || ''; t.p2 = t.props[1] || ''; delete t.props; } });
  ch.log = Array.isArray(ch.log) ? ch.log : [];
  if (typeof ch.kaioken === 'string') ch.kaioken = Math.max(0, R.KAIOKEN.findIndex(k => k.id === ch.kaioken) + 1);
  if (!ch.id) ch.id = uid();
  return ch;
};

R.parseStage = s => {
  if (typeof s === 'number') return Math.max(0, Math.min(3, s));
  if (!s) return 0;
  const t = String(s).toLowerCase();
  const all = [R.STAGES, R.STAGES_MAJIN];
  for (const list of all) {
    const i = list.findIndex(x => t.startsWith(x.toLowerCase().slice(0, 5)));
    if (i >= 0) return i;
  }
  return 0;
};

R.majinSlotsFilled = ch => {
  let c = 0;
  for (const s of (ch.majin && ch.majin.slots) || []) { if (s.tem) c++; else break; }
  return c;
};

R.formsFor = ch => R.FORMS[ch.raca] || [];

R.formState = (ch, f) => {
  const st = (ch.formas && ch.formas[f.id]) || {};
  const tem = f.slot ? R.majinSlotsFilled(ch) >= f.slot : !!st.tem;
  return { tem, estagio: f.semEstagio ? 0 : n(st.estagio), semanas: n(st.semanas) };
};

/** Lista as "linhas" do bloco de combate: base, Kaioken, cada forma e forma + Kaioken. */
R.lines = ch => {
  const out = [{ id: 'base', nome: 'Base', d: 1, df: 1, c: 1, pbc: 1, bp: 1 }];
  const kkN = Math.max(0, Math.min(4, n(ch.kaioken)));
  R.KAIOKEN.slice(0, kkN).forEach(k => out.push({
    id: 'base+' + k.id, nome: k.nome, kk: k, d: k.mult, df: k.mult, c: k.mult, pbc: k.pbc, bp: k.bp,
  }));
  R.formsFor(ch).forEach(f => {
    const st = R.formState(ch, f);
    if (!st.tem) return;
    out.push({ id: f.id, nome: f.nome, form: f, stage: st.estagio, d: f.dano, df: f.def, c: f.corpo, pbc: f.pbc, bp: f.bp });
    if (f.kkOk && st.estagio === 3 && kkN >= 1) {
      const k = R.KAIOKEN[0];
      out.push({
        id: f.id + '+x2', nome: f.nome + ' + Kaioken ×2', form: f, stage: 3, kk: k,
        d: f.dano * k.mult, df: f.def * k.mult, c: f.corpo * k.mult, pbc: f.pbc * k.pbc, bp: f.bp * k.bp,
      });
    }
  });
  if (ch.raca === 'majin' && ch.majin && ch.majin.temp && ch.majin.temp.ativa && n(ch.majin.temp.bp) > 0) {
    const b = R.compute(ch);
    const tier = R.absTier(n(ch.majin.temp.bp) / Math.max(1, b.bp));
    out.push({
      id: 'abs', nome: 'Absorção temporária' + (ch.majin.temp.nome ? ' (' + ch.majin.temp.nome + ')' : ''), abs: true, tier,
      d: tier.dano, df: tier.def, c: tier.corpo, pbc: Math.cbrt(tier.bp), bp: tier.bp,
    });
  }
  return out;
};

R.lineStats = (ch, base, line) => {
  const dano = ceilS(base.dano * line.d);
  const defesa = ceilS(base.defesa * line.df);
  const pv = ceilS(base.pvMax * line.c);
  const piso = ceilS(dano / 3);
  const kkPv = line.kk ? ceilS(pv * line.kk.pv) : 0;
  const pbc = base.pb * line.pbc;
  const bp = Math.round(base.bp * line.bp);
  const fator = line.form ? R.STAGE_FACTOR[line.form.semEstagio ? 0 : line.stage] : 1;
  const bpEnc = Math.round(bp * fator);
  const kiCombate = ceilS(base.ki * line.d);
  const costs = line.form ? R.formCosts(line.form, line.stage, base.marcas) : null;
  return { dano, defesa, pv, piso, kkPv, pbc, bp, bpEnc, fator, kiCombate, costs };
};

/** Valores de uma técnica (TP, Ki por uso e Dano) numa linha do bloco de combate. */
R.tecStats = (t, base, lineD = 1) => {
  const cat = R.TEC_CAT[t.categoria] || R.TEC_CAT.comum;
  const fo = R.TEC_FORMATO[t.formato] || R.TEC_FORMATO.golpe;
  const props = [t.p1, t.p2].filter(Boolean).filter((p, i, a) => a.indexOf(p) === i);
  const erros = [];
  if (t.categoria === 'basica' && props.length) erros.push('Básica não tem propriedades');
  if (props.includes('preciso') && props.includes('perfurante')) erros.push('Preciso e Perfurante não combinam');
  if (t.formato === 'explosao' && !['poderosa', 'suprema'].includes(t.categoria)) erros.push('Explosão só Poderosa ou Suprema');
  if (props.includes('carregamento') && ['onda', 'varredura'].includes(t.formato)) erros.push('Onda e Varredura não têm Carregamento');
  const tp = cat.tp + props.reduce((s, p) => s + (R.TEC_PROP[p] ? R.TEC_PROP[p].tp : 0), 0);
  const kiBase = t.categoria === 'basica' ? (fo.fam === 'ki' ? 1 : 0) : cat.ki;
  const kiPB10 = kiBase + fo.ki + props.reduce((s, p) => s + (R.TEC_PROP[p] ? R.TEC_PROP[p].ki : 0), 0);
  const ki = R.scaleKi(kiPB10, base.pb);
  const dano = ceilS(base.dano * lineD * cat.mult);
  const carregado = props.includes('carregamento') ? ceilS(base.dano * lineD * cat.mult * 1.5) : null;
  return {
    cat, fo, props, erros, tp, kiPB10, ki, dano, piso: ceilS(dano / 3), carregado,
    preciso: props.includes('preciso'), perfurante: props.includes('perfurante'),
    familia: fo.fam === 'ki' ? 'Ki' : 'Física',
  };
};

/** Ataques prontos de uma ficha (soco, Rajada e técnicas) numa linha — usado pelo mestre. */
R.attacksFor = (ch, lineId = 'base') => {
  const base = R.compute(ch);
  const line = R.lines(ch).find(l => l.id === lineId) || R.lines(ch)[0];
  const ls = R.lineStats(ch, base, line);
  const list = [
    { nome: 'Soco', dano: ls.dano, ki: 0, perfurante: false, disco: false },
    { nome: 'Rajada de Ki', dano: ls.dano, ki: R.scaleKi(1, base.pb), perfurante: false, disco: false },
  ];
  (ch.tecnicas || []).forEach(t => {
    const s = R.tecStats(t, base, line.d);
    list.push({ nome: t.nome, dano: s.dano, ki: s.ki, perfurante: s.perfurante, disco: t.formato === 'disco', preciso: s.preciso, carregado: s.carregado });
  });
  return { line, stats: ls, list };
};
