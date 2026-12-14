"use strict";
const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");
const fs = require("fs");
const path = require("path");

// ---- canvas / palette ----
const W = 1080;
const H = 1350;

const INK      = "#f6f3ec";  // paper white, warm
const PAPER    = "#f6f3ec";
const INK_FIELD= "#0c0c0e";  // near-black field
const FIELD    = "#0c0c0e";
const RULE     = "#b8b3a4";
const MUTED    = "#7c776a";
const DEEP     = "#1b2024";

const FONT_SANS   = path.resolve(__dirname, "../node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-ext-wght-normal.woff2");
const FONT_SERIF  = path.resolve(__dirname, "../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-ext-wght-normal.woff2");

GlobalFonts.registerFromPath(FONT_SANS,  "InstrumentSans");
GlobalFonts.registerFromPath(FONT_SERIF, "Newsreader");

const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d");

const m = (text, font) => { ctx.font = font; return ctx.measureText(text); };
const font = (w, s, fam) => `${w} ${s}px ${fam}`;

// ---------------------------------------------------------------- geometry helpers
const gridLines = (x, y, w, h, cols, rows, stroke, lw) => {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  for (let i = 0; i <= cols; i++) {
    const px = x + (i / cols) * w;
    ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    const py = y + (j / rows) * h;
    ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke();
  }
};

const curve = (pts, stroke, lw, dash) => {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.stroke();
  ctx.setLineDash([]);
};

// ---------------------------------------------------------------- notes palette
// paper side: warm white field on the LEFT
// dark side: near-black field on the RIGHT
// seam: a precise vertical rule at x = 352

const PAPER_W = 352;
const SEAM_X  = PAPER_W;

// background: paper (left) first, then dark field (right) over whole canvas
ctx.fillStyle = PAPER;
ctx.fillRect(0, 0, W, H);
ctx.fillStyle = FIELD;
ctx.fillRect(SEAM_X, 0, W - SEAM_X, H);

// paper grain — restrained, warm
ctx.save();
ctx.globalAlpha = 0.05;
for (let i = 0; i < 900; i++) {
  const x = Math.random() * PAPER_W;
  const y = Math.random() * H;
  const r = Math.random() * 1.4 + 0.2;
  ctx.fillStyle = Math.random() > 0.5 ? FIELD : PAPER;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
ctx.restore();

// field texture: faint radial vignette three stops, monochrome
ctx.save();
const grad = ctx.createRadialGradient(W * 0.78, H * 0.42, 40, W * 0.78, H * 0.42, W * 0.7);
grad.addColorStop(0, "rgba(28,32,38,0)");
grad.addColorStop(0.6, "rgba(28,32,38,0)");
grad.addColorStop(1, "rgba(247,245,240,0.06)");
ctx.fillStyle = grad;
ctx.globalCompositeOperation = "source-atop";
ctx.fillRect(SEAM_X, 0, W - SEAM_X, H);
ctx.restore();

// ---------------------------------------------------------------- seam rule
ctx.strokeStyle = RULE;
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(SEAM_X, 60);
ctx.lineTo(SEAM_X, H - 60);
ctx.stroke();

// ---------------------------------------------------------------- PAPER FIELD — top channel
const pad = 64;
const lead = 52;

// top kicker
ctx.font = font(500, 12, "InstrumentSans");
ctx.fillStyle = MUTED;
ctx.textAlign = "left";
ctx.fillText("INTERACTIVE MATHEMATICS  ·  CLASSES 7 & 8", pad, 96);
ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(pad, 108); ctx.lineTo(SEAM_X - pad, 108); ctx.stroke();

// brand wordmark: MATHEMATICS / LAB
// "MATHEMATICS" as a single oversized serif line
ctx.font = font(700, 150, "Newsreader");
ctx.fillStyle = FIELD;
ctx.textAlign = "left";
ctx.fillText("MATHEMATICS", pad, 300);

// "LAB" — smaller, displaced, optically balanced
ctx.font = font(700, 96, "Newsreader");
ctx.fillStyle = FIELD;
ctx.fillText("LAB", pad, 430);

// vertical divider within paper field after LAB (hairline)
ctx.strokeStyle = FIELD; ctx.lineWidth = 1.2;
ctx.globalAlpha = 0.55;
ctx.beginPath();
ctx.moveTo(pad, 470); ctx.lineTo(SEAM_X - pad, 470); ctx.stroke();
ctx.globalAlpha = 1;

// tagline
ctx.font = font(500, 30, "Newsreader");
ctx.fillStyle = FIELD;
ctx.fillText("Explore. Learn. Excel.", pad, 520);

// premise sentence
ctx.font = font(400, 15, "InstrumentSans");
ctx.fillStyle = MUTED;
ctx.fillText("An interactive mathematics learning platform for Classes 7 & 8.", pad, 560);

// ---------------------------------------------------------------- PAPER FIELD — notation panel
const noteX = pad;
const noteY = 640;

ctx.font = font(500, 11, "InstrumentSans");
ctx.fillStyle = MUTED;
ctx.fillText("NOTATION", noteX, noteY);
ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(noteX, noteY + 6); ctx.lineTo(noteX + 78, noteY + 6); ctx.stroke();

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
  ctx.font = font(400, 22, "Newsreader");
  ctx.fillStyle = FIELD;
  ctx.fillText(e, noteX, noteY + 44 + i * 40);
});

