// Tracks last alert time and previous availability per unit
const state = new Map(); // unitId -> { lastAlertTime: number|null, wasAvailable: boolean }

export function shouldAlert(unitId, isAvailable, cooldownMs) {
  const entry = state.get(unitId);

  // Unit went back to unavailable — reset so next availability triggers fresh
  if (!isAvailable) {
    if (entry?.wasAvailable) {
      state.set(unitId, { lastAlertTime: null, wasAvailable: false });
    }
    return false;
  }

  // Unit is available
  if (!entry || !entry.wasAvailable) {
    // Newly available — always alert
    return true;
  }

  // Was already available — check cooldown
  if (!entry.lastAlertTime) return true;
  return Date.now() - entry.lastAlertTime > cooldownMs;
}

export function markAlerted(unitId) {
  const entry = state.get(unitId);
  state.set(unitId, {
    lastAlertTime: Date.now(),
    wasAvailable: entry?.wasAvailable ?? true,
  });
}

// Unit IDs currently believed to be available (used to detect ones that
// dropped out of the latest results, i.e. became unavailable).
export function trackedAvailableUnits() {
  const ids = [];
  for (const [id, entry] of state) {
    if (entry.wasAvailable) ids.push(id);
  }
  return ids;
}

export function setAvailable(unitId) {
  const entry = state.get(unitId);
  state.set(unitId, {
    lastAlertTime: entry?.lastAlertTime ?? null,
    wasAvailable: true,
  });
}
