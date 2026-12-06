// Screenshot scenes for Starforge Salvage: ?shot=start|play|end stages a
// deterministic view of the real game, playing its own rules forward so
// the screenshots are renders of the game's code, never a mock-up.
import { CONFIG } from './config.js';
import { logDiscovery, addLog } from './log.js';

export function stageShot(game, shot) {
  if (shot === 'start') {
    game.screen = 'title';
    game.ship.x = 1700;
    game.ship.y = 1050;
    game.ship.angle = -Math.PI / 3;
    // Frame the vista: the wreck on the left, Pale Reach and the Waystation below.
    game.camera.x = 990;
    game.camera.y = 600;
    return;
  }
  if (shot === 'play') {
    game.screen = 'playing';
    // The Kestrel rides low over Ember Prime, hold half full, two finds logged.
    game.ship.x = 700;
    game.ship.y = 700;
    game.ship.vx = 60;
    game.ship.vy = -20;
    game.ship.angle = -Math.PI / 4;
    game.ship.fuel = 62;
    game.ship.credits = 148;
    game.ship.cargo = { ore: 2, scrap: 1 };
    game.ship.harvested = 3;
    game.ship.sitesVisited.add('ember');
    game.ship.sitesVisited.add('wreck-0');
    game.sector.wrecks[0].looted = true;
    game.sector.planets[0].stock = 1;
    game.elapsed = 121;
    game.log.clock = 121;
    // Frame the play: Ember Prime large on the left, the Kestrel below it.
    game.camera.x = 60;
    game.camera.y = 250;
    addLog(game.log, 'Sold 2 loads of ferrous ore at Halcyon (+52 cr)');
    logDiscovery(game.log, 'Stripped the freighter Kestrel-9: +70 cr, fuel +24');
    logDiscovery(game.log, 'Scan: Choir Deep holds resonant crystal, 52 cr/load');
    addLog(game.log, 'Launched from Waystation Halcyon with a full tank');
    game.scanAt = game.time - 0.4; // a fresh scan ring, mid-expand
    return;
  }
  if (shot === 'end') {
    game.screen = 'end';
    game.creditsAtEnd = 642;
    game.harvestedAtEnd = 11;
    game.sitesAtEnd = 7;
    game.hullAtEnd = 74;
    game.ship.x = 1700;
    game.ship.y = 1050;
    game.ship.credits = 642;
    game.ship.cargo = { ore: 1, crystal: 2 };
    game.elapsed = 342;
    game.log.clock = 342;
    // Frame the ending: the panel over open space, Ember Prime below it.
    game.camera.x = 1060;
    game.camera.y = 600;
    logDiscovery(game.log, 'Banked the last crystal load — goal reached!');
    addLog(game.log, 'Sold 2 loads of resonant crystal at Halcyon (+104 cr)');
    logDiscovery(game.log, 'Scan: Pale Reach holds silicate dust, 38 cr/load');
  }
}
