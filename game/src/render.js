// Canvas rendering for Starforge Salvage: the sector, the ship and the
// effects. Everything is drawn in world coordinates through one camera
// transform, so the HUD (hud.js) can draw in screen coordinates after.
import { CONFIG } from './config.js';

export function createCamera() {
  return { x: 0, y: 0 };
}

export function updateCamera(camera, ship, viewWidth, viewHeight) {
  const targetX = ship.x - viewWidth / 2;
  const targetY = ship.y - viewHeight / 2;
  camera.x += (targetX - camera.x) * 0.12;
  camera.y += (targetY - camera.y) * 0.12;
  camera.x = Math.max(-80, Math.min(CONFIG.worldWidth - viewWidth + 80, camera.x));
  camera.y = Math.max(-80, Math.min(CONFIG.worldHeight - viewHeight + 80, camera.y));
}

export function drawWorld(ctx, game, time) {
  const { sector, ship, particles, navPing } = game;
  const camera = game.camera;

  // Deep space.
  ctx.fillStyle = '#060a18';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // Nebulae: soft coloured clouds, drawn first so everything sits on them.
  for (const nebula of sector.nebulae) {
    const gradient = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
    gradient.addColorStop(0, `rgba(${nebula.hue}, 0.16)`);
    gradient.addColorStop(1, `rgba(${nebula.hue}, 0)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(nebula.x, nebula.y, nebula.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stars, twinkling slowly.
  for (const star of sector.stars) {
    const alpha = 0.35 + 0.45 * Math.abs(Math.sin(time * 0.7 + star.twinkle));
    ctx.fillStyle = star.warm ? `rgba(255, 220, 170, ${alpha})` : `rgba(220, 235, 255, ${alpha})`;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }

  // Solar flare zone: a hazard that doubles fuel burn inside it.
  const flare = CONFIG.flare;
  const flareGradient = ctx.createRadialGradient(flare.x, flare.y, 0, flare.x, flare.y, flare.radius);
  const pulse = 0.1 + 0.05 * Math.sin(time * 2.2);
  flareGradient.addColorStop(0, `rgba(255, 120, 40, ${pulse + 0.08})`);
  flareGradient.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = flareGradient;
  ctx.beginPath();
  ctx.arc(flare.x, flare.y, flare.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 150, 70, 0.35)';
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(flare.x, flare.y, flare.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 180, 110, 0.8)';
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SOLAR FLARE — thrust burns double fuel', flare.x, flare.y - flare.radius - 10);

  // Planets: a shaded disc, a ring, a name and what it yields.
  for (const planet of sector.planets) {
    const shade = ctx.createRadialGradient(
      planet.x - planet.radius * 0.35, planet.y - planet.radius * 0.35, planet.radius * 0.1,
      planet.x, planet.y, planet.radius,
    );
    shade.addColorStop(0, planet.ring);
    shade.addColorStop(0.55, planet.color);
    shade.addColorStop(1, '#0a0d1a');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface speckle, seeded by the planet's own offset.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    for (let i = 0; i < 7; i++) {
      const a = planet.seedOffset + (i * Math.PI * 2) / 7;
      const r = planet.radius * (0.35 + ((i * 37) % 50) / 100);
      ctx.beginPath();
      ctx.arc(planet.x + Math.cos(a) * r, planet.y + Math.sin(a) * r, planet.radius * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = planet.ring;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(planet.x, planet.y, planet.radius * 1.35, planet.radius * 0.32, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e8ecff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(planet.name, planet.x, planet.y - planet.radius - 22);
    ctx.font = '11px monospace';
    ctx.fillStyle = planet.stock > 0 ? '#9ed69a' : '#8a8fa8';
    ctx.fillText(
      planet.stock > 0 ? `${planet.resource} — ${planet.value} cr/load · ${planet.stock} left` : `${planet.resource} — tapped out`,
      planet.x, planet.y - planet.radius - 8,
    );
  }

  // Waystation Halcyon: the only fuel and repairs in the Reach.
  const station = sector.station;
  ctx.strokeStyle = station.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(station.x, station.y, station.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(station.x, station.y, station.radius * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(station.x - station.radius - 14, station.y);
  ctx.lineTo(station.x + station.radius + 14, station.y);
  ctx.moveTo(station.x, station.y - station.radius - 14);
  ctx.lineTo(station.x, station.y + station.radius + 14);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = '#f4e2a0';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(station.name, station.x, station.y - station.radius - 22);
  ctx.font = '11px monospace';
  ctx.fillStyle = '#c8b878';
  ctx.fillText('fuel · repairs · sell cargo', station.x, station.y - station.radius - 8);

  // Wrecks: broken hulls holding one-time salvage and fuel.
  for (const wreck of sector.wrecks) {
    ctx.save();
    ctx.translate(wreck.x, wreck.y);
    ctx.rotate(0.5);
    ctx.fillStyle = wreck.looted ? '#3a3f55' : '#8a7a5a';
    ctx.fillRect(-26, -8, 52, 16);
    ctx.fillStyle = wreck.looted ? '#2c3040' : '#6a5c42';
    ctx.fillRect(8, -14, 18, 10);
    ctx.strokeStyle = wreck.looted ? '#4a5068' : '#e8c85a';
    ctx.strokeRect(-26, -8, 52, 16);
    ctx.restore();
    ctx.fillStyle = '#e8ecff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(wreck.name, wreck.x, wreck.y - 34);
    ctx.font = '11px monospace';
    ctx.fillStyle = wreck.looted ? '#8a8fa8' : '#e8c85a';
    ctx.fillText(wreck.looted ? 'stripped bare' : `salvage ${wreck.value} cr · fuel +${wreck.fuelCache}`, wreck.x, wreck.y - 20);
  }

  // Asteroids: grey tumbling rock, the only thing that hurts the hull.
  for (const rock of sector.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = `rgba(140, 140, 155, ${rock.shade})`;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = rock.radius * (0.8 + 0.2 * Math.sin(i * 2.7 + rock.rot));
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Nav ping: where the captain clicked on the map.
  if (navPing) {
    const age = time - navPing.at;
    if (age < 3) {
      ctx.strokeStyle = `rgba(120, 200, 255, ${1 - age / 3})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(navPing.x, navPing.y, 12 + age * 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  // Scan ring, expanding from the ship while a scan is fresh.
  if (game.scanAt >= 0 && time - game.scanAt < 0.9) {
    const progress = (time - game.scanAt) / 0.9;
    ctx.strokeStyle = `rgba(120, 220, 255, ${0.8 * (1 - progress)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 30 + progress * CONFIG.ship.scanRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  drawShip(ctx, ship, time);

  // Particles: thrust sparks and harvest motes.
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

export function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Hull: a pointed salvage cutter with a gold stripe.
  ctx.fillStyle = '#c8d2e8';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.fillRect(-2, -8, 4, 12);
  ctx.fillStyle = '#2a3350';
  ctx.beginPath();
  ctx.arc(0, -6, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Thrust flame, flickering while burning.
  if (ship.thrusting) {
    const flicker = 12 + Math.sin(time * 40) * 5;
    ctx.fillStyle = 'rgba(255, 170, 60, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flicker + 8);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Harvest ring, filling while E is held near a site.
  if (ship.harvestProgress > 0 && ship.harvestProgress < 1) {
    ctx.strokeStyle = 'rgba(160, 230, 150, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 30, -Math.PI / 2, -Math.PI / 2 + ship.harvestProgress * Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}
