// 결과 공유: 텍스트 복사, 판결문 이미지(캔버스) 만들기, 저장/공유
import { buildAvatarSvg } from './avatar.js';
import { PLAYER_COLORS, MOODS } from './constants.js';

export function resultText({ config, fighters, script }) {
  const v = script.verdict;
  const W = fighters[v.winner];
  const L = fighters[v.loser];
  const mvp = fighters[v.mvpQuote.speaker];
  const mood = MOODS.find((m) => m.id === config.mood)?.label ?? '';
  const lines = [
    '⚖️ 싸움의 신 · 최종 판결',
    `안건: ${config.topic}${mood ? ` (${mood})` : ''}`,
    '',
    `🏆 승리: ${W.name} "${W.title}"`,
    `💀 패배: ${L.name} "${L.title}"`,
  ];
  if (fighters.length > 2) {
    lines.push('', '순위: ' + v.ranking.map((i, r) => `${r + 1}위 ${fighters[i].name}`).join(' · '));
  }
  lines.push(
    '',
    `📜 판결 이유: ${v.reason}`,
    '',
    `🔥 오늘의 명대사: "${v.mvpQuote.line}" (${mvp.name})`,
    '',
    `🎯 벌칙: ${v.penalties[0]}`,
    '',
    `심판: ${v.judgeComment}`,
  );
  return lines.join('\n');
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function svgImage(svg) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

function wrap(ctx, text, maxWidth) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const ch of para) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line);
        line = ch === ' ' ? '' : ch;
      } else line = test;
    }
    out.push(line);
  }
  return out;
}

function drawLines(ctx, lines, x, y, lh, max = 99) {
  const shown = lines.slice(0, max);
  if (lines.length > max) shown[max - 1] = shown[max - 1].slice(0, -1) + '…';
  shown.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return y + shown.length * lh;
}

export async function renderResultImage({ config, fighters, script }) {
  const v = script.verdict;
  const W = fighters[v.winner];
  const L = fighters[v.loser];
  const wc = PLAYER_COLORS[v.winner].main;
  const lc = PLAYER_COLORS[v.loser].main;
  const display = '"Black Han Sans", "Noto Sans KR", sans-serif';
  const sans = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
  try {
    await Promise.all([document.fonts.load(`80px ${display}`), document.fonts.load(`700 30px ${sans}`), document.fonts.load(`400 30px ${sans}`)]);
  } catch {
    /* 기본 글꼴로 그려요 */
  }

  const Wd = 1080;
  const Ht = 1350;
  const c = document.createElement('canvas');
  c.width = Wd;
  c.height = Ht;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#120f18';
  ctx.fillRect(0, 0, Wd, Ht);
  // 승자 색 사선 띠
  ctx.fillStyle = wc;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Wd, 0);
  ctx.lineTo(Wd, 330);
  ctx.lineTo(0, 470);
  ctx.closePath();
  ctx.fill();
  // 점묘 무늬
  ctx.fillStyle = 'rgba(0,0,0,.12)';
  for (let y = 10; y < 460; y += 22) for (let x = 10; x < Wd; x += 22) {
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textBaseline = 'top';
  ctx.fillStyle = '#120f18';
  ctx.font = `44px ${display}`;
  ctx.fillText('싸움의 신 · 최종 판결', 60, 56);
  ctx.font = `700 30px ${sans}`;
  const topicLines = wrap(ctx, `안건: ${config.topic}`, 600);
  drawLines(ctx, topicLines, 60, 122, 42, 3);

  // 승자 아바타
  const wImg = await svgImage(buildAvatarSvg(W.look, { state: 'win', flip: true, color: wc }));
  ctx.drawImage(wImg, 640, 60, 400, 423);

  ctx.font = `120px ${display}`;
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#120f18';
  ctx.lineJoin = 'round';
  ctx.strokeText('WINNER', 60, 300);
  ctx.fillStyle = '#ffd400';
  ctx.fillText('WINNER', 60, 300);

  let y = 500;
  ctx.fillStyle = '#fff';
  ctx.font = `76px ${display}`;
  ctx.fillText(W.name, 60, y);
  ctx.font = `700 34px ${sans}`;
  ctx.fillStyle = wc;
  ctx.fillText(`"${W.title}"`, 60, y + 92);

  // 패자 미니 카드
  const lImg = await svgImage(buildAvatarSvg(L.look, { state: 'lose', color: lc }));
  ctx.save();
  if ('filter' in ctx) ctx.filter = 'grayscale(1) brightness(.85)';
  ctx.drawImage(lImg, 820, 500, 170, 180);
  ctx.restore();
  ctx.save();
  ctx.translate(905, 610);
  ctx.rotate(-0.25);
  ctx.strokeStyle = '#ff3b47';
  ctx.lineWidth = 7;
  ctx.strokeRect(-80, -30, 160, 62);
  ctx.fillStyle = '#ff3b47';
  ctx.font = `46px ${display}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('패배', 0, 3);
  ctx.restore();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a79fb5';
  ctx.font = `700 26px ${sans}`;
  ctx.fillText(L.name, 820, 690);

  y = 720;
  const box = (label, body, color, maxLines) => {
    ctx.font = `400 31px ${sans}`;
    const lines = wrap(ctx, body, Wd - 160);
    const shown = Math.min(lines.length, maxLines);
    const h = 70 + shown * 46 + 26;
    ctx.fillStyle = '#1d1826';
    ctx.fillRect(50, y, Wd - 100, h);
    ctx.fillStyle = color;
    ctx.fillRect(50, y, 10, h);
    ctx.font = `30px ${display}`;
    ctx.fillText(label, 84, y + 24);
    ctx.fillStyle = '#f6f2fa';
    ctx.font = `400 31px ${sans}`;
    drawLines(ctx, lines, 84, y + 74, 46, maxLines);
    y += h + 22;
  };
  box('판결 이유', v.reason, '#ffd400', 4);
  box(`오늘의 명대사 · ${fighters[v.mvpQuote.speaker].name}`, `"${v.mvpQuote.line}"`, '#ff3b47', 3);
  box('오늘의 벌칙', `${L.name}: ${v.penalties[0]}`, '#2f86ff', 2);

  ctx.fillStyle = '#6f6780';
  ctx.font = `700 24px ${sans}`;
  ctx.textAlign = 'center';
  ctx.fillText('AI 말싸움 배틀 아레나 · 싸움의 신', Wd / 2, Ht - 54);

  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/png'));
}

export async function saveBlob(blob, filename) {
  // Claude 아티팩트 안에서는 downloads 기능으로, 그 밖에서는 일반 다운로드로 저장해요.
  try {
    const c = window.claude;
    if (c && typeof c.use === 'function') {
      const downloads = await c.use('downloads');
      if (downloads) {
        await downloads.save({ filename, data: blob });
        return true;
      }
    }
  } catch {
    /* 아래 방식으로 시도 */
  }
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch {
    return false;
  }
}

export function canShareFiles(blob) {
  try {
    const f = new File([blob], 'result.png', { type: 'image/png' });
    return !!(navigator.canShare && navigator.canShare({ files: [f] }));
  } catch {
    return false;
  }
}

export async function shareBlob(blob, text) {
  const file = new File([blob], '싸움의신-판결.png', { type: 'image/png' });
  await navigator.share({ files: [file], text, title: '싸움의 신 · 최종 판결' });
}
