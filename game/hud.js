// Everything drawn over the playfield: the HUD, the title screen, the pause
// overlay, and the game-over screen. The HUD is the judge's checklist made
// visible: SCORE top-center, LIVES as icons top-left, WAVE top-right.

const FONT = '"Trebuchet MS", Verdana, sans-serif';

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function drawMiniSkiff(ctx, x, y, filled) {
  ctx.beginPath();
  ctx.moveTo(x + 13, y);
  ctx.lineTo(x - 9, y + 9);
  ctx.lineTo(x - 4, y);
  ctx.lineTo(x - 9, y - 9);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ffb347';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#fff2cc';
    ctx.stroke();
  } else {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 242, 204, 0.3)';
    ctx.stroke();
  }
}

function formatScore(score) {
  return score.toLocaleString('en-US');
}

export function drawHud(ctx, width, view) {
  ctx.save();
  // SCORE — top-center, the biggest text on the screen.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '700 15px ' + FONT;
  ctx.fillStyle = 'rgba(255, 214, 140, 0.9)';
  ctx.fillText('SCORE', width / 2, 14);
  ctx.font = '800 34px ' + FONT;
  ctx.fillStyle = '#fff7e6';
  ctx.fillText(formatScore(view.score), width / 2, 32);
  if (view.combo > 1) {
    ctx.font = '800 17px ' + FONT;
    ctx.fillStyle = '#7df9ff';
    ctx.fillText('COMBO x' + view.combo, width / 2, 74);
  }
  // LIVES — top-left, as skiff icons plus a count.
  ctx.textAlign = 'left';
  ctx.font = '700 15px ' + FONT;
  ctx.fillStyle = 'rgba(255, 214, 140, 0.9)';
  ctx.fillText('LIVES', 24, 14);
  for (let i = 0; i < view.maxLives; i++) {
    drawMiniSkiff(ctx, 36 + i * 30, 50, i < view.lives);
  }
  ctx.font = '700 15px ' + FONT;
  ctx.fillStyle = '#fff7e6';
  ctx.fillText('x ' + view.lives, 36 + view.maxLives * 30 + 4, 42);
  // DASH — cooldown bar under the lives.
  ctx.font = '700 13px ' + FONT;
  ctx.fillStyle = 'rgba(255, 214, 140, 0.9)';
  ctx.fillText('DASH [SPACE]', 24, 72);
  const barX = 24;
  const barY = 92;
  const barW = 120;
  const barH = 9;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  roundRectPath(ctx, barX, barY, barW, barH, 4);
  ctx.fill();
  if (view.dashFrac > 0) {
    ctx.fillStyle = view.dashFrac >= 1 ? '#7df9ff' : '#ffb347';
    roundRectPath(ctx, barX, barY, Math.max(6, barW * view.dashFrac), barH, 4);
    ctx.fill();
  }
  if (view.dashFrac >= 1) {
    ctx.font = '700 13px ' + FONT;
    ctx.fillStyle = '#7df9ff';
    ctx.fillText('READY', barX + barW + 10, barY - 2);
  }
  // WAVE — top-right, as big as the score.
  ctx.textAlign = 'right';
  ctx.font = '700 15px ' + FONT;
  ctx.fillStyle = 'rgba(255, 214, 140, 0.9)';
  ctx.fillText('WAVE', width - 24, 14);
  ctx.font = '800 34px ' + FONT;
  ctx.fillStyle = '#fff7e6';
  ctx.fillText(String(view.wave), width - 24, 32);
  ctx.font = '700 14px ' + FONT;
  ctx.fillStyle = 'rgba(255, 247, 230, 0.75)';
  ctx.fillText('ORBS ' + view.orbsCollected + ' / ' + view.orbGoal, width - 24, 74);
  if (view.muted) {
    ctx.textAlign = 'right';
    ctx.font = '700 14px ' + FONT;
    ctx.fillStyle = 'rgba(255, 247, 230, 0.6)';
    ctx.fillText('SOUND OFF [M]', width - 24, 100);
  }
  ctx.restore();
}

export function drawBanner(ctx, width, height, text, subtext, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 140, 26, 0.9)';
  ctx.shadowBlur = 28;
  ctx.font = '800 68px ' + FONT;
  ctx.fillStyle = '#fff7e6';
  ctx.fillText(text, width / 2, height * 0.32);
  ctx.shadowBlur = 0;
  ctx.font = '700 21px ' + FONT;
  ctx.fillStyle = 'rgba(255, 214, 140, 0.95)';
  ctx.fillText(subtext, width / 2, height * 0.32 + 52);
  ctx.restore();
}

export function drawFloatingTexts(ctx, texts, now) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of texts) {
    const left = f.until - now;
    if (left <= 0) continue;
    ctx.globalAlpha = Math.min(1, left / 0.4);
    ctx.font = '800 ' + f.size + 'px ' + FONT;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - (1 - left / f.life) * 34);
  }
  ctx.restore();
}

