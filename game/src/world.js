// The game's rules and state, with no drawing and no browser in it: the ship, its
// bolts, the splitting shards, pickups, particles, waves, the combo chain, score,
// lives and level. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react (and play sounds) without the world knowing about
// screens or sound. Nothing here allocates after createWorld returns.
import { BOLT, COMBO, FIELD, LIVES, PICKUP, POOL, SHARD, SHIP, WAVE } from './config.js';

export const SIZE_BIG = 0;
export const SIZE_MEDIUM = 1;
export const SIZE_SMALL = 2;

export const PICKUP_CORE = 0;
export const PICKUP_SPREAD = 1;
export const PICKUP_RAPID = 2;
export const PICKUP_SHIELD = 3;

export const EVENT_SHOOT = 1;
export const EVENT_POP = 2;
export const EVENT_CORE = 4;
export const EVENT_POWER = 8;
export const EVENT_HIT = 16;
export const EVENT_WAVE = 32;
export const EVENT_OVER = 64;

const SHARD_DEFS = [SHARD.big, SHARD.medium, SHARD.small];

function circleHits(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const reach = ar + br;
  return dx * dx + dy * dy < reach * reach;
}

export function createWorld(random, sfx) {
  const ship = {
    x: FIELD.width / 2,
    y: FIELD.height - 90,
    invulnerable: 0,
    fireTimer: 0,
    spread: 0,
    rapid: 0,
    shield: false,
  };
  const bolts = [];
  for (let i = 0; i < POOL.bolts; i += 1) bolts.push({ active: false, x: 0, y: 0, vx: 0 });
  const shards = [];
  for (let i = 0; i < POOL.shards; i += 1) {
    shards.push({ active: false, size: SIZE_BIG, x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0 });
  }
  const pickups = [];
  for (let i = 0; i < POOL.pickups; i += 1) {
    pickups.push({ active: false, kind: PICKUP_CORE, x: 0, y: 0 });
  }
  const particles = [];
  for (let i = 0; i < POOL.particles; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, color: '#ffffff' });
  }
  const stars = [];
  for (let i = 0; i < POOL.stars; i += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * FIELD.height, speed: 12 + random() * 40, size: 1 + random() * 2 });
  }
  const state = {
    ship,
    bolts,
    shards,
    pickups,
    particles,
    stars,
    score: 0,
    lives: LIVES,
    wave: 1,
    waveLeft: 0,
    spawnTimer: 0,
    banner: 0,
    combo: 0,
    multiplier: 1,
    comboTimer: 0,
    elapsed: 0,
    shake: 0,
  };

  function free(list) {
    for (let i = 0; i < list.length; i += 1) if (!list[i].active) return list[i];
    return null;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const p = free(particles);
      if (p === null) return;
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v;
      p.maxLife = 0.4 + random() * 0.4;
      p.life = p.maxLife;
      p.color = color;
    }
  }

  function spawnShard(size, x, y, vx) {
    const shard = free(shards);
    if (shard === null) return;
    const def = SHARD_DEFS[size];
    shard.active = true;
    shard.size = size;
    shard.x = x ?? random() * (FIELD.width - def.radius * 2) + def.radius;
    shard.y = y ?? -def.radius;
    shard.vx = vx ?? (random() - 0.5) * 60;
    shard.vy = def.speed + SHARD.speedPerWave * (state.wave - 1) + random() * 30;
    shard.angle = random() * Math.PI * 2;
    shard.spin = (random() - 0.5) * SHARD.spin * 2;
  }

  function pickSize() {
    // Later waves throw more small, fast shards into the mix.
    const roll = random();
    const smallChance = Math.min(0.4, 0.12 + state.wave * 0.03);
    if (roll < smallChance) return SIZE_SMALL;
    if (roll < smallChance + 0.35) return SIZE_MEDIUM;
    return SIZE_BIG;
  }

  function startWave() {
    state.waveLeft = WAVE.baseCount + WAVE.perWave * (state.wave - 1);
    state.spawnTimer = WAVE.spawnInterval;
    state.banner = WAVE.bannerSeconds;
  }

  function reset() {
    ship.x = FIELD.width / 2;
    ship.y = FIELD.height - 90;
    ship.invulnerable = 0;
    ship.fireTimer = 0;
    ship.spread = 0;
    ship.rapid = 0;
    ship.shield = false;
    for (const b of bolts) b.active = false;
    for (const s of shards) s.active = false;
    for (const p of pickups) p.active = false;
    for (const p of particles) p.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 0;
    state.multiplier = 1;
    state.comboTimer = 0;
    state.elapsed = 0;
    state.shake = 0;
    startWave();
  }

  function award(points) {
    state.score += points * state.multiplier;
  }

  function dropPickup(x, y) {
    const roll = random();
    if (roll >= PICKUP.coreChance + PICKUP.powerChance) return;
    const pickup = free(pickups);
    if (pickup === null) return;
    pickup.active = true;
    pickup.x = x;
    pickup.y = y;
    if (roll < PICKUP.coreChance) pickup.kind = PICKUP_CORE;
    else pickup.kind = PICKUP_SPREAD + Math.floor(random() * 3);
  }

  /** Pop a shard: score it, split it, maybe drop a pickup. Returns EVENT_POP. */
  function popShard(shard, scored) {
    shard.active = false;
    const def = SHARD_DEFS[shard.size];
    const colors = ['#ff4d6d', '#ff8a3d', '#ffd23d'];
    burst(shard.x, shard.y, colors[shard.size], shard.size === SIZE_BIG ? 14 : 8, 220);
    if (!scored) return EVENT_POP;
    if (state.comboTimer > 0) state.combo += 1;
    else state.combo = 1;
    state.comboTimer = COMBO.window;
    state.multiplier = Math.min(COMBO.max, state.combo);
    award(def.points);
    if (shard.size === SIZE_BIG) {
      spawnShard(SIZE_MEDIUM, shard.x - 20, shard.y, -70);
      spawnShard(SIZE_MEDIUM, shard.x + 20, shard.y, 70);
    } else if (shard.size === SIZE_MEDIUM) {
      spawnShard(SIZE_SMALL, shard.x - 12, shard.y, -110);
      spawnShard(SIZE_SMALL, shard.x + 12, shard.y, 110);
    }
    dropPickup(shard.x, shard.y);
    return EVENT_POP;
  }

  function fireBolt() {
    const angles = ship.spread > 0 ? [-0.16, 0, 0.16] : [0];
    for (const angle of angles) {
      const bolt = free(bolts);
      if (bolt === null) return;
      bolt.active = true;
      bolt.x = ship.x;
      bolt.y = ship.y - SHIP.radius;
      bolt.vx = Math.sin(angle) * BOLT.speed;
    }
  }

  function hitShip(shard) {
    if (ship.shield) {
      ship.shield = false;
      popShard(shard, false);
      burst(ship.x, ship.y, '#c77dff', 16, 260);
      return EVENT_HIT;
    }
    if (ship.invulnerable > 0) return 0;
    shard.active = false;
    burst(shard.x, shard.y, '#ff4d6d', 12, 200);
    state.lives -= 1;
    state.combo = 0;
    state.multiplier = 1;
    state.comboTimer = 0;
    state.shake = 0.35;
    ship.invulnerable = SHIP.invulnerable;
    burst(ship.x, ship.y, '#39e6ff', 20, 300);
    if (state.lives === 0) return EVENT_HIT | EVENT_OVER;
    return EVENT_HIT;
  }

  /**
   * One fixed step. `steer` is {x, y} in -1/0/1, `firing` holds the trigger.
   * With `harmless` set (the title screen's backdrop) shards drift but nothing
   * touches the ship and nothing scores.
   */
  function step(dt, steer, firing, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.multiplier = 1;
      }
    }
    if (ship.spread > 0) ship.spread -= dt;
    if (ship.rapid > 0) ship.rapid -= dt;
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    for (const star of stars) {
      star.y += star.speed * dt;
      if (star.y > FIELD.height) {
        star.y = -2;
        star.x = random() * FIELD.width;
      }
    }
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // The ship steers freely; diagonal movement is not faster than straight.
    const len = Math.hypot(steer.x, steer.y) || 1;
    ship.x = Math.min(FIELD.width - SHIP.radius, Math.max(SHIP.radius, ship.x + (steer.x / len) * SHIP.speed * dt));
    ship.y = Math.min(FIELD.height - SHIP.radius, Math.max(SHIP.topY, ship.y + (steer.y / len) * SHIP.speed * dt));

    if (firing && !harmless) {
      ship.fireTimer -= dt;
      if (ship.fireTimer <= 0) {
        fireBolt();
        ship.fireTimer = ship.rapid > 0 ? SHIP.rapidInterval : SHIP.fireInterval;
        events |= EVENT_SHOOT;
      }
    } else {
      ship.fireTimer = 0;
    }

    // Wave flow: banner, then launch the wave's shards one by one.
    if (state.banner > 0) state.banner -= dt;
    else if (state.waveLeft > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnShard(pickSize());
        state.waveLeft -= 1;
        state.spawnTimer = WAVE.spawnInterval;
      }
    } else if (!harmless) {
      let alive = false;
      for (const s of shards) if (s.active) alive = true;
      if (!alive) {
        award(WAVE.clearBonus * state.wave);
        state.wave += 1;
        startWave();
        events |= EVENT_WAVE;
      }
    }

    for (const bolt of bolts) {
      if (!bolt.active) continue;
      bolt.y -= BOLT.speed * dt;
      bolt.x += bolt.vx * dt;
      if (bolt.y < -BOLT.height || bolt.x < -20 || bolt.x > FIELD.width + 20) bolt.active = false;
    }

    for (const shard of shards) {
      if (!shard.active) continue;
      shard.y += shard.vy * dt;
      shard.x += shard.vx * dt;
      shard.angle += shard.spin * dt;
      if (shard.x < SHARD_DEFS[shard.size].radius) {
        shard.x = SHARD_DEFS[shard.size].radius;
        shard.vx = Math.abs(shard.vx);
      } else if (shard.x > FIELD.width - SHARD_DEFS[shard.size].radius) {
        shard.x = FIELD.width - SHARD_DEFS[shard.size].radius;
        shard.vx = -Math.abs(shard.vx);
      }
      if (shard.y > FIELD.height + 60) {
        shard.active = false;
        continue;
      }
      if (harmless) continue;
      for (const bolt of bolts) {
        if (!bolt.active) continue;
        if (circleHits(bolt.x, bolt.y, 6, shard.x, shard.y, SHARD_DEFS[shard.size].radius)) {
          bolt.active = false;
          events |= popShard(shard, true);
          break;
        }
      }
      if (shard.active && circleHits(shard.x, shard.y, SHARD_DEFS[shard.size].radius * 0.85, ship.x, ship.y, SHIP.radius * 0.85)) {
        events |= hitShip(shard);
        if (events & EVENT_OVER) return events;
      }
    }

    for (const pickup of pickups) {
      if (!pickup.active) continue;
      pickup.y += PICKUP.fallSpeed * dt;
      if (pickup.y > FIELD.height + 20) {
        pickup.active = false;
        continue;
      }
      if (harmless) continue;
      if (circleHits(pickup.x, pickup.y, 14, ship.x, ship.y, SHIP.radius + 6)) {
        pickup.active = false;
        if (pickup.kind === PICKUP_CORE) {
          award(PICKUP.corePoints);
          events |= EVENT_CORE;
        } else {
          if (pickup.kind === PICKUP_SPREAD) ship.spread = PICKUP.powerSeconds;
          else if (pickup.kind === PICKUP_RAPID) ship.rapid = PICKUP.powerSeconds;
          else ship.shield = true;
          events |= EVENT_POWER;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
