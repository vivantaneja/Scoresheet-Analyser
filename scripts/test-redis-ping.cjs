const test = require('node:test');
const assert = require('node:assert/strict');
const { POST } = require('../api/redis-ping');
const config = require('../vercel.json');

const event = () => new Request('https://example.invalid', {
  method: 'POST',
  headers: {
    'ce-specversion':'1.0', 'ce-type':'com.vercel.schedule.v1beta',
    'ce-source':'test', 'ce-id':'test', 'ce-vssscheduledat':'2026-12-28T09:00:00Z',
    'ce-vssscheduleid':'test', 'ce-vssschedulename':'redis-ping', 'ce-vssnamespace':'default',
    'ce-vssschedulesource':'static', 'ce-vssexpression':'0 9 * * 1'
  }
});

test('weekly Redis check is private and limited to PING', async t => {
  const schedule = config.schedules['redis-ping'];
  assert.equal(schedule.schedule, '0 9 * * 1');
  assert.equal(schedule.timezone, 'UTC');
  assert.equal(schedule.function, 'api/redis-ping');
  assert.deepEqual(config.functions[schedule.function + '.js'].experimentalTriggers, [{type:'schedule/v1beta'}]);
  assert.ok(config.rewrites.every(rule => rule.destination !== '/' + schedule.function));

  const env = process.env;
  t.after(() => { process.env = env; });
  process.env = { UPSTASH_REDIS_REST_TOKEN:'unused', UPSTASH_REDIS_REST_URL:'https://unused.invalid' };
  const calls = [];
  const statuses = [503, 200, 401];
  t.mock.method(global, 'fetch', async (url, options) => {
    calls.push([url, options]);
    const status = statuses.shift();
    return Response.json(status === 200 ? {result:'PONG'} : {error:'private'}, {status});
  });
  assert.equal((await POST(new Request('https://example.invalid'))).status, 400);
  await assert.rejects(POST(event()), /Missing production Redis/);
  assert.equal(calls.length, 0);

  process.env.SCORESHEET_REDIS_REST_URL = 'https://example.invalid';
  process.env.SCORESHEET_REDIS_REST_TOKEN = 'fake';
  assert.equal((await POST(event())).status, 200);
  assert.equal(calls.length, 2);
  await assert.rejects(POST(event()), {message:'Scoresheet Redis health check failed'});
  assert.equal(calls.length, 3);
  for (const [url, options] of calls) {
    assert.equal(url, 'https://example.invalid');
    assert.equal(options.headers.Authorization, 'Bearer fake');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), ['PING']);
    assert.equal(options.redirect, 'error');
  }
});
