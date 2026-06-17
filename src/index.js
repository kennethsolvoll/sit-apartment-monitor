import { config } from './config.js';
import { checkAvailability } from './checker.js';
import { shouldAlert, markAlerted } from './state.js';
import { sendAlerts } from './alerter.js';

const POLL_INTERVAL = config.pollIntervalMs;

console.log('=== Sit Bolig Monitor ===');
if (config.locations.length) console.log(`Locations: ${config.locations.join(', ')}`);
if (config.units.length) console.log(`Units: ${config.units.join(', ')}`);
if (config.residenceCategories.length) {
  console.log(`Residence categories: ${config.residenceCategories.join(', ')}`);
}
console.log(`Poll interval: ${POLL_INTERVAL / 1000}s`);
console.log(`Pushover: ${config.pushover ? 'enabled' : 'disabled'}`);
console.log(`Twilio: ${config.twilio ? 'enabled' : 'disabled'}`);
console.log('=========================\n');

async function tick() {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] Checking availability...`);

  // The API filters server-side and returns only currently-available matches.
  const available = await checkAvailability(config);

  if (available.length === 0) {
    console.log('  No matching units available');
    return;
  }

  for (const unit of available) {
    console.log(`  ${unit.id}: AVAILABLE${unit.availableFrom ? ` (from ${unit.availableFrom.split('T')[0]})` : ''}`);

    // Alert once per unit; reappearances are not re-alerted.
    if (shouldAlert(unit.id)) {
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
