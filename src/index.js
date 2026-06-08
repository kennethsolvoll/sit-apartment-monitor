import { config } from './config.js';
import { checkAvailability } from './checker.js';
import { shouldAlert, markAlerted, setAvailable, trackedAvailableUnits } from './state.js';
import { sendAlerts } from './alerter.js';

const POLL_INTERVAL = config.pollIntervalMs;
const COOLDOWN = config.alertCooldownMs;

console.log('=== Sit Bolig Monitor ===');
if (config.locations.length) console.log(`Locations: ${config.locations.join(', ')}`);
if (config.units.length) console.log(`Units: ${config.units.join(', ')}`);
if (config.residenceCategories.length) {
  console.log(`Residence categories: ${config.residenceCategories.join(', ')}`);
}
console.log(`Poll interval: ${POLL_INTERVAL / 1000}s`);
console.log(`Alert cooldown: ${COOLDOWN / 60000}min`);
console.log(`Pushover: ${config.pushover ? 'enabled' : 'disabled'}`);
console.log(`Twilio: ${config.twilio ? 'enabled' : 'disabled'}`);
console.log('=========================\n');

async function tick() {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] Checking availability...`);

  // The API filters server-side and returns only currently-available matches.
  const available = await checkAvailability(config);
  const availableIds = new Set(available.map((u) => u.id));

  // Units we thought were available but are no longer in the results have been
  // taken — reset their state so a future reappearance alerts fresh.
  for (const id of trackedAvailableUnits()) {
    if (!availableIds.has(id)) shouldAlert(id, false, COOLDOWN);
  }

  if (available.length === 0) {
    console.log('  No matching units available');
    return;
  }

  for (const unit of available) {
    console.log(`  ${unit.id}: AVAILABLE${unit.availableFrom ? ` (from ${unit.availableFrom.split('T')[0]})` : ''}`);
    setAvailable(unit.id);

    if (shouldAlert(unit.id, true, COOLDOWN)) {
      await sendAlerts(unit.id);
      markAlerted(unit.id);
    }
  }
}

// First check immediately
tick();

// Then poll on interval
const interval = setInterval(tick, POLL_INTERVAL);

// Graceful shutdown
function shutdown(signal) {
  console.log(`\n[${new Date().toISOString()}] Received ${signal}, shutting down...`);
  clearInterval(interval);
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
