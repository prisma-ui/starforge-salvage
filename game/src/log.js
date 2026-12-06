// The captain's log: what was found, when, in the order it happened.
// The HUD shows the newest entries; a discovery that changes the next
// move is worth logging, a routine burn is not.
export function createLog() {
  return { entries: [], clock: 0 };
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function addLog(log, text, kind = 'info') {
  log.entries.unshift({ time: formatClock(log.clock), text, kind });
  if (log.entries.length > 6) log.entries.length = 6;
}

export function logDiscovery(log, text) {
  addLog(log, text, 'find');
}

export function logWarning(log, text) {
  addLog(log, text, 'warn');
}
