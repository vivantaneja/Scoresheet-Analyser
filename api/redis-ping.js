'use strict';

const { handleSchedule } = require('@vercel/schedules');
const { setTimeout: delay } = require('node:timers/promises');

// Vercel invokes this private function directly. No browser session or game key is involved.
exports.POST = handleSchedule(async () => {
  const url = process.env.SCORESHEET_REDIS_REST_URL?.trim();
  const token = process.env.SCORESHEET_REDIS_REST_TOKEN?.trim();
  if (!url || !token) throw new Error('Missing production Redis configuration');

  for (const wait of [0, 1000, 3000]) {
    if (wait) await delay(wait);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(['PING']),
        redirect: 'error',
        signal: AbortSignal.timeout(5000)
      });
      if (response.ok && (await response.json()).result === 'PONG') {
        console.log('Scoresheet Redis health check received PONG');
        return;
      }
      if (response.status === 401 || response.status === 403) break;
    } catch {
      // Retry short outages without logging provider payloads or connection details.
    }
  }
  throw new Error('Scoresheet Redis health check failed');
});
