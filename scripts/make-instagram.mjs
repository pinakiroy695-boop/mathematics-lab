/**
 * Composes the Instagram posts.
 *
 * Each post is a 1080×1080 PNG: a chalk drawing from the site, screened onto
 * near-black paper, with real type set on top. Type is drawn here rather than
 * generated, because generated lettering is the first thing that reads as AI.
 *
 * Run: node scripts/make-instagram.mjs
 * Source art: marketing/source/*.jpg
 * Output: marketing/instagram/NN-slug.png
 */

import { mkdirSync, existsSync } from 'node:fs';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';

GlobalFonts.registerFromPath('C:/Windows/Fonts/georgia.ttf', 'Post Serif');
GlobalFonts.registerFromPath('C:/Windows/Fonts/georgiai.ttf', 'Post Serif Italic');
GlobalFonts.registerFromPath('C:/Windows/Fonts/consola.ttf', 'Post Mono');
GlobalFonts.registerFromPath('C:/Windows/Fonts/segoeui.ttf', 'Post Sans');

const SIZE = 1080;
const PAD = 88;
const INK = '#fafafa';
const MUTED = '#a3a3a3';
const DIM = '#8a8a8a';

/** Posts, in feed order. */
const POSTS = [
  {
    slug: '01-numbers-come-alive',
    art: 'src/assets/bulb.png',
    artBox: { x: 520, y: 90, w: 470, h: 705, alpha: 0.62, rotate: -1 },
    align: 'left',
    lines: [
      { text: 'Numbers', italic: false },
      { text: 'come alive.', italic: true },
    ],
    note: ['Twelve modules and nineteen experiments,', 'for Class 7 and Class 8.'],
  },
  {
    slug: '02-drag-a-point',
    art: 'marketing/source/02-triangle.jpg',
    artBox: { x: 470, y: 120, w: 640, h: 640, alpha: 0.58, rotate: -1 },
    align: 'left',
    lines: [
      { text: 'Drag a point.', italic: false },
      { text: 'The proof follows.', italic: true },
    ],
    note: ['Geometry board. Every object keeps', 'its definition. Class 8.'],
  },
  {
    slug: '03-the-curve-answers',
    art: 'marketing/source/03-parabola.jpg',
    artBox: { x: 360, y: 90, w: 660, h: 660, alpha: 0.52, rotate: 1 },
    align: 'left',
    lines: [
      { text: 'Change the number.', italic: false },
      { text: 'The curve answers.', italic: true },
    ],
    note: ['Graphing calculator. Curves, tables', 'and analysis, worked out live. Class 8.'],
  },
  {
    slug: '04-a-net-folds',
    art: 'marketing/source/04-solids.jpg',
    artBox: { x: 30, y: 80, w: 470, h: 470, alpha: 0.5, rotate: 0 },
    align: 'left',
    lines: [
      { text: 'A net folds.', italic: false },
      { text: 'A slice shows', italic: true },
      { text: 'the shape.', italic: true },
    ],
    note: ['Mensuration. See where the formulas', 'come from. Class 8.'],
  },
  {
    slug: '05-six-questions',
    art: 'marketing/source/05-number-line.jpg',
    artBox: { x: 450, y: 430, w: 660, h: 660, alpha: 0.5, rotate: -1 },
    align: 'left',
    top: true,
    lines: [
      { text: 'Six questions.', italic: false },
      { text: 'Then it counts.', italic: true },
    ],
    note: ['A topic is complete at six submitted', 'questions and 70% accuracy.'],
  },
];

function monoLabel(ctx, text, x, y, spacing = 3.4, size = 21, color = DIM) {
  ctx.save();
  ctx.font = `${size}px "Post Mono"`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  let cursor = x;
  for (const char of text) {
    ctx.fillText(char, cursor, y);
    cursor += ctx.measureText(char).width + spacing;
  }
  ctx.restore();
}

