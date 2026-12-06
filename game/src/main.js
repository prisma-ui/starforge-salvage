// Starforge Salvage — the game itself: boot, loop, rules. The ship flies
// the Kestrel Reach, a seeded sector of six planets, three wrecks and one
// waystation. Harvest loads, sell them at the station, bank 600 credits
// before the 6:00 clock runs out, and mind the asteroids and your fuel.
import { CONFIG } from './config.js';
import { buildSector, nearestSite } from './sector.js';
import { createShip, updateShip, damageShip, cargoLoads } from './ship.js';
import { createInput } from './input.js';
import { createLog, addLog, logDiscovery, logWarning, formatClock } from './log.js';
import { createSound, playScan, playHarvest, playDock, playHit, playAlarm, playWin } from './sound.js';
import { createCamera, updateCamera, drawWorld } from './render.js';
import { drawHud, drawTitle, drawPaused, drawEnd } from './hud.js';
import { stageShot } from './shots.js';
import { distance, clamp } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.viewWidth;
canvas.height = CONFIG.viewHeight;

const input = createInput(canvas);
const sound = createSound();

function newGame() {
  return {
    sector: buildSector(1),
    ship: createShip(),
    log: createLog(),
    camera: createCamera(),
    particles: [],
    screen: 'title', // title | playing | paused | end
    time: 0,
    elapsed: 0, // mission clock, only while playing
    scanAt: -99,
    scanCooldownUntil: 0,
    navPing: null,
    prompt: '',
    creditsAtEnd: 0,
    harvestedAtEnd: 0,
    sitesAtEnd: 0,
    hullAtEnd: 0,
    won: false,
    lowFuelWarned: false,
  };
}

let game = newGame();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) stageShot(game, shot);

function spawnParticles(x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.4 + Math.random() * 0.8);
    game.particles.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      color,
    });
  }
}

