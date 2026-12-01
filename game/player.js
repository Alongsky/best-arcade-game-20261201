// The player's ember skiff: thrust movement, dash, and its procedural drawing.

export const SKIFF_RADIUS = 16;
export const SKIFF_ACCEL = 1500;
export const SKIFF_MAX_SPEED = 360;
export const DASH_SPEED = 980;
export const DASH_SECONDS = 0.32;
export const DASH_COOLDOWN_SECONDS = 1.6;

export function createSkiff(width, height) {
  return {
    x: width / 2,
    y: height * 0.62,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    lives: 3,
    maxLives: 3,
    dashUntil: 0,
    dashCooldownUntil: 0,
    invulnerableUntil: 0,
    thrusting: false,
  };
}

export function skiffIsDashing(skiff, now) {
  return now < skiff.dashUntil;
}

export function skiffIsInvulnerable(skiff, now) {
  return now < skiff.invulnerableUntil;
}

export function skiffDashFraction(skiff, now) {
  if (now >= skiff.dashCooldownUntil) return 1;
  const total = DASH_COOLDOWN_SECONDS;
  const left = skiff.dashCooldownUntil - now;
  return Math.max(0, Math.min(1, 1 - left / total));
}

export function tryDash(skiff, now) {
  if (now < skiff.dashCooldownUntil) return false;
  skiff.dashUntil = now + DASH_SECONDS;
  skiff.dashCooldownUntil = now + DASH_COOLDOWN_SECONDS;
  skiff.invulnerableUntil = Math.max(skiff.invulnerableUntil, now + DASH_SECONDS + 0.08);
  return true;
}

export function updateSkiff(skiff, input, dt, now, width, height) {
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  const len = Math.hypot(ax, ay);
  skiff.thrusting = len > 0;
  if (len > 0) {
    ax /= len;
    ay /= len;
    skiff.angle = Math.atan2(ay, ax);
  }
  if (skiffIsDashing(skiff, now)) {
    skiff.vx = Math.cos(skiff.angle) * DASH_SPEED;
    skiff.vy = Math.sin(skiff.angle) * DASH_SPEED;
  } else {
    skiff.vx += ax * SKIFF_ACCEL * dt;
    skiff.vy += ay * SKIFF_ACCEL * dt;
    const drag = Math.exp(-2.2 * dt);
    skiff.vx *= drag;
    skiff.vy *= drag;
    const speed = Math.hypot(skiff.vx, skiff.vy);
    if (speed > SKIFF_MAX_SPEED) {
      skiff.vx = (skiff.vx / speed) * SKIFF_MAX_SPEED;
      skiff.vy = (skiff.vy / speed) * SKIFF_MAX_SPEED;
    }
    if (speed > 60) skiff.angle = Math.atan2(skiff.vy, skiff.vx);
  }
  skiff.x += skiff.vx * dt;
  skiff.y += skiff.vy * dt;
  const margin = 22;
  if (skiff.x < margin) { skiff.x = margin; skiff.vx = Math.max(0, skiff.vx); }
  if (skiff.x > width - margin) { skiff.x = width - margin; skiff.vx = Math.min(0, skiff.vx); }
  if (skiff.y < margin) { skiff.y = margin; skiff.vy = Math.max(0, skiff.vy); }
  if (skiff.y > height - margin) { skiff.y = height - margin; skiff.vy = Math.min(0, skiff.vy); }
}

export function drawSkiff(ctx, skiff, now) {
  // Blink while invulnerable so the player can read the shield window.
  if (skiffIsInvulnerable(skiff, now) && !skiffIsDashing(skiff, now)) {
    if (Math.floor(now * 12) % 2 === 0) return;
  }
  ctx.save();
  ctx.translate(skiff.x, skiff.y);
  ctx.rotate(skiff.angle);
  if (skiffIsDashing(skiff, now)) {
    ctx.strokeStyle = 'rgba(125, 249, 255, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const off = (i - 1) * 9;
      ctx.beginPath();
      ctx.moveTo(-14, off);
      ctx.lineTo(-44 - Math.random() * 14, off);
      ctx.stroke();
    }
  }
  if (skiff.thrusting || skiffIsDashing(skiff, now)) {
    const flick = 16 + Math.random() * 12;
    const flame = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
    flame.addColorStop(0, 'rgba(255, 214, 102, 0.95)');
    flame.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  glow.addColorStop(0, 'rgba(255, 179, 71, 0.5)');
  glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, 13);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -13);
  ctx.closePath();
  ctx.fillStyle = '#ffb347';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fff2cc';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4, 0, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#7df9ff';
  ctx.fill();
  if (skiffIsInvulnerable(skiff, now)) {
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(125, 249, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}
