const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const { resolve } = require('node:path');

const candidate = resolve(__dirname, 'validate-production-live-data.mjs');

// Run the actual CLI with deterministic responses; no network or live service is used.
const fixture = `
  const scenario = process.argv[1];
  const calls = [];
  process.on('exit', () => console.log('requests=' + calls.join(',')));
  globalThis.fetch = async (url) => {
    const request = new URL(url);
    if (request.origin !== 'https://monitor.fixture.invalid') throw new Error('unexpected origin');
    const route = request.pathname.split('/').at(-1);
    const name = request.searchParams.get('collection') || route;
    calls.push(name);
    if (route === 'headlines') {
      return new Response(JSON.stringify({
        groups: Array.from({ length: 4 }, (_, i) => ({
          name: 'Newsroom ' + (i + 1),
          stories: [{ image: 'https://example.invalid/fixture/' + i }],
        })),
      }));
    }
    if (route === 'news-image') {
      if (scenario === 'image-read' && calls.length === 3) {
        return { ok: true, arrayBuffer: async () => { throw new Error('not for logs'); } };
      }
      const length = scenario === 'small-image' && calls.length === 3 ? 4999 : 5000;
      return new Response(new Uint8Array(length), { headers: { 'content-type': 'image/png' } });
    }
    if (route !== 'curiosity') throw new Error('unexpected route');
    if (scenario === 'timeout' && name === 'michigan') throw new DOMException('not for logs', 'TimeoutError');
    if (scenario === 'bad-json' && name === 'mysteries') return new Response('<html>not JSON</html>');
    if (scenario === 'bad-status' && name === 'sports') return new Response('', { status: 503 });
    const archivePower = (scenario === 'archive' || scenario === 'timeout') && name === 'power';
    const items = scenario === 'empty' && name === 'mysteries' ? [] : [{}];
    const headers = scenario === 'cached' && name === 'power'
      ? { 'cache-status': '"Edge, west"; hit; detail="fixture must stay hidden"', age: '360' }
      : scenario === 'cached' && name === 'sports'
        ? { 'cache-status': 'Edge; fwd=miss, Durable; hit', age: '0' }
        : scenario === 'cached' && name === 'entertainment'
          ? { 'cache-status': 'hit; detail="private; hit"', age: 'not-an-age' }
          : {};
    return new Response(JSON.stringify({ mode: archivePower ? 'archive' : 'live', items }), { headers });
  };
  const { pathToFileURL } = await import('node:url');
  await import(pathToFileURL(process.argv[2]));
`;

function run(scenario) {
  const result = spawnSync(process.execPath, [
    '--input-type=module', '--eval', fixture, scenario, candidate,
  ], {
    encoding: 'utf8',
    env: { ...process.env, GRANTDESK_ORIGIN: 'https://monitor.fixture.invalid' },
  });
  assert.ifError(result.error);
  return result;
}
const allRequests = 'requests=headlines,news-image,news-image,news-image,news-image,power,entertainment,sports,mysteries,michigan';

test('all healthy routes still pass without retrying any request', () => {
  const { status, stdout, stderr } = run('healthy');
  assert.equal(status, 0, stderr);
  assert.match(stdout, /Production live data health: PASS/);
  assert.ok(stdout.includes(allRequests));
});

test('archive mode still fails the health run with its collection named', () => {
  const { status, stdout, stderr } = run('archive');
  assert.equal(status, 1);
  assert.match(stdout, /power[^\n]*archive/);
  assert.match(stderr, /live catalog health is degraded: power/);
  assert.ok(stdout.includes(allRequests));
  assert.doesNotMatch(stdout, /health: PASS/);
});

test('a late request timeout keeps earlier archive and newsroom rows', () => {
  const { status, stdout, stderr } = run('timeout');
  assert.equal(status, 1);
  assert.match(stdout, /power[^\n]*archive/);
  assert.match(stdout, /Newsroom 4/);
  assert.match(stderr, /curiosity\?collection=michigan: request timed out or was aborted/);
  assert.doesNotMatch(stderr, /not for logs/);
  assert.ok(stdout.includes(allRequests));
});

test('bad JSON names its route and stage without dumping the body', () => {
  const { status, stdout, stderr } = run('bad-json');
  assert.equal(status, 1);
  assert.match(stdout, /sports[^\n]*live/);
  assert.match(stderr, /curiosity\?collection=mysteries: JSON response read failed/);
  assert.doesNotMatch(stderr, /<html>/);
});

test('HTTP failures and empty collections still fail and retain earlier rows', () => {
  const statusResult = run('bad-status');
  assert.equal(statusResult.status, 1);
  assert.match(statusResult.stderr, /curiosity\?collection=sports returned HTTP 503/);
  assert.match(statusResult.stdout, /entertainment[^\n]*live/);
  const empty = run('empty');
  assert.equal(empty.status, 1);
  assert.match(empty.stderr, /Curiosity collection mysteries returned no usable records/);
  assert.match(empty.stdout, /sports[^\n]*live/);
});

test('thumbnail body failures hide the upstream URL and keep earlier rows', () => {
  const { status, stdout, stderr } = run('image-read');
  assert.equal(status, 1);
  assert.match(stdout, /Newsroom 1/);
  assert.match(stderr, /news-image \(Newsroom 2 thumbnail\): image body read failed/);
  assert.doesNotMatch(stderr, /example\.invalid|not for logs/);
});

test('the thumbnail byte threshold stays at 5000', () => {
  const { status, stdout, stderr } = run('small-image');
  assert.equal(status, 1);
  assert.match(stdout, /Newsroom 1/);
  assert.match(stderr, /Newsroom 2 thumbnail proxy failed:[^\n]*4999/);
});

test('shows only cache hints and bounded age without changing requests or verdict', () => {
  const { status, stdout, stderr } = run('cached');
  assert.equal(status, 0, stderr);
  assert.match(stdout, /power[^\n]*'hit'[^\n]*360/);
  assert.match(stdout, /sports[^\n]*'mixed'[^\n]*0/);
  assert.match(stdout, /michigan[^\n]*unknown[^\n]*unknown/);
  assert.match(stdout, /entertainment[^\n]*unknown[^\n]*unknown/);
  assert.doesNotMatch(stdout, /fixture must stay hidden|Edge, west|private; hit|not-an-age/);
  assert.ok(stdout.includes(allRequests));
});
