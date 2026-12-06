// The heads-up display for Starforge Salvage: everything the captain
// needs at a glance — credits and the goal, the clock, fuel and hull,
// cargo, and the log of what was found. Drawn on the canvas so every
// screenshot shows the game complete.
import { CONFIG } from './config.js';
import { cargoLoads } from './ship.js';
import { formatClock } from './log.js';

function bar(ctx, x, y, width, height, fraction, fill, label) {
  ctx.fillStyle = 'rgba(10, 14, 30, 0.8)';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (width - 2) * Math.min(1, Math.max(0, fraction))), height - 2);
  ctx.strokeStyle = 'rgba(200, 210, 240, 0.5)';
  ctx.strokeRect(x + 0.5, y + 0.5, width, height);
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + height / 2 + 4);
}

export function drawHud(ctx, game) {
  const { ship, log } = game;
  const timeLeft = Math.max(0, CONFIG.missionSeconds - game.elapsed);

  // Top bar.
  ctx.fillStyle = 'rgba(6, 10, 24, 0.85)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, 56);
  ctx.strokeStyle = 'rgba(140, 160, 220, 0.4)';
  ctx.beginPath();
  ctx.moveTo(0, 56.5);
  ctx.lineTo(CONFIG.viewWidth, 56.5);
  ctx.stroke();

  ctx.fillStyle = '#f4e2a0';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('STARFORGE SALVAGE', 16, 24);
  ctx.font = '11px monospace';
  ctx.fillStyle = '#8a8fa8';
  ctx.fillText('the Kestrel Reach · salvage run', 16, 42);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`${ship.credits} cr`, 560, 24);
  ctx.font = '11px monospace';
  ctx.fillStyle = ship.credits >= CONFIG.creditGoal ? '#9ed69a' : '#8a8fa8';
  ctx.fillText(`goal ${CONFIG.creditGoal} cr`, 560, 42);

  ctx.fillStyle = timeLeft < 60 ? '#ff9a7a' : '#e8ecff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(formatClock(timeLeft), 700, 24);
  ctx.font = '11px monospace';
  ctx.fillStyle = '#8a8fa8';
  ctx.fillText('time left', 700, 42);

  const fuelFraction = ship.fuel / CONFIG.ship.fuelCapacity;
  bar(ctx, 740, 12, 180, 16, fuelFraction, fuelFraction < 0.25 ? '#ff7a5a' : '#e8a54a', `FUEL ${Math.ceil(ship.fuel)}`);
  const hullFraction = ship.hull / CONFIG.ship.hullMax;
  bar(ctx, 740, 32, 180, 16, hullFraction, hullFraction < 0.35 ? '#ff7a5a' : '#7ac8e8', `HULL ${Math.ceil(ship.hull)}%`);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#c8d2e8';
  ctx.font = '11px monospace';
  ctx.fillText(`cargo ${cargoLoads(ship)} loads`, 940, 22);
  const cargoText = Object.entries(ship.cargo)
    .map(([unit, count]) => `${count} ${unit}`)
    .join(' · ') || 'hold empty';
  ctx.fillStyle = '#8a8fa8';
  ctx.fillText(cargoText, 940, 40);

  // Context prompt: what the keys do right here, right now.
  if (game.screen === 'playing' && game.prompt) {
    ctx.fillStyle = 'rgba(6, 10, 24, 0.85)';
    const promptWidth = ctx.measureText(game.prompt).width + 28;
    ctx.fillRect((CONFIG.viewWidth - promptWidth) / 2, CONFIG.viewHeight - 44, promptWidth, 28);
    ctx.strokeStyle = 'rgba(160, 230, 150, 0.6)';
    ctx.strokeRect((CONFIG.viewWidth - promptWidth) / 2 + 0.5, CONFIG.viewHeight - 43.5, promptWidth, 28);
    ctx.fillStyle = '#c8f0c0';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(game.prompt, CONFIG.viewWidth / 2, CONFIG.viewHeight - 25);
    ctx.textAlign = 'left';
  }

  // Captain's log, bottom left: the newest finds first.
  ctx.fillStyle = 'rgba(6, 10, 24, 0.78)';
  ctx.fillRect(12, CONFIG.viewHeight - 178, 380, 126);
  ctx.strokeStyle = 'rgba(140, 160, 220, 0.35)';
  ctx.strokeRect(12.5, CONFIG.viewHeight - 177.5, 380, 126);
  ctx.fillStyle = '#f4e2a0';
  ctx.font = 'bold 12px monospace';
  ctx.fillText("CAPTAIN'S LOG", 24, CONFIG.viewHeight - 158);
  ctx.font = '12px monospace';
  let y = CONFIG.viewHeight - 138;
  for (const entry of log.entries) {
    ctx.fillStyle = entry.kind === 'find' ? '#9ed69a' : entry.kind === 'warn' ? '#ff9a7a' : '#c8d2e8';
    ctx.fillText(`[${entry.time}] ${entry.text}`, 24, y);
    y += 18;
  }
  if (log.entries.length === 0) {
    ctx.fillStyle = '#8a8fa8';
    ctx.fillText('No discoveries yet. Fly out and scan.', 24, y);
  }

  // Controls reminder, bottom right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8a8fa8';
  ctx.font = '11px monospace';
  ctx.fillText('WASD / arrows — thrust · SPACE — scan · E — harvest / dock', CONFIG.viewWidth - 16, CONFIG.viewHeight - 96);
  ctx.fillText('click — nav ping · P — pause · M — mute · R — restart', CONFIG.viewWidth - 16, CONFIG.viewHeight - 80);
  ctx.textAlign = 'left';

  if (ship.inFlare && game.screen === 'playing') {
    ctx.fillStyle = '#ffb46e';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SOLAR FLARE — thrust burns double fuel', CONFIG.viewWidth / 2, 78);
    ctx.textAlign = 'left';
  }
}

