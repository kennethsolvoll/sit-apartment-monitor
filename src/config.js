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

const units = (process.env.UNITS || '')
  .split(',')
  .map((s) => s.trim().toUpperCase())
  .filter(Boolean);

if (units.length === 0) {
  console.error('[ERROR] No units configured. Set UNITS in .env (comma-separated IDs)');
  process.exit(1);
}

const pollIntervalSec = Math.max(10, parseInt(process.env.POLL_INTERVAL || '60', 10));
const alertCooldownMin = Math.max(1, parseInt(process.env.ALERT_COOLDOWN_MINUTES || '30', 10));

const pushoverUserKey = optional('PUSHOVER_USER_KEY');
const pushoverApiToken = optional('PUSHOVER_API_TOKEN');
const pushoverEnabled = !!(pushoverUserKey && pushoverApiToken);

const twilioAccountSid = optional('TWILIO_ACCOUNT_SID');
const twilioAuthToken = optional('TWILIO_AUTH_TOKEN');
const twilioPhoneNumber = optional('TWILIO_PHONE_NUMBER');
const twilioToNumber = optional('TWILIO_TO_NUMBER');
const twilioEnabled = !!(twilioAccountSid && twilioAuthToken && twilioPhoneNumber && twilioToNumber);

if (!pushoverEnabled && !twilioEnabled) {
  console.error('[ERROR] No alert channels configured. Set up Pushover or Twilio credentials in .env');
  process.exit(1);
}

export const config = {
  units,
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

if (!pushoverEnabled) console.warn('[WARN] Pushover not configured — emergency alerts disabled');
if (!twilioEnabled) console.warn('[WARN] Twilio not configured — SMS alerts disabled');
