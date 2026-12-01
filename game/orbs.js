// Ember orbs: the points. They drift, glow, and burst when collected.
// Grabbing orbs quickly in a row builds the combo multiplier; grabbing them
// near rocks is where the points are.

export function createOrbField() {
  return { orbs: [] };
}

export function spawnOrb(field, width, height, rng) {
  const rand = rng || Math.random;
  const margin = 70;
  field.orbs.push({
    x: margin + rand() * (width - 2 * margin),
    y: margin + 90 + rand() * (height - 2 * margin - 90),
    r: 11,
    vx: (rand() - 0.5) * 24,
    vy: (rand() - 0.5) * 24,
    phase: rand() * Math.PI * 2,
    hue: 28 + rand() * 14,
  });
}

export function spawnOrbAt(field, x, y) {
  field.orbs.push({ x, y, r: 11, vx: 0, vy: 0, phase: 0, hue: 32 });
}

export function updateOrbs(field, dt, now, width, height) {
  for (const orb of field.orbs) {
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    if (orb.x < 40 || orb.x > width - 40) orb.vx *= -1;
    if (orb.y < 110 || orb.y > height - 40) orb.vy *= -1;
  }
}

export function drawOrbs(ctx, field, now) {
  for (const orb of field.orbs) {
    const pulse = 1 + 0.12 * Math.sin(now * 3 + orb.phase);
    const glowR = orb.r * 3.2 * pulse;
    const glow = ctx.createRadialGradient(orb.x, orb.y, 1, orb.x, orb.y, glowR);
    glow.addColorStop(0, 'rgba(255, 170, 60, 0.5)');
    glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r * pulse, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 242, 204, 0.9)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = '#fffbe8';
    ctx.fill();
  }
}

// Removes and returns the orb touching the circle (x, y, r), or null.
export function collectOrbAt(field, x, y, r) {
  for (let i = 0; i < field.orbs.length; i++) {
    const orb = field.orbs[i];
    if (Math.hypot(orb.x - x, orb.y - y) < orb.r + r + 6) {
      field.orbs.splice(i, 1);
      return orb;
    }
  }
  return null;
}
