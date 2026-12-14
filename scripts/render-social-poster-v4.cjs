"use strict";
const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");
const fs = require("fs");
const path = require("path");

const W = 1080;
const H = 1350;

const PAPER   = "#f6f2e8";
const FIELD   = "#0f1113";
const RULE    = "#b3ab95";
const MUTED   = "#7b7564";
const EVER     = "#f6f2e8";

const FONT_SANS  = path.resolve(__dirname, "../node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-ext-wght-normal.woff2");
const FONT_SERIF = path.resolve(__dirname, "../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-ext-wght-normal.woff2");

GlobalFonts.registerFromPath(FONT_SANS,  "InstrumentSans");
GlobalFonts.registerFromPath(FONT_SERIF, "Newsreader");

const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d");

const m = (text, font) => { ctx.font = font; return ctx.measureText(text); };
const font = (w, s, fam) => `${w} ${s}px ${fam}`;

const gridLines = (x, y, w, h, cols, rows, stroke, lw) => {
  ctx.strokeStyle = stroke; ctx.lineWidth = lw;
  for (let i = 0; i <= cols; i++) {
    const px = x + (i / cols) * w;
    ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    const py = y + (j / rows) * h;
    ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke();
  }
};

// ============================================================ fields
const SEAM_X = 368;
ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
ctx.fillStyle = FIELD; ctx.fillRect(SEAM_X, 0, W - SEAM_X, H);

// field micro-texture: faint warm noise from paper edge
ctx.save();
ctx.globalAlpha = 0.05;
const tmpCanvas = createCanvas(40, 40);
const tmpCtx = tmpCanvas.getContext("2d");
tmpCtx.fillStyle = EVER; tmpCtx.fillRect(0, 0, 40, 40);
for (let i = 0; i < 480; i++) {
  const x = Math.random() * 40; const y = Math.random() * 40;
  const r = Math.random() * 1.4 + 0.2;
  tmpCtx.fillStyle = Math.random() > 0.5 ? FIELD : PAPER;
  tmpCtx.beginPath(); tmpCtx.arc(x, y, r, 0, Math.PI * 2); tmpCtx.fill();
}
const pattern = ctx.createPattern(tmpCanvas, "repeat");
ctx.fillStyle = pattern;
ctx.fillRect(SEAM_X, 0, W - SEAM_X, H);
ctx.restore();

// field base subtle warm vignette
ctx.save();
const grad = ctx.createRadialGradient(W * 0.82, H * 0.42, 20, W * 0.82, H * 0.42, W * 0.85);
grad.addColorStop(0, "rgba(246,242,232,0.07)");
grad.addColorStop(1, "rgba(246,242,232,0)");
ctx.fillStyle = grad; ctx.globalCompositeOperation = "source-atop";
ctx.fillRect(SEAM_X, 0, W - SEAM_X, H);
ctx.restore();

// ============================================================ seam
ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath(); ctx.moveTo(SEAM_X, 70); ctx.lineTo(SEAM_X, H - 70); ctx.stroke();

// ============================================================ safe frame, quiet
ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.globalAlpha = 0.26;
[
  [60, 60, 60, 74],   [60, 60, 74, 60],
  [W - 60, 60, W - 60, 74], [W - 74, 60, W - 60, 60],
  [60, H - 60, 60, H - 74], [60, H - 74, 60, H - 60],
  [W - 60, H - 60, W - 60, H - 74], [W - 74, H - 60, W - 60, H - 60],
].forEach(([x1, y1, x2, y2]) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); });
ctx.globalAlpha = 1;

// ============================================================ helper: sub/superscript math
const sub = (baseY, size, downBy = 0.28) => baseY + size * downBy;
const sup = (baseY, size, upBy = 0.55) => baseY - size * upBy;

// ============================================================ PAPER FIELD — header
const pad = 68;

ctx.font = font(500, 12.5, "InstrumentSans"); ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("INTERACTIVE MATHEMATICS  ·  CLASSES 7 & 8", pad, 102);

ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath(); ctx.moveTo(pad, 114); ctx.lineTo(SEAM_X - pad, 114); ctx.stroke();

