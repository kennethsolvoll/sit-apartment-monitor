import Pushover from 'pushover-notifications';
import { config } from './config.js';

let pushoverClient = null;
let twilioClient = null;

if (config.pushover) {
  pushoverClient = new Pushover({
    user: config.pushover.userKey,
    token: config.pushover.apiToken,
  });
}

if (config.twilio) {
  const Twilio = (await import('twilio')).default;
  twilioClient = new Twilio(config.twilio.accountSid, config.twilio.authToken);
}

function unitUrl(unitId) {
  return `https://bolig.sit.no/en/unit/${unitId.toLowerCase()}/`;
}

async function sendPushover(unitId) {
  if (!pushoverClient) return;
  const url = unitUrl(unitId);
  return new Promise((resolve) => {
    try {
      pushoverClient.send(
        {
          title: `Bolig ledig: ${unitId}`,
          message: `Unit ${unitId} is available. Book: ${url}`,
          priority: 2,
          expire: 3600,
          retry: 30,
          sound: 'bugle',
          url,
          url_title: `Book ${unitId}`,
        },
        (err, result) => {
          if (err) {
            console.error(`[ERROR] Pushover failed for ${unitId}:`, err.message);
            resolve(false);
          } else {
            console.log(`[INFO] Pushover alert sent for ${unitId}`);
            resolve(true);
          }
        },
      );
    } catch (err) {
      console.error(`[ERROR] Pushover failed for ${unitId}:`, err.message);
      resolve(false);
    }
  });
}

async function sendSms(unitId) {
  if (!twilioClient) return;
  const url = unitUrl(unitId);
  try {
    await twilioClient.messages.create({
      body: `Bolig alert: ${unitId} is available! ${url}`,
      from: config.twilio.phoneNumber,
      to: config.twilio.toNumber,
    });
    console.log(`[INFO] SMS sent for ${unitId}`);
    return true;
  } catch (err) {
    console.error(`[ERROR] Twilio SMS failed for ${unitId}:`, err.message);
    return false;
  }
}

export async function sendAlerts(unitId) {
  console.log(`[INFO] Sending alerts for ${unitId}...`);
  await Promise.allSettled([sendPushover(unitId), sendSms(unitId)]);
}
