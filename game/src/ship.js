// The salvage ship Kestrel: position, velocity, fuel, hull and cargo.
// Thrust burns fuel; drift costs nothing. The flare zone doubles the burn.
import { CONFIG } from './config.js';
import { clamp, distance } from './random.js';

export function createShip() {
  return {
    x: CONFIG.worldWidth / 2,
    y: CONFIG.worldHeight / 2 + 260, // launches beside Waystation Halcyon
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up
    fuel: CONFIG.ship.fuelCapacity,
    hull: CONFIG.ship.hullMax,
    cargo: {}, // unit -> loads carried
    credits: 0,
    harvested: 0, // loads harvested this run
    sitesVisited: new Set(),
    lastHitAt: -99,
    thrusting: false,
    inFlare: false,
  };
}

export function updateShip(ship, input, dt, time) {
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  const hasThrust = (ax !== 0 || ay !== 0) && ship.fuel > 0;
  ship.thrusting = hasThrust;
  if (hasThrust) {
    const len = Math.hypot(ax, ay);
    ax /= len;
    ay /= len;
    const flare = distance(ship.x, ship.y, CONFIG.flare.x, CONFIG.flare.y) < CONFIG.flare.radius;
    ship.inFlare = flare;
    const burn = CONFIG.ship.fuelBurnPerSecond * dt * (flare ? 2 : 1);
    ship.fuel = Math.max(0, ship.fuel - burn);
    ship.vx += ax * CONFIG.ship.thrust * dt;
    ship.vy += ay * CONFIG.ship.thrust * dt;
    ship.angle = Math.atan2(ay, ax);
  } else {
    ship.inFlare = distance(ship.x, ship.y, CONFIG.flare.x, CONFIG.flare.y) < CONFIG.flare.radius;
  }
  // Drag: velocity decays toward stillness, so the ship drifts then settles.
  const retain = Math.pow(CONFIG.ship.drag, dt);
  ship.vx *= retain;
  ship.vy *= retain;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.ship.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.ship.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.ship.maxSpeed;
  }
  ship.x = clamp(ship.x + ship.vx * dt, 24, CONFIG.worldWidth - 24);
  ship.y = clamp(ship.y + ship.vy * dt, 24, CONFIG.worldHeight - 24);
  if (ship.x <= 24 || ship.x >= CONFIG.worldWidth - 24) ship.vx = 0;
  if (ship.y <= 24 || ship.y >= CONFIG.worldHeight - 24) ship.vy = 0;
  return hasThrust;
}

export function cargoLoads(ship) {
  return Object.values(ship.cargo).reduce((sum, n) => sum + n, 0);
}

export function damageShip(ship, amount, time) {
  if (time - ship.lastHitAt < CONFIG.asteroid.hitCooldownSeconds) return false;
  ship.lastHitAt = time;
  ship.hull = Math.max(0, ship.hull - amount);
  return true;
}