// ============================================================ PAPER FIELD — brand
// MATHEMATICS (single line, oversized serif)
ctx.font = font(700, 150, "Newsreader"); ctx.fillStyle = FIELD; ctx.textAlign = "left";
ctx.fillText("MATHEMATICS", pad, 320);

// LAB, on its own line, optically paired
ctx.font = font(700, 96, "Newsreader"); ctx.fillStyle = FIELD;
ctx.fillText("LAB", pad, 452);

// hairline under brand block
ctx.strokeStyle = FIELD; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.55;
ctx.beginPath(); ctx.moveTo(pad, 490); ctx.lineTo(SEAM_X - pad, 490); ctx.stroke();
ctx.globalAlpha = 1;

// tagline
ctx.font = font(500, 31, "Newsreader"); ctx.fillStyle = FIELD;
ctx.fillText("Explore. Learn. Excel.", pad, 538);

// premise
ctx.font = font(400, 15, "InstrumentSans"); ctx.fillStyle = MUTED;
ctx.fillText("An interactive mathematics learning platform for Classes 7 & 8.", pad, 578);

// ============================================================ PAPER FIELD — notation
const noteX = pad;
const noteY = 666;

ctx.font = font(500, 11, "InstrumentSans"); ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("NOTATION", noteX, noteY);
ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath(); ctx.moveTo(noteX, noteY + 6); ctx.lineTo(noteX + 82, noteY + 6); ctx.stroke();

// individual styled equations
const eq = (str, y, baseSize, specials = []) => {
  // print a string using baseline y, with any special marks given as {start,end,baseY,size,vert}
  ctx.font = font(400, baseSize, "Newsreader"); ctx.fillStyle = FIELD; ctx.textAlign = "left";
  // naive approach: print char-by-char for control
  let cursorX = noteX;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === " ") { cursorX += measureSpace(baseSize); continue; }
    if (specials.some(s => s.start <= i && i < s.end)) {
      const s = specials.find(sp => sp.start <= i && i < sp.end);
      // render from s.start to i-1 as base, then superscript/subscript
      const textBefore = str.slice(s.start, i);
      if (textBefore) ctx.fillText(textBefore, cursorX, y);
      cursorX += m(textBefore, font(400, baseSize, "Newsreader")).width;
      // superscript / subscript rendering handled below after reading whole token
      break;
    }
    ctx.fillText(ch, cursorX, y);
    cursorX += m(ch, font(400, baseSize, "Newsreader")).width;
  }
};

// Simpler approach: define a small drawing routine for well-known expressions
const drawMath = (text, y, size) => {
  ctx.font = font(400, size, "Newsreader"); ctx.fillStyle = FIELD; ctx.textAlign = "left";
  // We'll draw with manual superscripts/subscripts for defined tokens
  let x = noteX;
  let i = 0;
  const seen = [];
  while (i < text.length) {
    // superscript token
    const supMatch = text.slice(i).match(/^([a-zA-Z0-9+\-×÷=→≈><|(){}\[\].,:; ]+?)(\d+)([a-zA-Z]?)/);
    if (!supMatch) {
      // just one normal char group
      const normalMatch = text.slice(i).match(/^([a-zA-Z0-9+\-×÷=→≈><|(){}\[\].,:; ]+)/);
      const normal = normalMatch ? normalMatch[0] : text[i];
      ctx.fillText(normal, x, y);
      x += m(normal, font(400, size, "Newsreader")).width;
      i += normal.length;
      continue;
    }
    const pre = supMatch[1];
    const num = supMatch[2];
    const post = supMatch[3] || "";
    if (pre) { ctx.fillText(pre, x, y); x += m(pre, font(400, size, "Newsreader")).width; }
    // superscripted number(s)
    ctx.font = font(400, size * 0.62, "Newsreader");
    ctx.fillText(num, x, sup(y, size, 0.58));
    x += m(num, font(400, size * 0.62, "Newsreader")).width;
    ctx.font = font(400, size, "Newsreader");
    if (post) { ctx.fillText(post, x, y); x += m(post, font(400, size, "Newsreader")).width; }
    i += pre.length + num.length + post.length;
  }
};

