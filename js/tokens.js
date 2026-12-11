/* Tokens de papel: imagens → PDF A4 no molde de tokens dobráveis.
   Frente colorida, verso com o desenho em preto (o fundo não muda).
   Molde igual ao criar_tokens.py: 6 colunas × 2 linhas, face 24 × 40 mm, abas de 12 mm.
   Token grande: ocupa 2 colunas × as 2 linhas (o lugar de 4 normais), face 55 × 96 mm. */
'use strict';

const $ = s => document.querySelector(s);

/* ---------- Molde (mm) ---------- */
const PAGE_W = 210, PAGE_H = 297;
const TW = 24, FACE = 40, TAB = 12, COLS = 6, ROWS = 2, GAP_X = 7, GAP_Y = 8;
const LEN = 2 * (FACE + TAB);                                  // 104
const START_X = (PAGE_W - (COLS * TW + (COLS - 1) * GAP_X)) / 2; // 15,5
const START_Y = 30;
const BIG_W = 2 * TW + GAP_X;                                  // 55
const BIG_LEN = 2 * LEN + GAP_Y;                               // 216
const BIG_FACE = (BIG_LEN - 2 * TAB) / 2;                      // 96
const SIZES = { normal: { w: TW, h: FACE }, grande: { w: BIG_W, h: BIG_FACE } };
const PX_MM = 12;     // resolução das faces no PDF (~305 dpi)
const MAX_PROC = 1000; // maior lado da imagem processada

const opt = { verso: 'preto', fit: 'inteira', trim: true };
let items = [];

/* ---------- Utilidades ---------- */
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
function loadImage(file) {
  return new Promise((ok, fail) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => { URL.revokeObjectURL(url); fail(new Error(file.name)); };
    img.src = url;
  });
}
let sheetTimer = 0;
const later = fn => { clearTimeout(sheetTimer); sheetTimer = setTimeout(fn, 120); };

/* ---------- Processamento: fundo e silhueta ---------- */
/* Fundo = pixels transparentes, ou (sem transparência) a cor das bordas, espalhada a partir delas
   enquanto a cor estiver perto (sensibilidade). O resto é o desenho, que vira preto no verso. */
