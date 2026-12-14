"use strict";
const { createCanvas, loadImage, GlobalFonts } = require("@napi-rs/canvas");
const fs = require("fs");
const path = require("path");

const W = 1080;
const H = 1350;

GlobalFonts.registerFromPath(
  path.resolve(__dirname, "../node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-ext-wght-normal.woff2"),
  "InstrumentSans"
);
GlobalFonts.registerFromPath(
  path.resolve(__dirname, "../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-ext-wght-normal.woff2"),
  "Newsreader"
);

const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d");

// ---- palette ----
const INK = "#0b0b0c";
const PAPER = "#f4f1ea";
const WHITE = "#ffffff";
const RULE = "#d8d3c7";
const MUTED = "#9a958a";
const ACCENT = "#111113";

// ---- helpers ----
const grid = (x, y) => ({ x, y });
const l = (x, y) => ({ x, y });

ctx.textBaseline = "alphabetic";



// ---- background ----
ctx.fillStyle = INK;
ctx.fillRect(0, 0, W, H);

// subtle warm paper band on left third
ctx.save();
ctx.globalAlpha = 0.93;
ctx.fillStyle = PAPER;
ctx.beginPath();
ctx.rect(0, 0, W * 0.34, H);
ctx.fill();
ctx.restore();

// uneven paper grain via faint noise specks (monochrome, restrained)
ctx.save();
ctx.globalAlpha = 0.045;
for (let i = 0; i < 220; i++) {
  const x = Math.random() * W;
  const y = Math.random() * H;
  const r = Math.random() * 2.2 + 0.4;
  ctx.fillStyle = i % 2 === 0 ? PAPER : INK;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
ctx.restore();

// ---- faint mathematical watermark (diagrams) behind, very low contrast ----
ctx.save();
ctx.globalAlpha = 0.05;
ctx.strokeStyle = PAPER;
ctx.lineWidth = 1;
// cartesian grid, faint
const gx0 = W * 0.62;
const gy0 = H * 0.72;
const gw = W * 0.32;
const gh = H * 0.30;
const steps = 8;
for (let i = 0; i <= steps; i++) {
  const x = gx0 + (i / steps) * gw;
  ctx.beginPath();
  ctx.moveTo(x, gy0);
  ctx.lineTo(x, gy0 + gh);
  ctx.stroke();
}
for (let i = 0; i <= steps; i++) {
  const y = gy0 + (i / steps) * gh;
  ctx.beginPath();
  ctx.moveTo(gx0, y);
  ctx.lineTo(gx0 + gw, y);
  ctx.stroke();
}
// quadratic curve
ctx.beginPath();
ctx.strokeStyle = PAPER;
ctx.lineWidth = 1.4;
ctx.moveTo(gx0, gy0 + gh);
for (let i = 0; i <= 120; i++) {
  const t = i / 120;
  const px = gx0 + t * gw;
  const py = gy0 + gh - 0.06 * gh * Math.sin(t * Math.PI) * 1.6 + 0.02 * gh * (t - 0.5);
  if (i === 0) ctx.moveTo(px, py);
  else ctx.lineTo(px, py);
}
ctx.stroke();
// parabola label as part of graphic (tiny)
ctx.fillStyle = PAPER;
ctx.font = "12px Newsreader";
ctx.fillText("y = x² - 1", gx0 + gw + 8, gy0 + gh / 2 + 4);
ctx.restore();

// ---- brand block on paper field ----
const paperX = 0;
const paperW = W * 0.34;
const paperPad = 70;

// top hairline rule
ctx.save();
ctx.strokeStyle = RULE;
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(paperPad, 70);
ctx.lineTo(paperX + paperW - paperPad, 70);
ctx.stroke();
ctx.restore();

// registered trademark / kicker
ctx.save();
ctx.font = "500 12px InstrumentSans";
ctx.fillStyle = MUTED;
ctx.textAlign = "left";
ctx.fillText("INTERACTIVE MATHEMATICS  ·  CLASSES 7 & 8", paperPad, 104);
ctx.restore();

const metrics = (text, font) => {
  ctx.font = font;
  return ctx.measureText(text);
};

// brand: MATHEMATICS / LAB
ctx.save();
ctx.font = "700 226px Newsreader";
ctx.fillStyle = INK;
ctx.textAlign = "left";
ctx.fillText("MATHEMATICS", paperPad, 300);
ctx.font = "700 226px Newsreader";
ctx.fillText("LAB", paperPad, 530);
ctx.restore();

// hairline under brand
ctx.save();
ctx.strokeStyle = INK;
ctx.lineWidth = 2;
ctx.beginPath();
ctx.moveTo(paperPad, 575);
ctx.lineTo(paperX + paperW - paperPad, 575);
ctx.stroke();
ctx.restore();

// tagline
ctx.save();
ctx.font = "500 30px Newsreader";
ctx.fillStyle = INK;
ctx.textAlign = "left";
ctx.fillText("Explore. Learn. Excel.", paperPad, 630);
ctx.restore();

// premise line
ctx.save();
ctx.font = "400 15px InstrumentSans";
ctx.fillStyle = MUTED;
ctx.textAlign = "left";
ctx.fillText("An interactive mathematics learning platform for Classes 7 & 8.", paperPad, 672);
ctx.restore();

// ---- feature column (right field, dark) ----
const darkX = paperX + paperW;
const darkW = W - darkX;
const colX = darkX + 60;
const colTop = 150;
const featureGap = 46;

const features = [
  { icon: "▫", label: "Detailed Lessons and Clear Concepts" },
  { icon: "▫", label: "Interactive Experiments" },
  { icon: "▫", label: "Graphing Calculator" },
  { icon: "▫", label: "Practice Questions and Assessments" },
  { icon: "▫", label: "Track Your Progress" },
];

// small column header
ctx.save();
ctx.font = "500 12px InstrumentSans";
ctx.fillStyle = MUTED;
ctx.textAlign = "left";
ctx.fillText("WHAT’S IN THE LAB", colX, colTop);
ctx.strokeStyle = RULE;
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(colX, colTop + 22);
ctx.lineTo(colX + darkW - 120, colTop + 22);
ctx.stroke();
ctx.restore();

let fy = colTop + 56;
features.forEach((f, i) => {
  // geometric marker
  ctx.save();
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 1.4;
  const mx = colX;
  const my = fy + 4;
  ctx.beginPath();
  ctx.arc(mx + 10, my, 4.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.font = "400 21px InstrumentSans";
  ctx.fillStyle = PAPER;
  ctx.textAlign = "left";
  ctx.fillText(f.label, colX + 26, fy + 6);
  ctx.restore();
  fy += featureGap;
});

// ---- geometric diagram: triangle + adjacent construction ----
const dx = colX + 120;
const dy = colTop - 10;
ctx.save();
ctx.strokeStyle = PAPER;
ctx.fillStyle = PAPER;
ctx.lineWidth = 1.2;
// triangle
const A = { x: dx + 30, y: dy + 90 };
const B = { x: dx + 90, y: dy + 90 };
const C = { x: dx + 30, y: dy - 30 };
ctx.beginPath();
ctx.moveTo(A.x, A.y);
ctx.lineTo(B.x, B.y);
ctx.lineTo(C.x, C.y);
ctx.closePath();
ctx.stroke();
// right-angle marker
ctx.beginPath();
const sz = 10;
ctx.moveTo(A.x, A.y);
ctx.lineTo(A.x + sz, A.y);
ctx.moveTo(A.x, A.y);
ctx.lineTo(A.x, A.y - sz);
ctx.stroke();
// angle arc
ctx.beginPath();
ctx.arc(C.x, C.y, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI / 5);
ctx.stroke();
// label
ctx.font = "12px Newsreader";
ctx.fillStyle = PAPER;
ctx.textAlign = "left";
ctx.fillText("∠C = 90°", C.x - 2, C.y + 16);
ctx.fillText("a² + b² = c²", dx + 100, dy + 30);
ctx.restore();

// ---- mathematical notation panel on paper field (bottom left) ----
const noteX = paperPad;
const noteY = 760;
ctx.save();
ctx.font = "500 11px InstrumentSans";
ctx.fillStyle = MUTED;
ctx.textAlign = "left";
ctx.fillText("NOTATION", noteX, noteY);
ctx.strokeStyle = RULE;
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(noteX, noteY + 6);
ctx.lineTo(noteX + 70, noteY + 6);
ctx.stroke();
ctx.restore();

const equations = [
  { y: noteY + 40, str: "x + 2 = 5  →  x = 3" },
  { y: noteY + 78, str: "2 : 3  =  4 : 6" },
  { y: noteY + 116, str: "−3/4 + 1/2  =  −1/4" },
  { y: noteY + 154, str: "| a − b |  =  5" },
  { y: noteY + 192, str: "(a + b)²  =  a² + 2ab + b²" },
];

equations.forEach((e) => {
  ctx.save();
  ctx.font = "400 22px Newsreader";
  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.fillText(e.str, noteX, e.y);
  ctx.restore();
});

// subscript/superscript mark
ctx.save();
ctx.font = "400 14px Newsreader";
ctx.fillStyle = MUTED;
ctx.textAlign = "left";
ctx.fillText("x² + 3x + 2  =  0", noteX, noteY + 250);
ctx.fillText("200 × 1.05³  ≈  231.5", noteX, noteY + 288);
ctx.fillText("2⁸  >  2³", noteX, noteY + 326);
ctx.restore();

// small geometric circle + arcs
ctx.save();
ctx.strokeStyle = INK;
ctx.lineWidth = 1.1;
const cx = noteX + 340;
const cy = noteY + 60;
ctx.beginPath();
ctx.arc(cx, cy, 48, 0, Math.PI * 2);
ctx.stroke();
ctx.beginPath();
ctx.arc(cx, cy, 30, 0, Math.PI * 1.2);
ctx.stroke();
// radius line
ctx.beginPath();
ctx.moveTo(cx, cy);
ctx.lineTo(cx + 48, cy);
ctx.stroke();
// dot at center
ctx.fillStyle = INK;
ctx.beginPath();
ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
ctx.fill();
ctx.restore();

// ---- dividing vertical hairline between fields ----
ctx.save();
ctx.strokeStyle = RULE;
ctx.lineWidth = 1;
ctx.globalAlpha = 0.5;
ctx.beginPath();
ctx.moveTo(paperX + paperW, 60);
ctx.lineTo(paperX + paperW, H - 60);
ctx.stroke();
ctx.restore();

// ---- bottom feature strip on dark field (geometry ref strip) ----
const stripY = H - 260;
ctx.save();
ctx.font = "500 11px InstrumentSans";
ctx.fillStyle = MUTED;
ctx.textAlign = "left";
ctx.fillText("EQUIPMENT", darkX + 60, stripY);
ctx.strokeStyle = RULE;
ctx.lineWidth = 1;
ctx.beginPath();
ctx.moveTo(darkX + 60, stripY + 6);
ctx.lineTo(W - 60, stripY + 6);
ctx.stroke();
ctx.restore();

const equip = [
  "Number line",
  "Coordinate grid",
  "Angle & triangle",
  "Ratio & proportion",
  "Algebraic form",
  "Geometric construction",
];
let ex = darkX + 60;
let ey = stripY + 44;
equip.forEach((k, i) => {
  if (i === 3) { ex = darkX + 60; ey += 36; }
  ctx.save();
  ctx.font = "400 18px InstrumentSans";
ctx.fillStyle = PAPER;
ctx.textAlign = "left";
ctx.fillText(k, ex, ey);
ctx.restore();
  ex += metrics(k, "400 18px InstrumentSans").width + 56;
});

// small grid diagram next to equipment
const gdx = darkX + 60;
const gdy = stripY + 170;
ctx.save();
ctx.strokeStyle = PAPER;
ctx.lineWidth = 1;
for (let i = 0; i < 4; i++) {
  const x = gdx + i * 38;
  ctx.beginPath();
  ctx.moveTo(x, gdy);
  ctx.lineTo(x, gdy + 150);
  ctx.stroke();
}
for (let j = 0; j < 8; j++) {
  const y = gdy + j * (150 / 8);
  ctx.beginPath();
  ctx.moveTo(gdx, y);
  ctx.lineTo(gdx + 152, y);
  ctx.stroke();
}
// plotted line: y = 0.4 x + 0.2 (normalized)
ctx.beginPath();
ctx.strokeStyle = PAPER;
ctx.lineWidth = 1.6;
ctx.moveTo(gdx, gdy + 150);
for (let i = 0; i <= 120; i++) {
  const t = i / 120;
  const px = gdx + t * 152;
  const py = gdy + 150 - (0.4 * t + 0.2) * 150;
  if (i === 0) ctx.moveTo(px, py);
  else ctx.lineTo(px, py);
}
ctx.stroke();
ctx.font = "12px Newsreader";
ctx.fillStyle = PAPER;
ctx.fillText("y = 0.4x + 0.2", gdx + 12, gdy - 8);
ctx.restore();

// ---- call to action ----
ctx.save();
const ctaY = H - 80;
ctx.font = "700 30px InstrumentSans";
ctx.fillStyle = PAPER;
ctx.textAlign = "left";
ctx.fillText("START LEARNING", darkX + 60, ctaY);
// arrow
ctx.strokeStyle = PAPER;
ctx.lineWidth = 2.4;
const ax = darkX + 60 + metrics("START LEARNING", "700 30px InstrumentSans").width + 16;
const ay = ctaY - 11;
ctx.beginPath();
ctx.moveTo(ax, ay);
ctx.lineTo(ax + 16, ay + 11);
ctx.lineTo(ax, ay + 22);
ctx.stroke();
// rule under CTA
ctx.strokeStyle = MUTED;
ctx.lineWidth = 1;
ctx.globalAlpha = 0.5;
ctx.beginPath();
ctx.moveTo(darkX + 60, ctaY + 26);
ctx.lineTo(W - 60, ctaY + 26);
ctx.stroke();
ctx.restore();

// ---- bottom right registration mark (Swiss) ----
ctx.save();
ctx.strokeStyle = MUTED;
ctx.lineWidth = 1;
ctx.globalAlpha = 0.4;
const rm = W - 60;
const rmy = H - 60;
ctx.beginPath();
ctx.arc(rm, rmy, 8, 0, Math.PI * 2);
ctx.stroke();
ctx.beginPath();
ctx.moveTo(rm - 14, rmy);
ctx.lineTo(rm + 14, rmy);
ctx.stroke();
ctx.restore();

// ---- save ----
const outPath = path.resolve(__dirname, "../promotional assests/01-social-poster-swiss.png");
const buf = canvas.toBuffer("image/png");
fs.writeFileSync(outPath, buf);
console.log("Wrote", outPath, "size", canvas.width, "x", canvas.height);