function monoWidth(ctx, text, spacing = 3.4, size = 21) {
  ctx.save();
  ctx.font = `${size}px "Post Mono"`;
  let width = 0;
  for (const char of text) width += ctx.measureText(char).width + spacing;
  ctx.restore();
  return width;
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function grain(ctx) {
  const tile = createCanvas(220, 220);
  const tctx = tile.getContext('2d');
  const data = tctx.createImageData(220, 220);
  for (let i = 0; i < data.data.length; i += 4) {
    const value = Math.random() * 255;
    data.data[i] = value;
    data.data[i + 1] = value;
    data.data[i + 2] = value;
    data.data[i + 3] = 14;
  }
  tctx.putImageData(data, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.restore();
}

async function compose(post) {
  const canvas = createCanvas(SIZE, SIZE);
  const ctx = canvas.getContext('2d');

  // Paper.
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, SIZE, SIZE);
  const vignette = ctx.createRadialGradient(SIZE * 0.62, SIZE * 0.34, SIZE * 0.1, SIZE * 0.5, SIZE * 0.5, SIZE * 0.86);
  vignette.addColorStop(0, 'rgba(60,60,60,0.30)');
  vignette.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Chalk art. `screen` drops the black paper and keeps the chalk; a
  // transparent PNG (the site's bulb) needs no such trick but gets it anyway.
  const image = await loadImage(post.art);
  const { x, y, w, h, alpha, rotate } = post.artBox;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = alpha;
  ctx.filter = 'grayscale(1) contrast(1.08)';
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate((rotate * Math.PI) / 180);
  ctx.drawImage(image, -w / 2, -h / 2, w, h);
  ctx.restore();

  // Header rule and labels.
  ctx.strokeStyle = 'rgba(250,250,250,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD, 150.5);
  ctx.lineTo(SIZE - PAD, 150.5);
  ctx.stroke();

  monoLabel(ctx, 'MATHEMATICS LAB', PAD, 116);
  const flag = 'CLASS 7 · 8';
  monoLabel(ctx, flag, SIZE - PAD - monoWidth(ctx, flag), 116);

  // Headline block.
  const isRight = post.align === 'right';
  const anchorX = isRight ? SIZE - PAD : PAD;
  ctx.textAlign = isRight ? 'right' : 'left';

  const headSize = 102;
  const headLead = 96;
  const blockHeight = post.lines.length * headLead;
  const noteSize = 26;
  const noteLead = 40;
  const noteCount = post.note.length;

  let baseline = post.top
    ? 150 + 96 + headLead
    : SIZE - PAD - 96 - noteCount * noteLead - 52 - (blockHeight - headLead);

  for (const line of post.lines) {
    ctx.font = `${line.italic ? 'italic ' : ''}${headSize}px "Post Serif"`;
    ctx.fillStyle = INK;
    ctx.fillText(line.text, anchorX, baseline);
    baseline += headLead;
  }

  // Note.
  ctx.font = `${noteSize}px "Post Sans"`;
  ctx.fillStyle = MUTED;
  let noteY = post.top
    ? 150 + 96 + blockHeight + 66
    : SIZE - PAD - 96 - noteCount * noteLead + noteLead - 14;
  for (const line of post.note) {
    ctx.fillText(line, anchorX, noteY);
    noteY += noteLead;
  }

  // Footer mark, tiny.
  monoLabel(ctx, 'CALCULATED IN YOUR BROWSER', PAD, SIZE - PAD + 6, 3, 18, 'rgba(163,163,163,0.6)');

  grain(ctx);

  const outDir = 'marketing/instagram';
  mkdirSync(outDir, { recursive: true });
  const out = `${outDir}/${post.slug}.png`;
  const { writeFileSync } = await import('node:fs');
  writeFileSync(out, await canvas.encode('png'));

  // A smaller copy, for quick review.
  const preview = createCanvas(720, 720);
  preview.getContext('2d').drawImage(canvas, 0, 0, 720, 720);
  mkdirSync('marketing/preview', { recursive: true });
  writeFileSync(`marketing/preview/${post.slug}.jpg`, await preview.encode('jpeg', 88));
  return out;
}

const made = [];
for (const post of POSTS) {
  if (!existsSync(post.art)) {
    console.log(`skip ${post.slug}: missing ${post.art}`);
    continue;
  }
  made.push(await compose(post));
}
console.log(made.join('\n'));