function updateParticles(dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

function doScan() {
  if (game.time < game.scanCooldownUntil) return;
  game.scanCooldownUntil = game.time + CONFIG.ship.scanCooldownSeconds;
  game.scanAt = game.time;
  playScan(sound);
  const found = [];
  for (const planet of game.sector.planets) {
    if (distance(game.ship.x, game.ship.y, planet.x, planet.y) < CONFIG.ship.scanRadius + planet.radius) {
      found.push(planet.stock > 0
        ? `${planet.name}: ${planet.resource}, ${planet.value} cr/load`
        : `${planet.name}: tapped out`);
    }
  }
  for (const wreck of game.sector.wrecks) {
    if (!wreck.looted && distance(game.ship.x, game.ship.y, wreck.x, wreck.y) < CONFIG.ship.scanRadius + wreck.radius) {
      found.push(`${wreck.name}: salvage ${wreck.value} cr, fuel +${wreck.fuelCache}`);
    }
  }
  if (distance(game.ship.x, game.ship.y, game.sector.station.x, game.sector.station.y) < CONFIG.ship.scanRadius + 120) {
    found.push('Waystation Halcyon: fuel and repairs for credits');
  }
  if (found.length === 0) {
    addLog(game.log, 'Scan: nothing in range — fly on');
  } else {
    for (const line of found) logDiscovery(game.log, `Scan: ${line}`);
  }
}

function sellCargo() {
  const ship = game.ship;
  let value = 0;
  for (const planet of game.sector.planets) {
    const loads = ship.cargo[planet.unit] || 0;
    value += loads * planet.value;
  }
  if (value > 0) {
    ship.cargo = {};
    ship.credits += value;
    addLog(game.log, `Sold cargo at Halcyon (+${value} cr)`);
    playDock(sound);
  }
  return value;
}

function refuelAndRepair() {
  const ship = game.ship;
  // Fuel: buy as much as the captain can afford, even when a full tank
  // is out of reach — a stranded ship with credits is worse than a
  // half-full tank. Repairs take what is left after fuel.
  const fuelNeeded = Math.ceil(CONFIG.ship.fuelCapacity - ship.fuel);
  if (fuelNeeded > 0) {
    const affordableUnits = Math.min(fuelNeeded, Math.floor(ship.credits / CONFIG.station.refuelPricePerUnit));
    if (affordableUnits > 0) {
      const cost = Math.floor(affordableUnits * CONFIG.station.refuelPricePerUnit);
      ship.credits -= cost;
      ship.fuel = Math.min(CONFIG.ship.fuelCapacity, ship.fuel + affordableUnits);
      addLog(game.log, `Refuelled ${affordableUnits} units at Halcyon (−${cost} cr)`);
    }
  }
  const hullNeeded = Math.ceil(CONFIG.ship.hullMax - ship.hull);
  if (hullNeeded > 0) {
    const affordableHull = Math.min(hullNeeded, Math.floor(ship.credits / CONFIG.station.repairPricePerUnit));
    if (affordableHull > 0) {
      const cost = Math.floor(affordableHull * CONFIG.station.repairPricePerUnit);
      ship.credits -= cost;
      ship.hull = Math.min(CONFIG.ship.hullMax, ship.hull + affordableHull);
      addLog(game.log, `Hull patched ${affordableHull} points at Halcyon (−${cost} cr)`);
    }
  }
}

function updateHarvest(dt) {
  const ship = game.ship;
  const near = nearestSite(game.sector, ship.x, ship.y, 40);
  ship.harvestProgress = ship.harvestProgress || 0;
  if (!near || near.kind === 'station') {
    ship.harvestProgress = 0;
    return;
  }
  if (near.kind === 'wreck') {
    if (near.site.looted) {
      ship.harvestProgress = 0;
      return;
    }
    if (input.harvestHeld) {
      ship.harvestProgress += dt / CONFIG.harvest.seconds;
      if (ship.harvestProgress >= 1) {
        ship.harvestProgress = 0;
        near.site.looted = true;
        ship.credits += near.site.value;
        ship.fuel = Math.min(CONFIG.ship.fuelCapacity, ship.fuel + near.site.fuelCache);
        ship.sitesVisited.add(near.site.id);
        logDiscovery(game.log, `Stripped ${near.site.name}: +${near.site.value} cr, fuel +${near.site.fuelCache}`);
        spawnParticles(near.site.x, near.site.y, '#e8c85a', 22, 90);
        playHarvest(sound);
      }
    } else {
      ship.harvestProgress = Math.max(0, ship.harvestProgress - dt * 2);
    }
    return;
  }
  // Planet: hold E to fill the ring, then a load goes in the hold.
  const planet = near.site;
  if (planet.stock <= 0) {
    ship.harvestProgress = 0;
    return;
  }
  if (input.harvestHeld) {
    ship.harvestProgress += dt / CONFIG.harvest.seconds;
    if (ship.harvestProgress >= 1) {
      ship.harvestProgress = 0;
      planet.stock -= 1;
      ship.cargo[planet.unit] = (ship.cargo[planet.unit] || 0) + 1;
      ship.harvested += 1;
      ship.fuel = Math.max(0, ship.fuel - CONFIG.harvest.fuelCost);
      ship.sitesVisited.add(planet.id);
      logDiscovery(game.log, `Harvested ${planet.resource} on ${planet.name} (+1 ${planet.unit})`);
      spawnParticles(ship.x, ship.y, '#9ed69a', 18, 80);
      playHarvest(sound);
    }
  } else {
    ship.harvestProgress = Math.max(0, ship.harvestProgress - dt * 2);
  }
}

function updatePrompt() {
  const ship = game.ship;
  const near = nearestSite(game.sector, ship.x, ship.y, 40);
  if (!near) {
    game.prompt = ship.fuel < 20 ? 'Low fuel — burn gently, Halcyon is your only pump' : '';
    return;
  }
  if (near.kind === 'station') {
    game.prompt = 'Docked at Waystation Halcyon — E sells cargo, fuel and repairs are automatic';
    return;
  }
  if (near.kind === 'wreck') {
    game.prompt = near.site.looted ? `${near.site.name} — stripped bare` : `Hold E — strip ${near.site.name} for salvage and fuel`;
    return;
  }
  const planet = near.site;
  game.prompt = planet.stock > 0
    ? `Hold E — harvest ${planet.resource} on ${planet.name} (${planet.value} cr/load)`
    : `${planet.name} is tapped out — try another world`;
}

function updateAsteroids(dt) {
  const ship = game.ship;
  for (const rock of game.sector.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    if (rock.x < -40) rock.x = CONFIG.worldWidth + 40;
    if (rock.x > CONFIG.worldWidth + 40) rock.x = -40;
    if (rock.y < -40) rock.y = CONFIG.worldHeight + 40;
    if (rock.y > CONFIG.worldHeight + 40) rock.y = -40;
    if (distance(ship.x, ship.y, rock.x, rock.y) < rock.radius + CONFIG.ship.radius - 2) {
      if (damageShip(ship, CONFIG.asteroid.hitDamage, game.time)) {
        logWarning(game.log, `Asteroid strike! Hull ${Math.ceil(ship.hull)}%`);
        spawnParticles(ship.x, ship.y, '#ff9a7a', 20, 120);
        playHit(sound);
        // Knock the ship away from the rock.
        const away = Math.atan2(ship.y - rock.y, ship.x - rock.x);
        ship.vx += Math.cos(away) * 160;
        ship.vy += Math.sin(away) * 160;
      }
    }
  }
}

function endRun(won) {
  game.screen = 'end';
  game.won = won;
  game.creditsAtEnd = game.ship.credits;
  game.harvestedAtEnd = game.ship.harvested;
  game.sitesAtEnd = game.ship.sitesVisited.size;
  game.hullAtEnd = game.ship.hull;
  if (won) {
    logDiscovery(game.log, `Banked the last load — goal of ${CONFIG.creditGoal} cr reached!`);
    playWin(sound);
  } else if (game.ship.hull <= 0) {
    logWarning(game.log, 'Hull breached — the Kestrel is adrift');
    playAlarm(sound);
  } else if (game.ship.fuel <= 0) {
    logWarning(game.log, 'Tanks dry — the Kestrel drifts in the dark');
    playAlarm(sound);
  } else {
    logWarning(game.log, 'The clock ran out over the Reach');
    playAlarm(sound);
  }
}

function step(dt) {
  game.time += dt;
  game.log.clock = game.elapsed;

  if (input.mutePressed) {
    input.mutePressed = false;
    sound.muted = !sound.muted;
  }
  if (input.restartPressed) {
    input.restartPressed = false;
    if (game.screen !== 'title') game = newGame();
    return;
  }

  if (game.screen === 'title') {
    updateCamera(game.camera, game.ship, CONFIG.viewWidth, CONFIG.viewHeight);
    if (input.startPressed) {
      input.startPressed = false;
      game.screen = 'playing';
      addLog(game.log, 'Launched from Waystation Halcyon with a full tank');
    }
    return;
  }

  if (game.screen === 'paused') {
    if (input.pausePressed || input.startPressed) {
      input.pausePressed = false;
      input.startPressed = false;
      game.screen = 'playing';
    }
    return;
  }

  if (game.screen === 'end') return;

  // Playing.
  if (input.pausePressed) {
    input.pausePressed = false;
    game.screen = 'paused';
    return;
  }
  if (input.startPressed) input.startPressed = false;

  game.elapsed += dt;
  if (input.scanPressed) {
    input.scanPressed = false;
    doScan();
  }
  if (input.click) {
    game.navPing = { x: input.click.x + game.camera.x, y: input.click.y + game.camera.y, at: game.time };
    input.click = null;
  }

  const wasThrusting = updateShip(game.ship, input, dt, game.time);
  if (wasThrusting && Math.random() < dt * 30) {
    const back = game.ship.angle + Math.PI / 2;
    spawnParticles(
      game.ship.x + Math.cos(back) * 14,
      game.ship.y + Math.sin(back) * 14,
      '#ffb03a', 1, 40,
    );
  }
  updateAsteroids(dt);
  updateHarvest(dt);
  updateParticles(dt);
  updateCamera(game.camera, game.ship, CONFIG.viewWidth, CONFIG.viewHeight);
  updatePrompt();

  // Docked at the station: selling and servicing happen on their own.
  const near = nearestSite(game.sector, game.ship.x, game.ship.y, 10);
  if (near && near.kind === 'station') {
    if (cargoLoads(game.ship) > 0) sellCargo();
    refuelAndRepair();
  }

  if (!game.lowFuelWarned && game.ship.fuel < 20) {
    game.lowFuelWarned = true;
    logWarning(game.log, 'Fuel below 20 — make for Halcyon or a wreck');
    playAlarm(sound);
  }
  if (game.ship.fuel >= 25) game.lowFuelWarned = false;

  if (game.ship.credits >= CONFIG.creditGoal) endRun(true);
  else if (game.ship.hull <= 0) endRun(false);
  else if (game.ship.fuel <= 0 && Math.hypot(game.ship.vx, game.ship.vy) < 12) endRun(false);
  else if (game.elapsed >= CONFIG.missionSeconds) endRun(false);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  ctx.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  drawWorld(ctx, game, game.time);
  drawHud(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  if (game.screen === 'paused') drawPaused(ctx);
  if (game.screen === 'end') drawEnd(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
