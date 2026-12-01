// Wave escalation: readable patterns — speed, density, and goals rise per wave,
// one wave at a time, so the player always knows what changed.

export function createWaveDirector() {
  return {
    wave: 1,
    orbsCollectedThisWave: 0,
    bannerText: 'WAVE 1',
    bannerUntil: 0,
    asteroidTimer: 0,
    orbTimer: 0,
  };
}

// Orbs to collect before the wave clears and the next one begins.
export function waveOrbGoal(wave) {
  return 6 + wave * 2;
}

// Seconds between asteroid spawns at this wave.
export function waveAsteroidInterval(wave) {
  return Math.max(0.42, 1.5 - wave * 0.12);
}

// Speed multiplier for asteroids at this wave.
export function waveAsteroidSpeed(wave) {
  return 1 + (wave - 1) * 0.09;
}

// Bonus points for clearing this wave.
export function waveClearBonus(wave) {
  return 250 * wave;
}

export function startWave(director, wave, now) {
  director.wave = wave;
  director.orbsCollectedThisWave = 0;
  director.bannerText = 'WAVE ' + wave;
  director.bannerUntil = now + 2.4;
  director.asteroidTimer = 0.4;
  director.orbTimer = 0;
}

export function bannerIsVisible(director, now) {
  return now < director.bannerUntil;
}
