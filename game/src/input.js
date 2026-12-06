// Keyboard and mouse for Starforge Salvage. Arrow keys / WASD thrust,
// Space scans, E harvests or docks, P pauses, M mutes, R restarts,
// Enter starts. A mouse click drops a nav ping on the map.
export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    scanPressed: false,
    harvestHeld: false,
    pausePressed: false,
    mutePressed: false,
    restartPressed: false,
    startPressed: false,
    click: null, // {x, y} in canvas pixels, consumed by the game loop
    mouse: { x: 0, y: 0 },
  };

  const keyMap = {
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    const held = keyMap[event.code];
    if (held) input[held] = true;
    if (event.code === 'Space' && !event.repeat) input.scanPressed = true;
    if (event.code === 'KeyE') input.harvestHeld = true;
    if (event.code === 'KeyP' && !event.repeat) input.pausePressed = true;
    if (event.code === 'KeyM' && !event.repeat) input.mutePressed = true;
    if (event.code === 'KeyR' && !event.repeat) input.restartPressed = true;
    if (event.code === 'Enter' && !event.repeat) input.startPressed = true;
  });

  window.addEventListener('keyup', (event) => {
    const held = keyMap[event.code];
    if (held) input[held] = false;
    if (event.code === 'KeyE') input.harvestHeld = false;
  });

  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
    input.harvestHeld = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });

  return input;
}
