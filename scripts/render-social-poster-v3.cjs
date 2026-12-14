"use strict";
const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");
const fs = require("fs");
const path = require("path");

const W = 1080;
const H = 1350;

const PAPER   = "#f6f2e8";
const FIELD   = "#101214";
const RULE    = "#b6ad98";
const MUTED   = "#7a7565";
const DEEP    = "#0b0c0d";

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

const curve = (pts, stroke, lw, dash = []) => {
  ctx.strokeStyle = stroke; ctx.lineWidth = lw;
  if (dash.length) ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.stroke();
  ctx.setLineDash([]);
};

// ============================================================ canvas fields
const SEAM_X = 360;
ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
ctx.fillStyle = FIELD; ctx.fillRect(SEAM_X, 0, W - SEAM_X, H);

// paper tone: warm grain (subtle)
ctx.save();
ctx.globalAlpha = 0.05;
for (let i = 0; i < 1200; i++) {
  const x = Math.random() * SEAM_X;
  const y = Math.random() * H;
  const r = Math.random() * 1.2 + 0.2;
  ctx.fillStyle = Math.random() > 0.5 ? FIELD : PAPER;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
ctx.restore();

// field: faint warm vignette from paper side
ctx.save();
const grad = ctx.createLinearGradient(SEAM_X, 0, W, 0);
grad.addColorStop(0, "rgba(246,242,232,0.06)");
grad.addColorStop(1, "rgba(246,242,232,0)");
ctx.fillStyle = grad;
ctx.globalCompositeOperation = "source-atop";
ctx.fillRect(SEAM_X, 0, W - SEAM_X, H);
ctx.restore();

// ============================================================ seam rule
ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(SEAM_X, 64); ctx.lineTo(SEAM_X, H - 64);
ctx.stroke();

// ============================================================ safe frame (crop marks), very quiet
ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.globalAlpha = 0.28;
[
  [64, 64, 64, 78],   [64, 64, 78, 64],
  [W - 64, 64, W - 64, 78], [W - 78, 64, W - 64, 64],
  [64, H - 64, 64, H - 78], [64, H - 78, 64, H - 64],
  [W - 64, H - 64, W - 64, H - 78], [W - 78, H - 64, W - 64, H - 64],
].forEach(([x1, y1, x2, y2]) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); });
ctx.globalAlpha = 1;

// ============================================================ PAPER FIELD — header
const pad = 66;

ctx.font = font(500, 12, "InstrumentSans"); ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("INTERACTIVE MATHEMATICS  ·  CLASSES 7 & 8", pad, 100);

ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath(); ctx.moveTo(pad, 112); ctx.lineTo(SEAM_X - pad, 112); ctx.stroke();

// ============================================================ PAPER FIELD — brand
// MATHEMATICS (one line, very large)
ctx.font = font(700, 158, "Newsreader"); ctx.fillStyle = FIELD; ctx.textAlign = "left";
ctx.fillText("MATHEMATICS", pad, 312);

// LAB, optically paired, on its own line
ctx.font = font(700, 100, "Newsreader"); ctx.fillStyle = FIELD;
ctx.fillText("LAB", pad, 442);

// hairline after brand
ctx.strokeStyle = FIELD; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.55;
ctx.beginPath(); ctx.moveTo(pad, 482); ctx.lineTo(SEAM_X - pad, 482); ctx.stroke();
ctx.globalAlpha = 1;

// tagline
ctx.font = font(500, 32, "Newsreader"); ctx.fillStyle = FIELD;
ctx.fillText("Explore. Learn. Excel.", pad, 530);

// premise
ctx.font = font(400, 15, "InstrumentSans"); ctx.fillStyle = MUTED;
ctx.fillText("An interactive mathematics learning platform for Classes 7 & 8.", pad, 570);

// ============================================================ PAPER FIELD — notation panel
const noteX = pad;
const noteY = 660;

ctx.font = font(500, 11, "InstrumentSans"); ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("NOTATION", noteX, noteY);
ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath(); ctx.moveTo(noteX, noteY + 6); ctx.lineTo(noteX + 80, noteY + 6); ctx.stroke();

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
equations.forEach((e, i) => {
  ctx.font = font(400, 22, "Newsreader"); ctx.fillStyle = FIELD;
  ctx.fillText(e, noteX, noteY + 44 + i * 40);
});

// notation construction plate: circle / arcs / radius / label
const gcx = noteX + 320;
const gcy = noteY + 160;
ctx.save();
ctx.strokeStyle = FIELD; ctx.lineWidth = 1.1;
ctx.beginPath(); ctx.arc(gcx, gcy, 46, 0, Math.PI * 2); ctx.stroke();
ctx.beginPath(); ctx.arc(gcx, gcy, 30, 0, Math.PI * 1.18); ctx.stroke();
ctx.beginPath(); ctx.moveTo(gcx, gcy); ctx.lineTo(gcx + 46, gcy); ctx.stroke();
ctx.fillStyle = FIELD;
ctx.beginPath(); ctx.arc(gcx, gcy, 2.2, 0, Math.PI * 2); ctx.fill();
ctx.font = font(400, 13, "Newsreader"); ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("r  =  46", gcx + 54, gcy + 4);
ctx.restore();