// notation graphic: circle + arcs + radius + label (Swiss construction plate)
const gcx = noteX + 300;
const gcy = noteY + 150;
ctx.save();
ctx.strokeStyle = FIELD; ctx.lineWidth = 1.1;
ctx.beginPath(); ctx.arc(gcx, gcy, 46, 0, Math.PI * 2); ctx.stroke();
ctx.beginPath(); ctx.arc(gcx, gcy, 30, 0, Math.PI * 1.15); ctx.stroke();
ctx.beginPath(); ctx.moveTo(gcx, gcy); ctx.lineTo(gcx + 46, gcy); ctx.stroke();
ctx.fillStyle = FIELD;
ctx.beginPath(); ctx.arc(gcx, gcy, 2.2, 0, Math.PI * 2); ctx.fill();
ctx.font = font(400, 13, "Newsreader");
ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("r  =  46", gcx + 54, gcy + 4);
ctx.restore();

// ---------------------------------------------------------------- FIELD — right panel structure
const DARK_X = SEAM_X;
const DARK_W = W - DARK_X;
const colX = DARK_X + 64;
const colW = DARK_W - 128;

// WHAT'S IN THE LAB
const whatY = 150;
ctx.font = font(500, 12, "InstrumentSans");
ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("WHAT’S IN THE LAB", colX, whatY);
ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(colX, whatY + 7); ctx.lineTo(colX + colW, whatY + 7); ctx.stroke();

