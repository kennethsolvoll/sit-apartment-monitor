import { config } from './config.js';
import { checkAvailability } from './checker.js';
import { shouldAlert, markAlerted, setAvailable } from './state.js';
import { sendAlerts } from './alerter.js';

const POLL_INTERVAL = config.pollIntervalMs;
const COOLDOWN = config.alertCooldownMs;

console.log('=== Sit Bolig Monitor ===');
console.log(`Units: ${config.units.join(', ')}`);
console.log(`Poll interval: ${POLL_INTERVAL / 1000}s`);
console.log(`Alert cooldown: ${COOLDOWN / 60000}min`);
console.log(`Pushover: ${config.pushover ? 'enabled' : 'disabled'}`);
console.log(`Twilio: ${config.twilio ? 'enabled' : 'disabled'}`);
console.log('=========================\n');

async function tick() {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] Checking availability...`);

  const results = await checkAvailability(config.units);

  if (results.length === 0) {
    console.log(`[${timestamp}] No results returned`);
    return;
  }

  for (const unit of results) {
    const status = unit.isAvailable ? 'AVAILABLE' : 'unavailable';
    console.log(`  ${unit.id}: ${status}${unit.availableFrom ? ` (from ${unit.availableFrom.split('T')[0]})` : ''}`);

    if (unit.isAvailable) {
      setAvailable(unit.id);
    }

    if (shouldAlert(unit.id, unit.isAvailable, COOLDOWN)) {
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