// ============================================================ FIELD — WHAT’S IN THE LAB
const colX = SEAM_X + 66;
const colW = W - SEAM_X - 132;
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
let fy = whatY + 42;
features.forEach((f) => {
  ctx.save();
  ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(colX, fy + 6, 4.6, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.font = font(400, 21, "InstrumentSans"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
  ctx.fillText(f, colX + 24, fy + 9);
  fy += 46;
});

// ============================================================ geometric study A — right triangle
const gx = colX + 340;
const gy = whatY - 50;
ctx.save();
ctx.strokeStyle = PAPER; ctx.fillStyle = PAPER; ctx.lineWidth = 1.2;
const A = { x: gx + 30, y: gy + 110 };
const B = { x: gx + 104, y: gy + 110 };
const C = { x: gx + 30, y: gy + 20 };
ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(C.x, C.y); ctx.closePath(); ctx.stroke();
ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + 12, A.y); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x, A.y - 12); ctx.stroke();
ctx.beginPath(); ctx.arc(C.x, C.y, 22, -Math.PI / 2, -Math.PI / 2 + 0.9); ctx.stroke();
ctx.font = font(400, 13, "Newsreader"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("∠C = 90°", C.x - 4, C.y + 22);
ctx.fillText("a² + b²  =  c²", gx + 126, gy + 42);
ctx.restore();

// ============================================================ geometric study B — quadratic
const qx = colX;
const qy = gy + 270;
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

// ============================================================ geometric study C — intersecting arcs
const axc = colX + qw + 70;
const ayc = whatY + 240;
ctx.save();
ctx.strokeStyle = PAPER; ctx.lineWidth = 1;
ctx.beginPath(); ctx.arc(axc, ayc, 60, 0, Math.PI * 2); ctx.stroke();
ctx.beginPath(); ctx.arc(axc + 34, ayc - 20, 46, 0, Math.PI * 1.8); ctx.stroke();
ctx.beginPath(); ctx.moveTo(axc, ayc); ctx.lineTo(axc + 60, ayc); ctx.stroke();
ctx.fillStyle = PAPER;
ctx.beginPath(); ctx.arc(axc, ayc, 2.4, 0, Math.PI * 2); ctx.fill();
ctx.font = font(400, 12, "Newsreader"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("intersecting arcs", axc + 80, ayc - 6);
ctx.restore();

// ============================================================ EQUIPMENT strip
const eqY = H - 270;
ctx.font = font(500, 11, "InstrumentSans"); ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("EQUIPMENT", SEAM_X + 66, eqY);
ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath(); ctx.moveTo(SEAM_X + 66, eqY + 7); ctx.lineTo(W - 66, eqY + 7); ctx.stroke();

const equip = [
  ["Number line", "Coordinate grid", "Angle & triangle"],
  ["Ratio & proportion", "Algebraic form", "Geometric construction"],
];
let ey = eqY + 48;
equip.forEach((row) => {
  let ex = SEAM_X + 66;
  row.forEach((k) => {
    ctx.font = font(400, 18, "InstrumentSans"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
    ctx.fillText(k, ex, ey);
    ex += m(k, font(400, 18, "InstrumentSans")).width + 64;
  });
  ey += 36;
});

// ============================================================ faint coordinate plate, lower-right field
const plateX = W - 380;
const plateY = eqY + 96;
const plateW = 300;
const plateH = 220;
ctx.save();
ctx.globalAlpha = 0.26;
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

// ============================================================ call to action
const ctaY = H - 74;
ctx.font = font(700, 30, "InstrumentSans"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("START LEARNING", SEAM_X + 66, ctaY);
const arrowX = SEAM_X + 66 + m("START LEARNING", font(700, 30, "InstrumentSans")).width + 16;
ctx.strokeStyle = PAPER; ctx.lineWidth = 2.6; ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(arrowX, ctaY - 10); ctx.lineTo(arrowX + 16, ctaY + 1); ctx.lineTo(arrowX, ctaY + 22); ctx.stroke();

// base rule
ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.globalAlpha = 0.55;
ctx.beginPath(); ctx.moveTo(SEAM_X + 66, ctaY + 28); ctx.lineTo(W - 66, ctaY + 28); ctx.stroke();
ctx.globalAlpha = 1;

// ============================================================ registration mark
ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.globalAlpha = 0.5;
const rmX = W - 66, rmY = H - 66;
ctx.beginPath(); ctx.arc(rmX, rmY, 8, 0, Math.PI * 2); ctx.stroke();
ctx.beginPath(); ctx.moveTo(rmX - 14, rmY); ctx.lineTo(rmX + 14, rmY); ctx.stroke();
ctx.globalAlpha = 1;

// ============================================================ output
const out = path.resolve(__dirname, "../promotional assests/01-social-poster-swiss.png");
fs.writeFileSync(out, canvas.toBuffer("image/png"));
console.log("Wrote", out, canvas.width, "x", canvas.height);