function processItem(it) {
  const s = Math.min(1, MAX_PROC / Math.max(it.w, it.h));
  const W0 = Math.max(1, Math.round(it.w * s)), H0 = Math.max(1, Math.round(it.h * s));
  const swap = it.rot % 180 !== 0;
  const W = swap ? H0 : W0, H = swap ? W0 : H0;
  const cv = makeCanvas(W, H);
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.translate(W / 2, H / 2);
  cx.rotate(it.rot * Math.PI / 180);
  if (it.flip) cx.scale(-1, 1);
  cx.drawImage(it.img, -W0 / 2, -H0 / 2, W0, H0);
  cx.setTransform(1, 0, 0, 1, 0, 0);

  const d = cx.getImageData(0, 0, W, H).data;
  const N = W * H;
  const bg = new Uint8Array(N);
  let alpha = false;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { alpha = true; break; }
  let bgColor = null;
  if (alpha) {
    for (let p = 0; p < N; p++) if (d[p * 4 + 3] < 24) bg[p] = 1;
  } else {
    const rs = [], gs = [], bs = [];
    const add = p => { rs.push(d[p * 4]); gs.push(d[p * 4 + 1]); bs.push(d[p * 4 + 2]); };
    for (let x = 0; x < W; x++) { add(x); add((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { add(y * W); add(y * W + W - 1); }
    const med = a => a.sort((a1, a2) => a1 - a2)[a.length >> 1];
    bgColor = [med(rs), med(gs), med(bs)];
    const t2 = it.tol * it.tol;
    const stack = new Int32Array(N);
    let sp = 0;
    const seed = p => {
      if (bg[p]) return;
      const dr = d[p * 4] - bgColor[0], dg = d[p * 4 + 1] - bgColor[1], db = d[p * 4 + 2] - bgColor[2];
      if (dr * dr + dg * dg + db * db <= t2) { bg[p] = 1; stack[sp++] = p; }
    };
    for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
    while (sp) {
      const p = stack[--sp];
      const x = p % W;
      if (x > 0) seed(p - 1);
      if (x < W - 1) seed(p + 1);
      if (p >= W) seed(p - W);
      if (p < N - W) seed(p + W);
    }
  }

  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let p = 0; p < N; p++) {
    if (bg[p]) continue;
    const x = p % W, y = (p / W) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const empty = x1 < 0;
  if (empty) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }

  const silCv = makeCanvas(W, H);
  const sx = silCv.getContext('2d');
  const sil = sx.createImageData(W, H);
  sil.data.set(d);
  for (let p = 0; p < N; p++) if (!bg[p]) { sil.data[p * 4] = sil.data[p * 4 + 1] = sil.data[p * 4 + 2] = 0; }
  sx.putImageData(sil, 0, 0);

  it.proc = { W, H, color: cv, sil: silCv, alpha, bgColor, empty, box: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
  it.faces = null;
}

/* ---------- Faces ---------- */
/* Posição da imagem na face: encaixe automático (inteira ou preenchendo, apoiada na base),
   depois o zoom e o deslocamento do editor (em mm, então vale para qualquer resolução). */
function placement(it, k) {
  const p = it.proc;
  const S = SIZES[it.size];
  const fw = S.w * k, fh = S.h * k;
  const box = opt.trim ? p.box : { x: 0, y: 0, w: p.W, h: p.H };
  const fill = opt.fit === 'preencher';
  const m = fill ? 0 : 0.8 * k;
  const aw = fw - 2 * m, ah = fh - 2 * m;
  const sc = (fill ? Math.max(aw / box.w, ah / box.h) : Math.min(aw / box.w, ah / box.h)) * it.zoom;
  const dw = box.w * sc, dh = box.h * sc;
  return { box, fw, fh, dx: (fw - dw) / 2 + it.ox * k, dy: fh - m - dh + it.oy * k, dw, dh };
}
function drawFace(it, which, k, upsideDown) {
  if (!it.proc) processItem(it);
  const pl = placement(it, k);
  const c = makeCanvas(pl.fw, pl.fh);
  const x = c.getContext('2d');
  const allBlack = which === 'back' && opt.verso === 'todo';
  x.fillStyle = allBlack ? '#000' : '#fff';
  x.fillRect(0, 0, c.width, c.height);
  if (allBlack) return c; // verso inteiro preto, fundo incluído
  if (upsideDown) { x.translate(c.width, c.height); x.rotate(Math.PI); }
  x.imageSmoothingQuality = 'high';
  const src = which === 'back' && opt.verso === 'preto' ? it.proc.sil : it.proc.color;
  x.drawImage(src, pl.box.x, pl.box.y, pl.box.w, pl.box.h, pl.dx, pl.dy, pl.dw, pl.dh);
  return c;
}
/* Faces para a folha: a de cima fica de cabeça para baixo (topo voltado para a dobra central). */
function faces(it) {
  if (!it.faces) it.faces = { front: drawFace(it, 'front', PX_MM, false), back: drawFace(it, 'back', PX_MM, true) };
  return it.faces;
}
function touch(it, reprocess = false) {
  if (reprocess) it.proc = null;
  it.faces = null;
}

/* ---------- Distribuição nas folhas ---------- */
/* A folha tem 3 pares de colunas. Cada par recebe 1 token grande ou até 4 normais. */
function layout() {
  const big = [], small = [];
  items.forEach(it => { for (let i = 0; i < Math.max(0, it.copies | 0); i++) (it.size === 'grande' ? big : small).push(it); });
  const pairs = big.map(it => ({ big: it }));
  for (let i = 0; i < small.length; i += 4) pairs.push({ small: small.slice(i, i + 4) });
  const sheets = [];
  for (let i = 0; i < pairs.length; i += 3) sheets.push(pairs.slice(i, i + 3));
  let freePairs = 0, partial = 0;
  if (sheets.length) {
    const last = sheets[sheets.length - 1];
    freePairs = 3 - last.length;
    const lp = last[last.length - 1];
    if (lp.small) partial = 4 - lp.small.length;
  }
  return { sheets, nBig: big.length, nSmall: small.length, freePairs, partial, freeSmall: freePairs * 4 + partial };
}

/* Operações de desenho de uma folha, em mm (servem para a prévia e para o PDF). */
function sheetOps(sheet, pageNo, pages) {
  const ops = [];
  const T = (x, y, s, size, bold = false) => ops.push({ t: 'text', x, y, s, size, bold });
  const L = (x1, y1, x2, y2, w = 0.25, dash = false) => ops.push({ t: 'line', x1, y1, x2, y2, w, dash });
  const mould = (x, y, w, faceH, it) => {
    if (it) {
      const f = faces(it);
      ops.push({ t: 'img', x, y: y + TAB, w, h: faceH, src: f.back });
      ops.push({ t: 'img', x, y: y + TAB + faceH, w, h: faceH, src: f.front });
    }
    ops.push({ t: 'rect', x, y, w, h: 2 * (faceH + TAB) });
    [TAB, TAB + faceH, TAB + 2 * faceH].forEach(o => L(x, y + o, x + w, y + o, 0.25, true));
  };

  T(12, 13, 'Tokens de papel para RPG', 5.6, true);
  T(165, 13, `Folha ${pageNo} de ${pages}`, 3.15);
  T(12, 19, 'Normal: face 24 × 40 mm, base 24 × 24 mm  |  Grande: face 55 × 96 mm, base 55 × 24 mm', 3.15);
  L(12, 24, 22, 24); T(24, 25, 'Cortar', 2.8);
  L(48, 24, 58, 24, 0.25, true); T(60, 25, 'Dobrar', 2.8);
  T(118, 25, 'Imprimir em A4, escala 100%.', 2.8);

  for (let pi = 0; pi < 3; pi++) {
    const pair = sheet[pi];
    const x = START_X + 2 * pi * (TW + GAP_X);
    if (pair && pair.big) { mould(x, START_Y, BIG_W, BIG_FACE, pair.big); continue; }
    for (let s = 0; s < 4; s++) {
      const r = s >> 1, c = s & 1;
      mould(x + c * (TW + GAP_X), START_Y + r * (LEN + GAP_Y), TW, FACE, pair && pair.small ? pair.small[s] : null);
    }
  }

  T(12, 254, 'Montagem', 3.8, true);
  T(12, 260, '1. A arte já está nas duas faces, com o topo voltado para a dobra central.', 2.95);
  T(12, 266, '2. Recorte o contorno, dobre ao meio e cole o verso das faces.', 2.95);
  T(12, 272, '3. Dobre as duas abas inferiores para fora, formando a base.', 2.95);
  T(12, 280, 'Papel sugerido: 180-240 g/m². Use a régua abaixo para conferir a escala.', 2.65);
  L(12, 285, 37.4, 285, 0.3); L(12, 283.8, 12, 286.2, 0.3); L(37.4, 283.8, 37.4, 286.2, 0.3);
  T(40, 286, '25,4 mm', 2.6);
  L(181, 253, 181, 272, 0.55); L(181, 272, 169, 272, 0.55); L(181, 272, 193, 272, 0.55);
  T(165, 277, 'Vista lateral', 2.6);
  return ops;
}

/* ---------- Prévia das folhas ---------- */
function drawOps(ctx, ops, k) {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, PAGE_W * k, PAGE_H * k);
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#000';
  for (const op of ops) {
    if (op.t === 'img') ctx.drawImage(op.src, op.x * k, op.y * k, op.w * k, op.h * k);
    else if (op.t === 'line' || op.t === 'rect') {
      ctx.lineWidth = Math.max(1, (op.t === 'line' ? op.w : 0.25) * k);
      ctx.setLineDash(op.dash ? [1.5 * k, 1.1 * k] : []);
      ctx.beginPath();
      if (op.t === 'line') { ctx.moveTo(op.x1 * k, op.y1 * k); ctx.lineTo(op.x2 * k, op.y2 * k); }
      else ctx.rect(op.x * k, op.y * k, op.w * k, op.h * k);
      ctx.stroke();
    } else if (op.t === 'text') {
      ctx.font = `${op.bold ? '700 ' : ''}${op.size * k}px "DejaVu Sans", Verdana, sans-serif`;
      ctx.fillText(op.s, op.x * k, op.y * k);
    }
  }
  ctx.setLineDash([]);
}

function renderSheets() {
  const L = layout();
  const box = $('#sheets');
  box.innerHTML = '';
  const k = 3;
  L.sheets.forEach((sh, i) => {
    const c = makeCanvas(PAGE_W * k, PAGE_H * k);
    drawOps(c.getContext('2d'), sheetOps(sh, i + 1, L.sheets.length), k);
    const fig = document.createElement('figure');
    fig.appendChild(c);
    const cap = document.createElement('figcaption');
    cap.className = 'tiny muted';
    cap.textContent = `Folha ${i + 1} de ${L.sheets.length}`;
    fig.appendChild(cap);
    box.appendChild(fig);
  });
  renderStatus(L);
}

function renderStatus(L = layout()) {
  const n = L.nBig + L.nSmall;
  $('#btnPdf').disabled = !n;
  if (!n) { $('#status').innerHTML = '<span class="muted">Nenhuma imagem ainda.</span>'; return; }
  const folhas = L.sheets.length;
  const nor = q => `${q} ${q === 1 ? 'normal' : 'normais'}`;
  const gra = q => `${q} ${q === 1 ? 'grande' : 'grandes'}`;
  let falta;
  if (!L.freeSmall) falta = '<span class="good">Todas as folhas estão completas.</span>';
  else {
    const alt = L.freePairs ? ` (ou ${gra(L.freePairs)}${L.partial ? ` + ${nor(L.partial)}` : ''})` : '';
    falta = `<b class="warn">Faltam ${L.freeSmall === 1 ? '1 token normal' : `${L.freeSmall} tokens normais`}${alt}</b> para completar a folha ${folhas}. Aumente as cópias para não desperdiçar papel.`;
  }
  $('#status').innerHTML = `<b>${n}</b> token${n > 1 ? 's' : ''} (${nor(L.nSmall)}, ${gra(L.nBig)}) · <b>${folhas}</b> folha${folhas > 1 ? 's' : ''}<br>${falta}`;
}

/* ---------- Lista de imagens ---------- */
function thumb(it, which) {
  const c = drawFace(it, which, 3, false);
  c.className = 'tok-face';
  return c;
}
function renderList() {
  const box = $('#secList');
  if (!items.length) { box.innerHTML = '<p class="small muted" style="margin:0">As imagens aparecem aqui. Toque em uma para ajustar.</p>'; return; }
  box.innerHTML = '';
  items.forEach(it => {
    const row = document.createElement('div');
    row.className = 'tok';
    row.dataset.id = it.id;
    row.innerHTML = `
      <button type="button" class="tok-prev" data-edit="${it.id}" aria-label="Ajustar"></button>
      <div class="tok-info">
        <div class="row" style="gap:6px;flex-wrap:nowrap">
          <b class="small tok-name">${esc(it.name)}</b><span class="spacer"></span>
          <button class="sm" data-edit="${it.id}">Ajustar</button>
          <button class="sm danger" data-del="${it.id}" aria-label="Remover">✕</button>
        </div>
        <div class="grid g2 keep2" style="margin-top:6px">
          <label class="f"><span>Cópias</span><input type="number" inputmode="numeric" min="0" max="99" value="${it.copies}" data-copies="${it.id}"></label>
          <label class="f"><span>Tamanho</span><select data-size="${it.id}">
            <option value="normal" ${it.size === 'normal' ? 'selected' : ''}>Normal</option>
            <option value="grande" ${it.size === 'grande' ? 'selected' : ''}>Grande</option></select></label>
        </div>
      </div>`;
    const prev = row.querySelector('.tok-prev');
    prev.appendChild(thumb(it, 'front'));
    prev.appendChild(thumb(it, 'back'));
    box.appendChild(row);
  });
}
function refreshRow(it) {
  const prev = document.querySelector(`.tok[data-id="${it.id}"] .tok-prev`);
  if (!prev) return;
  prev.innerHTML = '';
  prev.appendChild(thumb(it, 'front'));
  prev.appendChild(thumb(it, 'back'));
}

/* ---------- Editor ---------- */
let ed = null; // item em edição
const pointers = new Map();
let pinch = null;

function openEditor(it) {
  ed = it;
  $('#editor').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  syncEditor();
}
function closeEditor() {
  if (!ed) return;
  $('#editor').classList.add('hidden');
  document.body.style.overflow = '';
  refreshRow(ed);
  ed = null;
  later(renderSheets);
}
function syncEditor() {
  const it = ed;
  if (!it.proc) processItem(it);
  $('#edName').textContent = it.name;
  $('#edZoom').value = it.zoom;
  $('#edSize').value = it.size;
  $('#edCopies').value = it.copies;
  $('#edTol').value = it.tol;
  $('#edTolWrap').classList.toggle('hidden', it.proc.alpha);
  $('#edBgInfo').innerHTML = it.proc.alpha
    ? 'Fundo transparente: só o desenho fica preto.'
    : `Fundo detectado: <span class="swatch" style="background:rgb(${it.proc.bgColor.join(',')})"></span> — ajuste a sensibilidade até só o desenho ficar preto.`;
  drawEditor();
}
function drawEditor() {
  const it = ed;
  const S = SIZES[it.size];
  const k = Math.min(10, 520 / S.h);
  const front = drawFace(it, 'front', k, false);
  const back = drawFace(it, 'back', k, false);
  const put = (id, src) => {
    const c = $(id);
    c.width = src.width; c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
  };
  put('#edFront', front);
  put('#edBack', back);
  // guia da base: a linha de baixo da face é onde o token fica de pé
  $('#edFront').style.aspectRatio = `${S.w} / ${S.h}`;
  $('#edBack').style.aspectRatio = `${S.w} / ${S.h}`;
}
function edChanged(reprocess = false) {
  touch(ed, reprocess);
  if (reprocess) processItem(ed);
  drawEditor();
}

function bindEditor() {
  const cv = $('#edFront');
  const mmPerCss = () => SIZES[ed.size].w / cv.clientWidth;
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: ed.zoom };
    }
  });
  cv.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId) || !ed) return;
    const prev = pointers.get(e.pointerId);
    const cur = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, cur);
    if (pointers.size === 1) {
      const f = mmPerCss();
      ed.ox += (cur.x - prev.x) * f;
      ed.oy += (cur.y - prev.y) * f;
    } else if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()];
      ed.zoom = Math.min(6, Math.max(0.2, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
      $('#edZoom').value = ed.zoom;
    }
    edChanged();
  });
  const up = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null; };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    ed.zoom = Math.min(6, Math.max(0.2, ed.zoom * Math.exp(-e.deltaY * 0.0015)));
    $('#edZoom').value = ed.zoom;
    edChanged();
  }, { passive: false });

  $('#edZoom').addEventListener('input', e => { ed.zoom = Number(e.target.value); edChanged(); });
  $('#edTol').addEventListener('input', e => { ed.tol = Number(e.target.value); edChanged(true); });
  $('#edSize').addEventListener('input', e => { ed.size = e.target.value; ed.zoom = 1; ed.ox = 0; ed.oy = 0; syncEditor(); edChanged(); renderList(); renderStatus(); });
  $('#edCopies').addEventListener('input', e => { ed.copies = Math.max(0, Math.min(99, Number(e.target.value) || 0)); renderList(); renderStatus(); });

  $('#editor').addEventListener('click', e => {
    const a = e.target.closest('[data-ed]');
    if (e.target.id === 'editor') return closeEditor();
    if (!a) return;
    const k = a.dataset.ed;
    if (k === 'close') return closeEditor();
    if (k === 'zin') ed.zoom = Math.min(6, ed.zoom * 1.1);
    if (k === 'zout') ed.zoom = Math.max(0.2, ed.zoom / 1.1);
    if (k === 'reset') { ed.zoom = 1; ed.ox = 0; ed.oy = 0; }
    if (k === 'rot') { ed.rot = (ed.rot + 90) % 360; ed.ox = 0; ed.oy = 0; edChanged(true); return syncEditor(); }
    if (k === 'flip') { ed.flip = !ed.flip; edChanged(true); return syncEditor(); }
    if (k === 'up') ed.oy -= 0.5;
    if (k === 'down') ed.oy += 0.5;
    if (k === 'left') ed.ox -= 0.5;
    if (k === 'right') ed.ox += 0.5;
    $('#edZoom').value = ed.zoom;
    edChanged();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeEditor(); });
}

