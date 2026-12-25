// Sends Eric a Telegram message when a student asks for a recommendation.
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { defineSecret, defineString } from 'firebase-functions/params';

const botToken = defineSecret('TELEGRAM_BOT_TOKEN');
const chatId = defineString('TELEGRAM_CHAT_ID', { description: 'Your own Telegram ID, where alerts go' });
const inbox = 'https://eric-han.com/inbox';
const api = process.env.TELEGRAM_API || 'https://api.telegram.org';  // set only when testing

export const alertEric = onDocumentCreated(
  // The region must match the Firestore database. maxInstances caps the cost.
  { document: 'requests/{id}', region: 'asia-southeast1', secrets: [botToken], maxInstances: 2 },
  async event => {
    const { name, email, telegram } = event.data.data();
    const who = [name, telegram && `@${telegram}`, email].filter(Boolean).join(', ') || 'Someone on Telegram';
    const response = await fetch(`${api}/bot${botToken.value().trim()}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId.value(), text: `New recommendation request from ${who}.\n${inbox}` }),
    });
    // The request itself is already saved, so a failed alert loses nothing.
    if (!response.ok) console.error('Telegram did not accept the alert:', response.status, await response.text());
  },
);
