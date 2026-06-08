import 'dotenv/config';

const required = (name) => {
  const val = process.env[name];
  if (!val) {
    console.error(`[ERROR] Missing required env var: ${name}`);
    process.exit(1);
  }
  return val;
};

const optional = (name) => process.env[name] || null;

const csv = (name) =>
  (process.env[name] || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

// Residence categories that count as apartments (leiligheter), not dorm rooms (hybler).
const APARTMENT_CATEGORIES = ['1-roms', '2-roms', '3-roms', '4-roms', '5-roms', '2rompar'];

const units = csv('UNITS').map((s) => s.toUpperCase());
const locations = csv('LOCATIONS');

if (units.length === 0 && locations.length === 0) {
  console.error('[ERROR] Nothing to monitor. Set LOCATIONS (e.g. Trondheim) or UNITS in .env');
  process.exit(1);
}

// Default to apartments only for broad location-based monitoring. When the user
// names specific UNITS, don't impose a category filter unless they set one
// explicitly (otherwise a named Hybel unit would be filtered out).
const residenceCategories = process.env.RESIDENCE_CATEGORIES
  ? csv('RESIDENCE_CATEGORIES')
  : locations.length > 0
    ? APARTMENT_CATEGORIES
    : [];

const pollIntervalSec = Math.max(10, parseInt(process.env.POLL_INTERVAL || '60', 10));
const alertCooldownMin = Math.max(1, parseInt(process.env.ALERT_COOLDOWN_MINUTES || '30', 10));

const pushoverUserKey = optional('PUSHOVER_USER_KEY');
const pushoverApiToken = optional('PUSHOVER_API_TOKEN');
const pushoverEnabled = !!(pushoverUserKey && pushoverApiToken);

const twilioAccountSid = optional('TWILIO_ACCOUNT_SID');
const twilioAuthToken = optional('TWILIO_AUTH_TOKEN');
const twilioPhoneNumber = optional('TWILIO_PHONE_NUMBER');
const twilioToNumber = optional('TWILIO_TO_NUMBER');

const isPlaceholder = (val) => !val || val.startsWith('your_') || val.startsWith('+1234');
const twilioEnabled =
  !isPlaceholder(twilioAccountSid) &&
  !isPlaceholder(twilioAuthToken) &&
  !isPlaceholder(twilioPhoneNumber) &&
  !isPlaceholder(twilioToNumber);

export const config = {
  units,
  locations,
  residenceCategories,
  pollIntervalMs: pollIntervalSec * 1000,
  alertCooldownMs: alertCooldownMin * 60 * 1000,
  pushover: pushoverEnabled
    ? { userKey: pushoverUserKey, apiToken: pushoverApiToken }
    : null,
  twilio: twilioEnabled
    ? {
        accountSid: twilioAccountSid,
        authToken: twilioAuthToken,
        phoneNumber: twilioPhoneNumber,
        toNumber: twilioToNumber,
      }
    : null,
};

if (!pushoverEnabled) console.warn('[WARN] Pushover not configured — push alerts disabled');
if (!twilioEnabled) console.warn('[WARN] Twilio not configured — SMS alerts disabled');