const eqDraw = (text, y, size) => drawMath(text, y, size);

const equations = [
  "x + 2 = 5   →   x = 3",
  "2 : 3   =   4 : 6",
  "−3/4 + 1/2   =   −1/4",
  "| a − b |   =   5",
  "(a + b)²   =   a² + 2ab + b²",
  "x² + 3x + 2   =   0",
  "200 × 1.05³   ≈   231.5",
  "2⁸   >   2³",
];
equations.forEach((e, i) => eqDraw(e, noteY + 46 + i * 42, 23));

// ============================================================ notation plate: circle/arc/radius
const gcx = noteX + 330;
const gcy = noteY + 170;
ctx.save();
ctx.strokeStyle = FIELD; ctx.lineWidth = 1.1;
ctx.beginPath(); ctx.arc(gcx, gcy, 46, 0, Math.PI * 2); ctx.stroke();
ctx.beginPath(); ctx.arc(gcx, gcy, 30, 0, Math.PI * 1.2); ctx.stroke();
ctx.beginPath(); ctx.moveTo(gcx, gcy); ctx.lineTo(gcx + 46, gcy); ctx.stroke();
ctx.fillStyle = FIELD; ctx.beginPath(); ctx.arc(gcx, gcy, 2.2, 0, Math.PI * 2); ctx.fill();
ctx.font = font(400, 13, "Newsreader"); ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("r  =  46", gcx + 54, gcy + 4);
ctx.restore();

// ============================================================ FIELD — WHAT’S IN THE LAB
const colX = SEAM_X + 68;
const colW = W - SEAM_X - 136;
const whatY = 168;

ctx.font = font(500, 12, "InstrumentSans"); ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("WHAT’S IN THE LAB", colX, whatY);
ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath(); ctx.moveTo(colX, whatY + 7); ctx.lineTo(colX + colW, whatY + 7); ctx.stroke();

