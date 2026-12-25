// Run with node --test scripts/test-vision.cjs. No account, real sheet or internet required.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { once } = require('node:events');

test('Groq uploads preserve saved matches on failure and keep credentials private', async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scoresheet-test-'));
  const root = path.resolve(__dirname, '..');
  const env = process.env;
  const localFetch = global.fetch;
  const previousError = console.error;
  const errors = [];
  let server;
  t.after(async () => {
    global.fetch = localFetch;
    console.error = previousError;
    process.env = env;
    if (server) {
      server.closeAllConnections?.();
      await new Promise(resolve => server.close(resolve));
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  // Copy only public app code. Never load project credentials or existing matches.
  for (const name of ['server.js', 'schema.json', 'schema-fiba.json', 'extraction-prompt.txt', 'extraction-prompt-fiba.txt']) {
    fs.copyFileSync(path.join(root, name), path.join(tmp, name));
  }
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(tmp, 'node_modules'), 'junction');
  fs.mkdirSync(path.join(tmp, 'assets'));
  fs.writeFileSync(path.join(tmp, 'assets/test.css'), 'body{}');
  fs.writeFileSync(path.join(tmp, '.env'), 'GROQ_API_KEY=stale-test-value\n');
  process.env = { NODE_ENV: 'test', GROQ_API_KEY: 'new-test-value' };
  console.error = (...args) => errors.push(args.join(' '));

  const calls = [];
  let status = 200;
  let code;
  let content = JSON.stringify({ teamAName: 'Demo home', teamBName: 'Demo away' });
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    calls.push({ body: JSON.parse(options.body), auth: options.headers.Authorization });
    const response = status === 200
      ? { choices: [{ message: { content } }] }
      : { error: { code, message: 'redacted-provider-message' } };
    return new Response(JSON.stringify(response), { status });
  };
  const app = require(path.join(tmp, 'server.js'));
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const config = await localFetch(origin + '/api/config');
  const headers = { cookie: config.headers.get('set-cookie').split(';')[0] };
  assert.deepEqual(await config.json(), { turnstileSiteKey: '' });
  const upload = async (variant = 'ireland') => {
    const body = new FormData();
    body.append('scoresheet', new Blob(['test'], { type: 'image/png' }), 'sample.png');
    body.append('sheetVariant', variant);
    const response = await localFetch(origin + '/api/upload', { method: 'POST', headers, body });
    const payload = await response.json();
    assert.doesNotMatch(JSON.stringify(payload), /redacted-provider-message|test-value/);
    assert.deepEqual(fs.readdirSync(path.join(tmp, 'uploads')), []);
    return [response.status, payload];
  };

  for (const variant of ['ireland', 'fiba']) {
    if (variant === 'fiba') process.env.GROQ_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';
    const [http, payload] = await upload(variant);
    assert.equal(http, 200);
    assert.equal(payload.data.sheetVariant, variant);
    assert.equal(payload.persisted, true);
    const { body, auth } = calls.at(-1);
    assert.equal(auth, 'Bearer new-test-value');
    assert.equal(body.model, 'qwen/qwen3.8-27b');
    assert.equal(body.reasoning_effort, 'none');
    assert.equal(body.response_format.type, 'json_object');
    const prompt = body.messages[0].content[0].text;
    assert.ok(prompt.length < 5000, 'Keep room for the photo within the input budget');
    assert.match(prompt, variant === 'fiba' ? /FIBA international/ : /Basketball Ireland/);
    const shape = JSON.parse(prompt.split('\n').find(line => line.startsWith('{')));
    const schema = require(variant === 'fiba' ? '../schema-fiba.json' : '../schema.json');
    assert.deepEqual(Object.keys(shape).sort(), Object.keys(schema.properties).sort());
    for (const [key, item] of Object.entries(schema.properties)) {
      if (item.type !== 'array') continue;
      if (item.items.type === 'object') {
        assert.deepEqual(Object.keys(shape[key][0]), Object.keys(item.items.properties));
      } else {
        assert.deepEqual(shape[key], [0, 0, 0, 0]);
      }
    }
  }
  process.env.SCORESHEET_GROQ_API_KEY = 'test-production-only';
  const beforeOverride = calls.length;
  assert.equal((await upload('fiba'))[0], 200);
  assert.equal(calls.at(-1).auth, 'Bearer test-production-only');
  status = 401;
  assert.equal((await upload())[1].errorCode, 'EXTRACTION_AUTH');
  assert.equal(calls.length, beforeOverride + 2);
  assert.doesNotMatch(errors.join(' '), /test-production-only/);
  status = 200;
  delete process.env.SCORESHEET_GROQ_API_KEY;
  // Simulate a storage outage only inside the temporary test directory.
  const store = path.join(tmp, '.user-data');
  const backup = path.join(tmp, 'prior-data');
  fs.renameSync(store, backup);
  fs.writeFileSync(store, 'storage unavailable');
  try {
    const [http, draft] = await upload();
    assert.equal(http, 200);
    assert.equal(draft.persisted, false);
    assert.equal(draft.data.teamAName, 'Demo home');
    assert.equal((await localFetch(origin + '/api/data', {headers})).status, 503);
  } finally {
    fs.unlinkSync(store);
    fs.renameSync(backup, store);
  }
  process.env.GROQ_MODEL = 'custom-vision-model';
  for (const [upstream, reason, expected, outcome] of [
    [401, 'invalid_api_key', 503, 'EXTRACTION_AUTH'],
    [403, 'forbidden', 503, 'EXTRACTION_AUTH'],
    [400, 'model_decommissioned', 503, 'EXTRACTION_MODEL'],
    [413, 'rate_limit_exceeded', 413, 'EXTRACTION_INPUT_LIMIT'],
    [429, 'rate_limit_exceeded', 429, 'EXTRACTION_RATE_LIMIT'],
    [200, null, 500, 'EXTRACTION_FAILED']
  ]) {
    status = upstream;
    code = reason;
    content = 'broken json';
    const [http, payload] = await upload();
    assert.equal(http, expected);
    assert.equal(payload.errorCode, outcome);
    assert.equal(calls.at(-1).body.model, 'custom-vision-model');
    assert.equal(calls.at(-1).body.reasoning_effort, undefined);
  }
  delete process.env.GROQ_API_KEY;
  const before = calls.length;
  assert.equal((await upload())[1].errorCode, 'EXTRACTION_AUTH');
  assert.equal(calls.length, before);
  assert.doesNotMatch(errors.join(' '), /redacted-provider-message|test-value/);
  const last = await (await localFetch(origin + '/api/data', { headers })).json();
  assert.equal(last.teamAName, 'Demo home');
  assert.equal(last.sheetVariant, 'fiba');

  // An edit must survive a fresh read from the same session and stay private.
  const save = await localFetch(origin + '/api/data', {
    method:'PUT', headers:{...headers, 'Content-Type':'application/json'},
    body:JSON.stringify({...last, teamAName:'Edited home', finalScoreTeamA:78})
  });
  assert.equal(save.status, 200);
  const reload = await localFetch(origin + '/api/data', {headers});
  assert.equal(reload.headers.get('cache-control'), 'private, no-store');
  const edited = await reload.json();
  assert.equal(edited.teamAName, 'Edited home');
  assert.equal(edited.finalScoreTeamA, 78);
  const independent = await localFetch(origin + '/api/data');
  assert.equal(independent.status, 200);
  assert.equal((await independent.json()).teamAName, '');
  assert.equal((await localFetch(origin + '/assets/test.css')).status, 200);
  assert.equal((await localFetch(origin + '/server.js')).status, 404);
});
