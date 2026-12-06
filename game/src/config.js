// Starforge Salvage — tuning constants. One place for every number the
// game balances on, so a balance pass touches this file and nothing else.
export const CONFIG = {
  worldWidth: 3400,
  worldHeight: 2600,
  viewWidth: 1280,
  viewHeight: 900,

  missionSeconds: 360, // 6:00 on the clock; the clock is the route decision
  creditGoal: 600, // reach this to complete the salvage run

  ship: {
    thrust: 260, // px/s^2 while a thrust key is held
    maxSpeed: 340,
    drag: 0.55, // velocity retained per second with no thrust
    radius: 14,
    fuelCapacity: 100,
    fuelBurnPerSecond: 7.5, // full thrust
    hullMax: 100,
    scanRadius: 420,
    scanCooldownSeconds: 2.5,
  },

  harvest: {
    seconds: 2.2, // hold E near a site to fill its harvest ring
    fuelCost: 3, // landing burn per harvest
  },

  station: {
    refuelPricePerUnit: 0.6, // credits per fuel unit at Waystation Halcyon
    repairPricePerUnit: 0.8, // credits per hull point
  },

  asteroid: {
    count: 46,
    minRadius: 8,
    maxRadius: 26,
    maxSpeed: 26,
    hitDamage: 9,
    hitCooldownSeconds: 0.8,
  },

  starCount: 260,
  flare: { x: 2550, y: 700, radius: 330 }, // solar flare: thrust costs double fuel inside
};