// feature list (bulleted, left aligned, generous rhythm)
const features = [
  "Detailed Lessons and Clear Concepts",
  "Interactive Experiments",
  "Graphing Calculator",
  "Practice Questions and Assessments",
  "Track Your Progress",
];
let fy = whatY + 40;
features.forEach((f) => {
  // bullet: precise circle
  ctx.save();
  ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(colX, fy + 5, 4.5, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.font = font(400, 21, "InstrumentSans");
  ctx.fillStyle = PAPER; ctx.textAlign = "left";
  ctx.fillText(f, colX + 24, fy + 8);
  fy += 46;
});

// ---------------------------------------------------------------- geometric study 1 — right triangle + Pythagoras
const gx = colX + 320;
const gy = whatY - 60;
ctx.save();
ctx.strokeStyle = PAPER; ctx.fillStyle = PAPER; ctx.lineWidth = 1.2;
const A = { x: gx + 30, y: gy + 110 };
const B = { x: gx + 100, y: gy + 110 };
const C = { x: gx + 30, y: gy + 20 };
ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(C.x, C.y); ctx.closePath(); ctx.stroke();
// right-angle square
ctx.beginPath();
ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + 12, A.y); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x, A.y - 12); ctx.stroke();
// angle arc at C
ctx.beginPath(); ctx.arc(C.x, C.y, 22, -Math.PI / 2, -Math.PI / 2 + 0.9); ctx.stroke();
// labels
ctx.font = font(400, 13, "Newsreader"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("∠C = 90°", C.x - 4, C.y + 20);
ctx.fillText("a² + b²  =  c²", gx + 120, gy + 40);
ctx.restore();

// ---------------------------------------------------------------- geometric study 2 — quadratic + axes
const qx = colX;
const qy = gy + 270;
const qw = 280;
const qh = 200;
// axes
ctx.strokeStyle = PAPER; ctx.lineWidth = 1;
ctx.beginPath(); ctx.moveTo(qx, qy + qh); ctx.lineTo(qx + qw, qy + qh); ctx.stroke();
ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(qx, qy + qh); ctx.stroke();
// parabola y = 0.3 x^2 - 0.25 (normalised)
ctx.strokeStyle = PAPER; ctx.lineWidth = 1.4; ctx.beginPath();
for (let i = 0; i <= 120; i++) {
  const t = i / 120;
  const px = qx + t * qw;
  const py = qy + qh - (0.3 * t * t - 0.25) * qh;
  if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
}
ctx.stroke();
// label
ctx.font = font(400, 12, "Newsreader"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("y = 0.3x² − 0.25", qx + qw + 8, qy + qh / 2 + 4);

// ---------------------------------------------------------------- geometric study 3 — intersecting arcs (construction)
const axc = colX + qw + 60;
const ayc = whatY + 240;
ctx.save();
ctx.strokeStyle = PAPER; ctx.lineWidth = 1;
ctx.beginPath(); ctx.arc(axc, ayc, 60, 0, Math.PI * 2); ctx.stroke();
ctx.beginPath(); ctx.arc(axc + 34, ayc - 20, 46, 0, Math.PI * 1.8, false); ctx.stroke();
ctx.beginPath(); ctx.moveTo(axc, ayc); ctx.lineTo(axc + 60, ayc); ctx.stroke();
ctx.fillStyle = PAPER;
ctx.beginPath(); ctx.arc(axc, ayc, 2.4, 0, Math.PI * 2); ctx.fill();
ctx.font = font(400, 12, "Newsreader"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("intersecting arcs", axc + 78, ayc - 6);
ctx.restore();

// ---------------------------------------------------------------- EQUIPMENT strip
const eqY = H - 280;
ctx.font = font(500, 11, "InstrumentSans"); ctx.fillStyle = MUTED; ctx.textAlign = "left";
ctx.fillText("EQUIPMENT", DARK_X + 64, eqY);
ctx.strokeStyle = RULE; ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(DARK_X + 64, eqY + 7); ctx.lineTo(W - 64, eqY + 7); ctx.stroke();

const equip = [
  ["Number line", "Coordinate grid", "Angle & triangle"],
  ["Ratio & proportion", "Algebraic form", "Geometric construction"],
];
let ex = DARK_X + 64;
let ey = eqY + 46;
equip.forEach((row, ri) => {
  ex = DARK_X + 64;
  row.forEach((k) => {
    ctx.font = font(400, 18, "InstrumentSans"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
    ctx.fillText(k, ex, ey);
    ex += m(k, font(400, 18, "InstrumentSans")).width + 60;
  });
  ey += 36;
});

// ---------------------------------------------------------------- faint coordinate plate on the field, lower-right
const plateX = W - 360;
const plateY = eqY + 90;
const plateW = 300;
const plateH = 220;
ctx.save();
ctx.globalAlpha = 0.28;
gridLines(plateX, plateY, plateW, plateH, 6, 6, PAPER, 0.8);
ctx.globalAlpha = 1;
ctx.strokeStyle = PAPER; ctx.lineWidth = 1.4;
ctx.beginPath();
ctx.moveTo(plateX, plateY + plateH);
for (let i = 0; i <= 120; i++) {
  const t = i / 120;
  const px = plateX + t * plateW;
  const py = plateY + plateH - (0.45 * t + 0.12) * plateH;
  if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
}
ctx.stroke();
ctx.font = font(400, 12, "Newsreader"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("y = 0.45x + 0.12", plateX + plateW + 8, plateY + plateH / 2 + 4);
ctx.restore();

// ---------------------------------------------------------------- call to action
const ctaY = H - 76;
ctx.font = font(700, 30, "InstrumentSans"); ctx.fillStyle = PAPER; ctx.textAlign = "left";
ctx.fillText("START LEARNING", DARK_X + 64, ctaY);
const arrowX = DARK_X + 64 + m("START LEARNING", font(700, 30, "InstrumentSans")).width + 16;
ctx.strokeStyle = PAPER; ctx.lineWidth = 2.4; ctx.lineCap = "round";
ctx.beginPath();
ctx.moveTo(arrowX, ctaY - 10); ctx.lineTo(arrowX + 16, ctaY + 1); ctx.lineTo(arrowX, ctaY + 22); ctx.stroke();
// base rule
ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.globalAlpha = 0.55;
ctx.beginPath();
ctx.moveTo(DARK_X + 64, ctaY + 26); ctx.lineTo(W - 64, ctaY + 26); ctx.stroke();
ctx.globalAlpha = 1;

// ---------------------------------------------------------------- registration mark (bottom-right)
ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.globalAlpha = 0.45;
const rmX = W - 64, rmY = H - 64;
ctx.beginPath(); ctx.arc(rmX, rmY, 8, 0, Math.PI * 2); ctx.stroke();
ctx.beginPath(); ctx.moveTo(rmX - 14, rmY); ctx.lineTo(rmX + 14, rmY); ctx.stroke();
ctx.globalAlpha = 1;

// ---------------------------------------------------------------- safe crop marks (subtle, Swiss)
ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.globalAlpha = 0.3;
[
  [64, 64, 64, 78],
  [64, 64, 78, 64],
  [W - 64, 64, W - 64, 78],
  [W - 78, 64, W - 64, 64],
  [64, H - 64, 64, H - 78],
  [64, H - 78, 64, H - 64],
  [W - 64, H - 64, W - 64, H - 78],
  [W - 78, H - 64, W - 64, H - 64],
].forEach(([x1, y1, x2, y2]) => {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
});
ctx.globalAlpha = 1;

// ---------------------------------------------------------------- output
const out = path.resolve(__dirname, "../promotional assests/01-social-poster-swiss.png");
fs.writeFileSync(out, canvas.toBuffer("image/png"));
console.log("Wrote", out, canvas.width, "x", canvas.height);
