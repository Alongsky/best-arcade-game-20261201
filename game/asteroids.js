// Asteroids: jagged drifting rocks — their spawn, motion, drawing, and hits.
// A rock is a threat the moment it is on screen: ember rim light keeps the
// eye on the nearest one, and every rock is a circle for fair collisions.

export function createAsteroidField() {
  return { rocks: [] };
}

export function spawnAsteroid(field, width, height, speedScale, rng) {
  const rand = rng || Math.random;
  const edge = Math.floor(rand() * 4);
  const r = 14 + rand() * 32;
  let x;
  let y;
  if (edge === 0) { x = -r; y = rand() * height; }
  else if (edge === 1) { x = width + r; y = rand() * height; }
  else if (edge === 2) { x = rand() * width; y = -r; }
  else { x = rand() * width; y = height + r; }
  const targetX = width * (0.2 + rand() * 0.6);
  const targetY = height * (0.2 + rand() * 0.6);
  const dx = targetX - x;
  const dy = targetY - y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = (55 + rand() * 70) * speedScale;
  const vertCount = 9 + Math.floor(rand() * 4);
  const verts = [];
  for (let i = 0; i < vertCount; i++) verts.push(0.72 + rand() * 0.45);
  const craters = [];
  const craterCount = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < craterCount; i++) {
    craters.push({
      dx: (rand() - 0.5) * r,
      dy: (rand() - 0.5) * r,
      cr: r * (0.12 + rand() * 0.14),
    });
  }
  field.rocks.push({
    x, y,
    vx: (dx / dist) * speed,
    vy: (dy / dist) * speed,
    r,
    rot: rand() * Math.PI * 2,
    vr: (rand() - 0.5) * 1.6,
    verts,
    shade: 0.75 + rand() * 0.4,
    craters,
    grazed: false,
  });
}

export function spawnAsteroidAt(field, x, y, vx, vy, r) {
  const verts = [];
  for (let i = 0; i < 11; i++) verts.push(0.72 + Math.random() * 0.45);
  field.rocks.push({
    x, y, vx, vy, r,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 1.6,
    verts,
    shade: 0.8 + Math.random() * 0.35,
    craters: [
      { dx: -r * 0.25, dy: r * 0.1, cr: r * 0.18 },
      { dx: r * 0.3, dy: -r * 0.25, cr: r * 0.14 },
    ],
    grazed: false,
  });
}

export function updateAsteroids(field, dt, width, height) {
  for (let i = field.rocks.length - 1; i >= 0; i--) {
    const rock = field.rocks[i];
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.vr * dt;
    if (rock.x < -140 || rock.x > width + 140 || rock.y < -140 || rock.y > height + 140) {
      field.rocks.splice(i, 1);
    }
  }
}

export function drawAsteroids(ctx, field) {
  for (const rock of field.rocks) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.beginPath();
    const n = rock.verts.length;
    for (let i = 0; i <= n; i++) {
      const v = rock.verts[i % n];
      const a = (i / n) * Math.PI * 2;
      const px = Math.cos(a) * rock.r * v;
      const py = Math.sin(a) * rock.r * v;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const s = rock.shade;
    ctx.fillStyle = `rgb(${Math.round(96 * s)}, ${Math.round(84 * s)}, ${Math.round(102 * s)})`;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 150, 60, 0.55)';
    ctx.stroke();
    ctx.fillStyle = 'rgba(20, 16, 28, 0.55)';
    for (const c of rock.craters) {
      ctx.beginPath();
      ctx.arc(c.dx, c.dy, c.cr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// Index of the rock touching the circle (x, y, r), or -1 when none does.
export function findAsteroidHit(field, x, y, r) {
  for (let i = 0; i < field.rocks.length; i++) {
    const rock = field.rocks[i];
    const d = Math.hypot(rock.x - x, rock.y - y);
    if (d < rock.r * 0.85 + r) return i;
  }
  return -1;
}

export function removeRock(field, index) {
  field.rocks.splice(index, 1);
}

// The closest gap between the circle and any rock, in pixels (negative = hit).
export function nearestRockGap(field, x, y, r) {
  let best = Infinity;
  let bestRock = null;
  for (const rock of field.rocks) {
    const gap = Math.hypot(rock.x - x, rock.y - y) - rock.r * 0.85 - r;
    if (gap < best) {
      best = gap;
      bestRock = rock;
    }
  }
  return { gap: best, rock: bestRock };
}
