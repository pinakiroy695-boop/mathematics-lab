const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('canvas');

async function main() {
  const [htmlPath, outPath] = process.argv.slice(2);
  if (!htmlPath || !outPath) {
    console.error('usage: node poster-render.js <html> <png>');
    process.exit(1);
  }

  const html = fs.readFileSync(htmlPath, 'utf8');
  const W = 1200;
  const H = 1600;

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  // Palette
  ctx.fillStyle = '#0b0b0b';
  ctx.fillRect(0, 0, W, H);

  // Very faint field grain
  ctx.save();
  ctx.globalAlpha = 0.06;
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const r = 1 + Math.random() * 2.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#000000';
    ctx.fill();
  }
  ctx.restore();

  // Card
  const cardW = 620;
  const cardH = 320;
  const cardX = Math.round((W - cardW) / 2);
  const cardY = Math.round((H - cardH) / 2) - 20;

  // Card shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 30;
  roundedRectPath(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  // Card body
  ctx.save();
  ctx.shadowColor = 'transparent';
  roundedRectPath(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fillStyle = '#fbfbfb';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Inner thin frame
  ctx.save();
  const inset = 14;
  roundedRectPath(ctx,
    cardX + inset,
    cardY + inset,
    cardW - inset * 2,
    cardH - inset * 2,
    10
  );
  ctx.strokeStyle = 'rgba(179,179,179,0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Decorative mark: small set of horizontal ticks on the left
  ctx.save();
  const markX = cardX + 48;
  const markY = cardY + 60;
  for (let i = 0; i < 18; i++) {
    const y = markY + i * 12;
    const w = 40 + (i % 3) * 20;
    ctx.beginPath();
    ctx.moveTo(markX, y);
    ctx.lineTo(markX + w, y);
    ctx.strokeStyle = i % 5 === 0 ? '#b3b3b3' : '#e7e7e7';
    ctx.globalAlpha = i % 2 === 0 ? 1 : 0.5;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Kicker label
  ctx.save();
  const phraseLine = html.match(/class="kicker">([^<]*)<\/div>/);
  let kicker = '';
  if (phraseLine) kicker = phraseLine[1].trim();

  ctx.fillStyle = '#b3b3b3';
  ctx.font = '500 13px "Instrument Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  if (kicker) {
    ctx.fillText(kicker.toUpperCase(), cardX + 48, cardY + 34);
  }
  ctx.restore();

  // Main phrase
  ctx.save();
  const phraseMatch = html.match(/class="phrase">([^<]*)<\/div>/);
  let phrase = '';
  if (phraseMatch) phrase = phraseMatch[1].trim();

  if (phrase) {
    const fontSize = phrase.length > 26 ? 52 : 66;
    ctx.font = `600 ${fontSize}px "Newsreader", serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#111111';
    wrapText(ctx, phrase, cardX + 48, cardY + 86, cardW - 96, fontSize * 1.08);
  }
  ctx.restore();

  // Bottom hairline label
  ctx.save();
  const edgeMatch = html.match(/class="edge"/);
  if (edgeMatch) {
    ctx.strokeStyle = '#d8d8d8';
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cardX + 48, cardY + cardH - 22);
    ctx.lineTo(cardX + cardW - 48, cardY + cardH - 22);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#b3b3b3';
    ctx.font = '500 11px "Instrument Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Mathematics Lab · Class 7 & 8', cardX + 48, cardY + cardH - 16);
  }
  ctx.restore();

  const buf = canvas.toBuffer('image/png');
  fs.writeFileSync(outPath, buf);
  console.log('wrote', outPath, W, H);
}

function roundedRectPath(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (let i = 0; i < words.length; i++) {
    const test = line + words[i] + ' ';
    const m = ctx.measureText(test);
    if (m.width > maxW && line !== '') {
      ctx.fillText(line.trim(), x, yy);
      line = words[i] + ' ';
      yy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line.trim(), x, yy);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
