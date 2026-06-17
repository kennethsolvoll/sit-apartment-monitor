// Tracks which units have already been alerted, so each unit notifies at most
// once per session. A unit going unavailable and reappearing does NOT re-alert.
const alerted = new Set(); // unitId

export function shouldAlert(unitId) {
  return !alerted.has(unitId);
}

export function markAlerted(unitId) {
  alerted.add(unitId);
}
