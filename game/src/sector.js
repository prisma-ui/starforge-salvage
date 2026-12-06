// The Kestrel Reach sector: every place worth flying to, generated once
// from a seed. Planets and wrecks hold the resources; the Waystation is
// the only place to buy fuel and hull back.
import { CONFIG } from './config.js';
import { mulberry32, range, pick } from './random.js';

export const PLANET_TYPES = {
  ember: { name: 'Ember', color: '#e07840', ring: '#f0a35e', resource: 'ferrous ore', unit: 'ore' },
  frost: { name: 'Frost', color: '#7fb8d8', ring: '#b8dcec', resource: 'glacier ice', unit: 'ice' },
  verdant: { name: 'Verdant', color: '#69b06a', ring: '#9ed69a', resource: 'spore cultures', unit: 'spores' },
  rust: { name: 'Rust', color: '#b06048', ring: '#d08a6a', resource: 'scrap metal', unit: 'scrap' },
  pale: { name: 'Pale', color: '#cfc8b8', ring: '#efe8d8', resource: 'silicate dust', unit: 'dust' },
  choir: { name: 'Choir', color: '#9a86d8', ring: '#c0aef0', resource: 'resonant crystal', unit: 'crystal' },
};

export function buildSector(seed) {
  const rng = mulberry32(seed);
  const planets = [];
  const spots = [
    { key: 'ember', x: 620, y: 520, radius: 92, value: 26 },
    { key: 'frost', x: 2650, y: 480, radius: 78, value: 30 },
    { key: 'verdant', x: 2900, y: 1980, radius: 104, value: 34 },
    { key: 'rust', x: 700, y: 2050, radius: 84, value: 24 },
    { key: 'pale', x: 1650, y: 1250, radius: 66, value: 38 },
    { key: 'choir', x: 1750, y: 320, radius: 58, value: 52 },
  ];
  for (const spot of spots) {
    const type = PLANET_TYPES[spot.key];
    planets.push({
      id: spot.key,
      name: `${type.name} ${pick(rng, ['Prime', 'Minor', 'Reach', 'Deep'])}`,
      x: spot.x,
      y: spot.y,
      radius: spot.radius,
      color: type.color,
      ring: type.ring,
      resource: type.resource,
      unit: type.unit,
      value: spot.value, // credits per harvested load
      stock: 3, // loads left before the site is tapped out
      seedOffset: rng() * Math.PI * 2,
    });
  }

  const station = {
    id: 'waystation',
    name: 'Waystation Halcyon',
    x: 1700,
    y: 1300,
    radius: 46,
    color: '#e8c85a',
  };

  const wrecks = [];
  const wreckNames = ['Derelict freighter Kestrel-9', 'Lost surveyor Ashen Star', 'Broken hauler Gullwing'];
  const wreckSpots = [
    { x: 1150, y: 900, value: 70 },
    { x: 2350, y: 1650, value: 85 },
    { x: 3050, y: 1150, value: 60 },
  ];
  for (let i = 0; i < wreckSpots.length; i++) {
    wrecks.push({
      id: `wreck-${i}`,
      name: wreckNames[i],
      x: wreckSpots[i].x,
      y: wreckSpots[i].y,
      radius: 30,
      value: wreckSpots[i].value, // one-time salvage, credits
      fuelCache: 18 + Math.floor(rng() * 14), // fuel found in its tanks
      looted: false,
    });
  }

  const asteroids = [];
  for (let i = 0; i < CONFIG.asteroid.count; i++) {
    const angle = rng() * Math.PI * 2;
    asteroids.push({
      x: range(rng, 120, CONFIG.worldWidth - 120),
      y: range(rng, 120, CONFIG.worldHeight - 120),
      radius: range(rng, CONFIG.asteroid.minRadius, CONFIG.asteroid.maxRadius),
      vx: Math.cos(angle) * range(rng, 6, CONFIG.asteroid.maxSpeed),
      vy: Math.sin(angle) * range(rng, 6, CONFIG.asteroid.maxSpeed),
      spin: range(rng, -0.6, 0.6),
      rot: rng() * Math.PI * 2,
      shade: 0.55 + rng() * 0.3,
    });
  }

  const stars = [];
  for (let i = 0; i < CONFIG.starCount; i++) {
    stars.push({
      x: rng() * CONFIG.worldWidth,
      y: rng() * CONFIG.worldHeight,
      size: range(rng, 0.6, 2.4),
      twinkle: range(rng, 0, Math.PI * 2),
      warm: rng() < 0.22,
    });
  }

  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * CONFIG.worldWidth,
      y: rng() * CONFIG.worldHeight,
      radius: range(rng, 260, 520),
      hue: pick(rng, ['84, 60, 140', '40, 80, 140', '140, 60, 90']),
    });
  }

  return { seed, planets, station, wrecks, asteroids, stars, nebulae };
}

export function nearestSite(sector, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  const consider = (site, kind) => {
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < bestDistance) {
      bestDistance = d;
      best = { site, kind, distance: d };
    }
  };
  for (const planet of sector.planets) consider(planet, 'planet');
  for (const wreck of sector.wrecks) consider(wreck, 'wreck');
  consider(sector.station, 'station');
  return best;
}
