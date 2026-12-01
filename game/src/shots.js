// The screenshot scenes behind ?shot=start|play|action|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot, so the frame is what a short game really looks like and the same seed
// always gives the same frame. The play pilot chases the nearest shard and dodges
// what falls on it; the end pilot flies straight into the swarm without firing, as
// a reckless player would, so the frame is a real game over.
import { FIELD, SHIP, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const ACTION_SECONDS = 58;
const END_LIMIT_SECONDS = 300;
const SAMPLE = 1 / 60;
const HOME_Y = 620;

/** The shard nearest the ship (largest y), or null when the sky is empty. */
function nearestShard(state) {
  let found = null;
  for (const shard of state.shards) {
    if (!shard.active) continue;
    if (found === null || shard.y > found.y) found = shard;
  }
  return found;
}

/**
 * How dangerous it is for the ship to move in `direction` for the next half
 * second: the sum, over every shard, of the urgency of a shard that would land
 * on the ship's future x. Lower is safer; Infinity means a certain hit.
 */
function dangerAfter(state, direction) {
  const ship = state.ship;
  const futureX = Math.min(FIELD.width - SHIP.radius, Math.max(SHIP.radius, ship.x + direction * SHIP.speed * 0.5));
  let danger = 0;
  for (const shard of state.shards) {
    if (!shard.active || shard.y >= ship.y || shard.vy <= 0) continue;
    const time = (ship.y - shard.y) / shard.vy;
    if (time > 1.5) continue;
    const radius = shard.size === 0 ? 42 : shard.size === 1 ? 26 : 14;
    const predictedX = shard.x + shard.vx * time;
    const gap = Math.abs(predictedX - futureX) - (radius + 40);
    if (gap < 0) danger += 1 / Math.max(0.05, time) + (gap < -30 ? 4 : 0);
  }
  return danger;
}

function autopilot(state, reckless) {
  const ship = state.ship;
  const target = nearestShard(state);
  if (reckless) {
    if (target === null) return { x: 0, y: 0 };
    return {
      x: target.x > ship.x + 6 ? 1 : target.x < ship.x - 6 ? -1 : 0,
      y: target.y > ship.y + 6 ? 1 : target.y < ship.y - 6 ? -1 : 0,
    };
  }
  // Pick the safest of the three ways to move, preferring the one that also
  // lines up under the shard whose x is closest (the easiest to hit).
  let aim = null;
  let aimGap = Infinity;
  for (const shard of state.shards) {
    if (!shard.active || shard.y >= ship.y) continue;
    const gap = Math.abs(shard.x - ship.x);
    if (gap < aimGap) {
      aimGap = gap;
      aim = shard;
    }
  }
  const wantX = aim === null ? FIELD.width / 2 : aim.x;
  const wantDir = wantX > ship.x + 8 ? 1 : wantX < ship.x - 8 ? -1 : 0;
  let bestDir = 0;
  let bestScore = Infinity;
  for (const dir of [-1, 0, 1]) {
    const score = dangerAfter(state, dir) + (dir === wantDir ? 0 : 0.6);
    if (score < bestScore) {
      bestScore = score;
      bestDir = dir;
    }
  }
  return {
    x: bestDir,
    y: ship.y > HOME_Y + 8 ? -1 : ship.y < HOME_Y - 8 ? 1 : 0,
  };
}

/**
 * Set `world` to the named scene (start, play, action or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'action' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { x: 0, y: 0 }, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const reckless = name === 'end';
  const seconds = name === 'end' ? END_LIMIT_SECONDS : name === 'action' ? ACTION_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < seconds / STEP; index += 1) {
    const steer = autopilot(world.state, reckless);
    if (world.step(STEP, steer, !reckless, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
