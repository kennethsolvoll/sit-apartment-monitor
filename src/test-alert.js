import { sendAlerts } from './alerter.js';

console.log('Sending test alert...');
await sendAlerts('TEST-UNIT');
console.log('Done. Check your phone!');