/* ---------- PDF (feito aqui mesmo, sem biblioteca) ---------- */
function latin1(s) {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c === 0x2013 || c === 0x2014) c = 0x2d;
    else if (c > 255) c = 0x3f;
    out[i] = c;
  }
  return out;
}
const pdfText = s => '(' + s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)') + ')';
const nf = v => String(Math.round(v * 1000) / 1000);
async function jpeg(c) {
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.92));
  return new Uint8Array(await blob.arrayBuffer());
}

async function buildPdf(pages) {
  const imgs = new Map();
  pages.forEach(ops => ops.forEach(op => { if (op.t === 'img' && !imgs.has(op.src)) imgs.set(op.src, null); }));
  let i = 0;
  for (const c of imgs.keys()) imgs.set(c, { name: 'Im' + i++, w: c.width, h: c.height, data: await jpeg(c) });

  const chunks = [];
  let len = 0;
  const offsets = [];
  const push = u8 => { chunks.push(u8); len += u8.length; };
  const put = s => push(latin1(s));
  const obj = (num, body) => {
    offsets[num] = len;
    put(`${num} 0 obj\n`);
    if (typeof body === 'string') put(body); else body();
    put('\nendobj\n');
  };

  put('%PDF-1.4\n');
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const firstPage = 5 + imgs.size;
  const pageIds = pages.map((_, j) => firstPage + 2 * j);
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${pageIds.map(id => id + ' 0 R').join(' ')}] /Count ${pageIds.length} >>`);
  obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  let num = 5;
  const xobj = [];
  for (const im of imgs.values()) {
    xobj.push(`/${im.name} ${num} 0 R`);
    obj(num++, () => {
      put(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.data.length} >>\nstream\n`);
      push(im.data);
      put('\nendstream');
    });
  }
  const K = 72 / 25.4; // mm → pt
  pages.forEach((ops, j) => {
    // eixo y para baixo, em mm, como no molde
    let s = `q ${nf(K)} 0 0 ${nf(-K)} 0 ${nf(PAGE_H * K)} cm 0 G 0 g\n`;
    for (const op of ops) {
      if (op.t === 'img') s += `q ${nf(op.w)} 0 0 ${nf(-op.h)} ${nf(op.x)} ${nf(op.y + op.h)} cm /${imgs.get(op.src).name} Do Q\n`;
      else if (op.t === 'line') s += `${nf(op.w)} w ${op.dash ? '[1.5 1.1] 0 d' : '[] 0 d'} ${nf(op.x1)} ${nf(op.y1)} m ${nf(op.x2)} ${nf(op.y2)} l S\n`;
      else if (op.t === 'rect') s += `0.25 w [] 0 d ${nf(op.x)} ${nf(op.y)} ${nf(op.w)} ${nf(op.h)} re S\n`;
      else if (op.t === 'text') s += `BT /${op.bold ? 'F2' : 'F1'} ${nf(op.size)} Tf 1 0 0 -1 ${nf(op.x)} ${nf(op.y)} Tm ${pdfText(op.s)} Tj ET\n`;
    }
    s += 'Q\n';
    const bytes = latin1(s);
    obj(pageIds[j], `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${nf(PAGE_W * K)} ${nf(PAGE_H * K)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << ${xobj.join(' ')} >> >> /Contents ${pageIds[j] + 1} 0 R >>`);
    obj(pageIds[j] + 1, () => { put(`<< /Length ${bytes.length} >>\nstream\n`); push(bytes); put('\nendstream'); });
  });
  const size = firstPage + 2 * pages.length;
  const xref = len;
  let x = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (let o = 1; o < size; o++) x += String(offsets[o]).padStart(10, '0') + ' 00000 n \n';
  put(x + `trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}

async function downloadPdf() {
  const L = layout();
  if (!L.sheets.length) return;
  const btn = $('#btnPdf');
  btn.disabled = true;
  btn.textContent = 'Gerando…';
  try {
    const pages = L.sheets.map((sh, i) => sheetOps(sh, i + 1, L.sheets.length));
    const blob = await buildPdf(pages);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tokens.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    toast(`PDF com ${L.sheets.length} folha${L.sheets.length > 1 ? 's' : ''}`);
  } catch (e) {
    alert('Não deu para gerar o PDF: ' + e.message);
  } finally {
    btn.textContent = 'Baixar PDF';
    renderStatus();
  }
}

/* ---------- Entrada de arquivos ---------- */
async function addFiles(list) {
  const files = [...list].filter(f => f.type.startsWith('image/'));
  for (const f of files) {
    try {
      const img = await loadImage(f);
      const it = {
        id: uid(), name: f.name.replace(/\.[^.]+$/, ''), img, w: img.naturalWidth, h: img.naturalHeight,
        copies: 1, size: 'normal', tol: 48, zoom: 1, ox: 0, oy: 0, rot: 0, flip: false, proc: null, faces: null,
      };
      processItem(it);
      items.push(it);
    } catch (e) { toast('Não abriu: ' + e.message); }
  }
  renderList();
  later(renderSheets);
}

function bind() {
  $('#files').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
  const drop = $('#drop');
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));

  const optChange = () => {
    opt.verso = $('#optVerso').value;
    opt.fit = $('#optFit').value;
    opt.trim = $('#optTrim').value === '1';
    items.forEach(it => touch(it));
    renderList();
    later(renderSheets);
  };
  ['#optVerso', '#optFit', '#optTrim'].forEach(s => $(s).addEventListener('input', optChange));

  $('#secList').addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (del) { items = items.filter(x => x.id !== del.dataset.del); renderList(); return later(renderSheets); }
    const edb = e.target.closest('[data-edit]');
    if (edb) openEditor(items.find(x => x.id === edb.dataset.edit));
  });
  $('#secList').addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.copies) {
      items.find(x => x.id === t.dataset.copies).copies = Math.max(0, Math.min(99, Number(t.value) || 0));
      renderStatus();
      later(renderSheets);
    }
    if (t.dataset.size) {
      const it = items.find(x => x.id === t.dataset.size);
      it.size = t.value; it.zoom = 1; it.ox = 0; it.oy = 0;
      touch(it);
      refreshRow(it);
      later(renderSheets);
    }
  });
  $('#btnClear').addEventListener('click', () => {
    if (items.length && !confirm('Tirar todas as imagens?')) return;
    items = [];
    renderList();
    renderSheets();
  });
  $('#btnPdf').addEventListener('click', downloadPdf);
  bindEditor();
}

bind();
renderList();
renderSheets();