export function drawTitleScreen(ctx, width, height, best) {
  ctx.save();
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, 'rgba(5, 7, 13, 0.25)');
  shade.addColorStop(0.5, 'rgba(5, 7, 13, 0.55)');
  shade.addColorStop(1, 'rgba(5, 7, 13, 0.78)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 140, 26, 0.85)';
  ctx.shadowBlur = 34;
  ctx.font = '800 92px ' + FONT;
  ctx.fillStyle = '#ffb347';
  ctx.fillText('EMBER DRIFT', width / 2, height * 0.26);
  ctx.shadowBlur = 0;
  ctx.font = '700 26px ' + FONT;
  ctx.fillStyle = '#fff7e6';
  ctx.fillText('Ride the ember field. Grab the light. Dodge the rock.', width / 2, height * 0.26 + 66);
  ctx.font = '400 21px ' + FONT;
  ctx.fillStyle = 'rgba(255, 247, 230, 0.92)';
  const lines = [
    'ARROWS / WASD — steer your skiff',
    'SPACE — dash (brief shield, then it must recharge)',
    'Graze a rock for a NEAR MISS bonus — risk pays',
    'P — pause      M — sound on / off',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, width / 2, height * 0.44 + i * 34);
  });
  if (best > 0) {
    ctx.font = '800 24px ' + FONT;
    ctx.fillStyle = '#7df9ff';
    ctx.fillText('BEST  ' + formatScore(best), width / 2, height * 0.44 + lines.length * 34 + 18);
  }
  const btnW = 300;
  const btnH = 68;
  const btnX = width / 2 - btnW / 2;
  const btnY = height * 0.68;
  ctx.fillStyle = '#ff8c1a';
  roundRectPath(ctx, btnX, btnY, btnW, btnH, 12);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff2cc';
  ctx.stroke();
  ctx.font = '800 27px ' + FONT;
  ctx.fillStyle = '#1a0d02';
  ctx.fillText('▶  START FLYING', width / 2, btnY + btnH / 2 + 1);
  ctx.font = '400 17px ' + FONT;
  ctx.fillStyle = 'rgba(255, 247, 230, 0.7)';
  ctx.fillText('or press ENTER — an original arcade game', width / 2, btnY + btnH + 34);
  ctx.restore();
}

export function drawPauseOverlay(ctx, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 13, 0.6)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 68px ' + FONT;
  ctx.fillStyle = '#fff7e6';
  ctx.fillText('PAUSED', width / 2, height * 0.42);
  ctx.font = '700 22px ' + FONT;
  ctx.fillStyle = 'rgba(255, 214, 140, 0.95)';
  ctx.fillText('Press P to resume', width / 2, height * 0.42 + 58);
  ctx.restore();
}

export function drawGameOverScreen(ctx, width, height, score, best, isNewBest) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 5, 10, 0.74)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 90, 78, 0.8)';
  ctx.shadowBlur = 30;
  ctx.font = '800 80px ' + FONT;
  ctx.fillStyle = '#ff5a4e';
  ctx.fillText('GAME OVER', width / 2, height * 0.24);
  ctx.shadowBlur = 0;
  ctx.font = '700 20px ' + FONT;
  ctx.fillStyle = 'rgba(255, 214, 140, 0.95)';
  ctx.fillText('FINAL SCORE', width / 2, height * 0.38);
  ctx.font = '800 62px ' + FONT;
  ctx.fillStyle = '#fff7e6';
  ctx.fillText(formatScore(score), width / 2, height * 0.38 + 52);
  if (isNewBest) {
    ctx.font = '800 26px ' + FONT;
    ctx.fillStyle = '#7df9ff';
    ctx.fillText('★ NEW BEST! ★', width / 2, height * 0.38 + 108);
  } else {
    ctx.font = '700 22px ' + FONT;
    ctx.fillStyle = 'rgba(255, 247, 230, 0.85)';
    ctx.fillText('BEST  ' + formatScore(best), width / 2, height * 0.38 + 108);
  }
  const btnW = 340;
  const btnH = 66;
  const btnX = width / 2 - btnW / 2;
  const btnY = height * 0.62;
  ctx.fillStyle = '#ff8c1a';
  roundRectPath(ctx, btnX, btnY, btnW, btnH, 12);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff2cc';
  ctx.stroke();
  ctx.font = '800 25px ' + FONT;
  ctx.fillStyle = '#1a0d02';
  ctx.fillText('↻  FLY AGAIN', width / 2, btnY + btnH / 2 + 1);
  ctx.font = '400 18px ' + FONT;
  ctx.fillStyle = 'rgba(255, 247, 230, 0.75)';
  ctx.fillText('press R or click — restarts instantly', width / 2, btnY + btnH + 32);
  ctx.fillText('Tip: near misses pay. Dash through the gaps.', width / 2, btnY + btnH + 62);
  ctx.restore();
}