const features = [
  "Detailed Lessons and Clear Concepts",
  "Interactive Experiments",
  "Graphing Calculator",
  "Practice Questions and Assessments",
  "Track Your Progress",
];
let fy = whatY + 44;
features.forEach((f) => {
  ctx.save();
  ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(colX, fy + 6, 4.6, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.font = font(400, 21, "InstrumentSans"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
  ctx.fillText(f, colX + 24, fy + 9);
  fy += 46;
});

// ============================================================ geometric A — right triangle
const gx = colX + 350;
const gy = whatY - 52;
ctx.save();
ctx.strokeStyle = PAPER; ctx.fillStyle = PAPER; ctx.lineWidth = 1.2;
const A = { x: gx + 32, y: gy + 112 };
const B = { x: gx + 108, y: gy + 112 };
const C = { x: gx + 32, y: gy + 20 };
ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(C.x, C.y); ctx.closePath(); ctx.stroke();
ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + 12, A.y); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x, A.y - 12); ctx.stroke();
ctx.beginPath(); ctx.arc(C.x, C.y, 22, -Math.PI / 2, -Math.PI / 2 + 0.9); ctx.stroke();
ctx.font = font(400, 13, "Newsreader"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("∠C = 90°", C.x - 4, C.y + 22);
ctx.fillText("a² + b²  =  c²", gx + 132, gy + 42);
ctx.restore();

// ============================================================ geometric B — quadratic
const qx = colX;
const qy = gy + 272;
const qw = 280;
const qh = 200;
ctx.strokeStyle = PAPER; ctx.lineWidth = 1;
ctx.beginPath(); ctx.moveTo(qx, qy + qh); ctx.lineTo(qx + qw, qy + qh); ctx.stroke();
ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(qx, qy + qh); ctx.stroke();
ctx.strokeStyle = PAPER; ctx.lineWidth = 1.4; ctx.beginPath();
for (let i = 0; i <= 120; i++) {
  const t = i / 120;
  const px = qx + t * qw;
  const py = qy + qh - (0.3 * t * t - 0.25) * qh;
  if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
}
ctx.stroke();
ctx.font = font(400, 12, "Newsreader"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("y = 0.3x² − 0.25", qx + qw + 10, qy + qh / 2 + 5);

// ============================================================ geometric C — intersecting arcs
const axc = colX + qw + 72;
const ayc = whatY + 240;
ctx.save();
ctx.strokeStyle = PAPER; ctx.lineWidth = 1;
ctx.beginPath(); ctx.arc(axc, ayc, 60, 0, Math.PI * 2); ctx.stroke();
ctx.beginPath(); ctx.arc(axc + 34, ayc - 20, 46, 0, Math.PI * 1.8); ctx.stroke();
ctx.beginPath(); ctx.moveTo(axc, ayc); ctx.lineTo(axc + 60, ayc); ctx.stroke();
ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(axc, ayc, 2.4, 0, Math.PI * 2); ctx.fill();
ctx.font = font(400, 12, "Newsreader"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("intersecting arcs", axc + 82, ayc - 6);
ctx.restore();

// ============================================================ EQUIPMENT
const eqY = H - 270;
ctx.font = font(500, 11, "InstrumentSans"); ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("EQUIPMENT", SEAM_X + 68, eqY);
ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath(); ctx.moveTo(SEAM_X + 68, eqY + 7); ctx.lineTo(W - 68, eqY + 7); ctx.stroke();

const equip = [
  ["Number line", "Coordinate grid", "Angle & triangle"],
  ["Ratio & proportion", "Algebraic form", "Geometric construction"],
];
let ey = eqY + 48;
equip.forEach((row) => {
  let ex = SEAM_X + 68;
  row.forEach((k) => {
    ctx.font = font(400, 18, "InstrumentSans"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
    ctx.fillText(k, ex, ey);
    ex += m(k, font(400, 18, "InstrumentSans")).width + 66;
  });
  ey += 36;
});

// ============================================================ faint coordinate plate, lower-right
const plateX = W - 380;
const plateY = eqY + 98;
const plateW = 300;
const plateH = 220;
ctx.save();
ctx.globalAlpha = 0.24;
gridLines(plateX, plateY, plateW, plateH, 6, 6, PAPER, 0.8);
ctx.globalAlpha = 1;
ctx.strokeStyle = PAPER; ctx.lineWidth = 1.4; ctx.beginPath();
ctx.moveTo(plateX, plateY + plateH);
for (let i = 0; i <= 120; i++) {
  const t = i / 120;
  const px = plateX + t * plateW;
  const py = plateY + plateH - (0.45 * t + 0.12) * plateH;
  if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
}
ctx.stroke();
ctx.font = font(400, 12, "Newsreader"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("y = 0.45x + 0.12", plateX + plateW + 10, plateY + plateH / 2 + 5);
ctx.restore();

// ============================================================ CTA
const ctaY = H - 74;
ctx.font = font(700, 30, "InstrumentSans"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("START LEARNING", SEAM_X + 68, ctaY);
const arrowX = SEAM_X + 68 + m("START LEARNING", font(700, 30, "InstrumentSans")).width + 16;
ctx.strokeStyle = PAPER; ctx.lineWidth = 2.6; ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(arrowX, ctaY - 10); ctx.lineTo(arrowX + 16, ctaY + 1); ctx.lineTo(arrowX, ctaY + 22); ctx.stroke();

// base rule
ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.globalAlpha = 0.55;
ctx.beginPath(); ctx.moveTo(SEAM_X + 68, ctaY + 28); ctx.lineTo(W - 68, ctaY + 28); ctx.stroke();
ctx.globalAlpha = 1;

// ============================================================ registration mark
ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.globalAlpha = 0.5;
const rmX = W - 68, rmY = H - 68;
ctx.beginPath(); ctx.arc(rmX, rmY, 8, 0, Math.PI * 2); ctx.stroke();
ctx.beginPath(); ctx.moveTo(rmX - 14, rmY); ctx.lineTo(rmX + 14, rmY); ctx.stroke();
ctx.globalAlpha = 1;

// ============================================================ output
const out = path.resolve(__dirname, "../promotional assests/01-social-poster-swiss.png");
fs.writeFileSync(out, canvas.toBuffer("image/png"));
console.log("Wrote", out, canvas.width, "x", canvas.height);
