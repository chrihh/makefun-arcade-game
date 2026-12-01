// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the
// backdrop colour. Neon glow, a drifting starfield and a faint grid behind flat,
// high-contrast shapes; canvas text for the HUD and the panels.
import { FIELD, FONT, LIVES, PALETTE, SHIP } from './config.js';
import { PICKUP_CORE, PICKUP_RAPID, PICKUP_SHIELD, PICKUP_SPREAD, SIZE_BIG, SIZE_MEDIUM } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 32, bottom: 66 };
const SHARD_COLORS = ['#ff4d6d', '#ff8a3d', '#ffd23d'];

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const waveLabel = cachedLabel('WAVE ');
  const finalLabel = cachedLabel('FINAL SCORE ');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  /** A jagged shard: a polygon with a fixed number of points per size, rotated. */
  function drawShardPolygon(x, y, radius, angle, points) {
    context.beginPath();
    for (let i = 0; i < points; i += 1) {
      const a = angle + (i / points) * Math.PI * 2;
      const r = radius * (i % 2 === 0 ? 1 : 0.72);
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
  }

  /** The ship: a dart with a bright core and a glow. */
  function drawShip(x, y, color) {
    context.save();
    context.shadowColor = color;
    context.shadowBlur = 18;
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x, y - SHIP.radius - 6);
    context.lineTo(x - SHIP.radius * 0.8, y + SHIP.radius * 0.7);
    context.lineTo(x - SHIP.radius * 0.3, y + SHIP.radius * 0.3);
    context.lineTo(x + SHIP.radius * 0.3, y + SHIP.radius * 0.3);
    context.lineTo(x + SHIP.radius * 0.8, y + SHIP.radius * 0.7);
    context.closePath();
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = PALETTE.shipCore;
    context.beginPath();
    context.arc(x, y - 2, 5, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawBackground(state) {
    context.fillStyle = PALETTE.field;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.strokeStyle = PALETTE.grid;
    context.lineWidth = 1;
    context.beginPath();
    for (let x = 80; x < FIELD.width; x += 80) {
      context.moveTo(x, 0);
      context.lineTo(x, FIELD.height);
    }
    for (let y = 80; y < FIELD.height; y += 80) {
      context.moveTo(0, y);
      context.lineTo(FIELD.width, y);
    }
    context.stroke();
    context.fillStyle = '#c9c4ff';
    for (const star of state.stars) {
      context.globalAlpha = 0.35 + (star.size / 3) * 0.5;
      context.fillRect(star.x, star.y, star.size, star.size);
    }
    context.globalAlpha = 1;
  }

  function drawField(state) {
    drawBackground(state);
    for (const pickup of state.pickups) {
      if (!pickup.active) continue;
      context.save();
      context.shadowBlur = 14;
      if (pickup.kind === PICKUP_CORE) {
        context.shadowColor = PALETTE.core;
        context.fillStyle = PALETTE.core;
        context.beginPath();
        context.arc(pickup.x, pickup.y, 10, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#0b0620';
        context.beginPath();
        context.arc(pickup.x, pickup.y, 4, 0, Math.PI * 2);
        context.fill();
      } else {
        context.shadowColor = PALETTE.power;
        context.fillStyle = PALETTE.power;
        const label = pickup.kind === PICKUP_SPREAD ? '3' : pickup.kind === PICKUP_RAPID ? 'R' : 'S';
        context.font = `bold 20px ${FONT}`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(label, pickup.x, pickup.y + 1);
      }
      context.restore();
    }
    for (const shard of state.shards) {
      if (!shard.active) continue;
      const radius = shard.size === SIZE_BIG ? 42 : shard.size === SIZE_MEDIUM ? 26 : 14;
      context.save();
      context.shadowColor = SHARD_COLORS[shard.size];
      context.shadowBlur = 14;
      context.fillStyle = SHARD_COLORS[shard.size];
      drawShardPolygon(shard.x, shard.y, radius, shard.angle, shard.size === SIZE_BIG ? 9 : 7);
      context.fill();
      context.shadowBlur = 0;
      context.fillStyle = 'rgba(7,5,18,0.55)';
      drawShardPolygon(shard.x, shard.y, radius * 0.55, -shard.angle, 5);
      context.fill();
      context.restore();
    }
    for (const bolt of state.bolts) {
      if (!bolt.active) continue;
      context.save();
      context.shadowColor = PALETTE.bolt;
      context.shadowBlur = 12;
      context.fillStyle = PALETTE.bolt;
      context.fillRect(bolt.x - 2.5, bolt.y - 18, 5, 18);
      context.restore();
    }
    const ship = state.ship;
    if (ship.invulnerable === 0 || Math.floor(ship.invulnerable * 10) % 2 === 1) {
      drawShip(ship.x, ship.y, PALETTE.ship);
    }
    if (ship.shield) {
      context.save();
      context.strokeStyle = PALETTE.power;
      context.lineWidth = 3;
      context.shadowColor = PALETTE.power;
      context.shadowBlur = 12;
      context.beginPath();
      context.arc(ship.x, ship.y, SHIP.radius + 12, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }
    for (const p of state.particles) {
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      context.fillStyle = p.color;
      context.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    context.globalAlpha = 1;
  }

  /** Score top-left, wave top-centre, lives top-right as little ships. */
  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 30, PALETTE.text, 'left');
    if (state.multiplier > 1) text(`x${state.multiplier} COMBO`, 24, 56, 20, PALETTE.bolt, 'left');
    text(waveLabel(state.wave), FIELD.width / 2, 18, 30, PALETTE.text, 'center');
    text('LIVES', FIELD.width - 24 - LIVES * 30, 18, 30, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      if (life < state.lives) drawShip(FIELD.width - 24 - (LIVES - 1 - life) * 30 - 8, 34, PALETTE.ship);
      else {
        context.save();
        context.globalAlpha = 0.25;
        drawShip(FIELD.width - 24 - (LIVES - 1 - life) * 30 - 8, 34, PALETTE.muted);
        context.restore();
      }
    }
    if (state.ship.spread > 0) text(`SPREAD ${Math.ceil(state.ship.spread)}s`, 24, FIELD.height - 34, 18, PALETTE.power, 'left');
    if (state.ship.rapid > 0) text(`RAPID ${Math.ceil(state.ship.rapid)}s`, 24, FIELD.height - 62, 18, PALETTE.power, 'left');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.ship;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 52, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.bolt, 'center');
  }

  const TITLE_LINES = [
    'Blast the shards. Chain kills for a combo multiplier.',
    'Big shards split. Grab cores and power-ups.',
    'Move with arrows or WASD. Fire with Space or click.',
    'P pauses. Three lives — mind the swarm.',
    '',
  ];
  const PAUSED_LINES = ['The shards will wait for you.'];
  const OVER_LINES = ['', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 24 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 24 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('NEON SURGE', TITLE_LINES, 'Press Space or click to launch');
      return;
    }
    drawHud(state);
    if (state.banner > 0 && screen === SCREEN_PLAY) {
      context.textBaseline = 'middle';
      text(`WAVE ${state.wave}`, FIELD.width / 2, 150, 54, PALETTE.bolt, 'center');
    }
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      drawPanel('GAME OVER', OVER_LINES, 'Press Space or click to fly again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