function panel(ctx, title, lines, accent) {
  const width = 720;
  const height = 120 + lines.length * 24;
  const x = (CONFIG.viewWidth - width) / 2;
  const y = (CONFIG.viewHeight - height) / 2;
  ctx.fillStyle = 'rgba(6, 10, 24, 0.92)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
  ctx.lineWidth = 1;
  ctx.fillStyle = accent;
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, CONFIG.viewWidth / 2, y + 48);
  ctx.fillStyle = '#e8ecff';
  ctx.font = '15px monospace';
  lines.forEach((line, i) => {
    ctx.fillText(line, CONFIG.viewWidth / 2, y + 88 + i * 24);
  });
  ctx.textAlign = 'left';
  return { x, y, width, height };
}

export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(6, 10, 24, 0.55)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  panel(ctx, 'STARFORGE SALVAGE', [
    'Pilot the salvage ship Kestrel across the Kestrel Reach.',
    'Harvest six planets, strip three wrecks, mind your fuel —',
    `and bank ${CONFIG.creditGoal} credits before the 6:00 clock runs out.`,
    'Refuel and repair at Waystation Halcyon. Asteroids bite.',
    '',
    'WASD / arrows to thrust · SPACE to scan · E to harvest',
    'click the map to drop a nav ping · P pause · M mute · R restart',
    'Press ENTER to launch',
  ], '#e8c85a');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 10, 24, 0.6)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  panel(ctx, 'PAUSED', ['The Kestrel holds position.', 'P — resume · R — restart the run'], '#7ac8e8');
}

export function drawEnd(ctx, game) {
  const won = game.creditsAtEnd >= CONFIG.creditGoal;
  const lines = [
    won
      ? `Run complete — ${game.creditsAtEnd} credits banked. The Reach is yours.`
      : `Run over — ${game.creditsAtEnd} credits of the ${CONFIG.creditGoal} goal. The Reach keeps its secrets.`,
    `Loads harvested: ${game.harvestedAtEnd} · Sites visited: ${game.sitesAtEnd} · Hull left: ${Math.ceil(game.hullAtEnd)}%`,
    '',
    'R — fly again · the sector resets with the same stars',
  ];
  panel(ctx, won ? 'SALVAGE RUN COMPLETE' : 'MISSION FAILED', lines, won ? '#9ed69a' : '#ff9a7a');
}
