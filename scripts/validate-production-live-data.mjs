const origin = (process.env.GRANTDESK_ORIGIN || 'https://grant-desk.com').replace(/\/$/, '');
const timeoutMs = Number(process.env.LIVE_DATA_TIMEOUT_MS || 15_000);

const atStage = async (route, stage, operation) => {
  try {
    return await operation();
  } catch (error) {
    const kind = error?.name === 'TimeoutError' || error?.name === 'AbortError'
      ? 'timed out or was aborted'
      : 'failed';
    throw new Error(`${route}: ${stage} ${kind}.`);
  }
};


const curiosityCache = (headers) => {
  const status = headers.get('cache-status');
  const age = headers.get('age');
  // Report only fixed labels, not full header values or arbitrary detail parameters.
  const tokens = typeof status === 'string' && status.length <= 2048
    ? status.replace(/"(?:\\.|[^"\\])*"/g, '').split(',')
      .flatMap(entry => entry.split(';').slice(1)).map(part => part.trim().toLowerCase())
    : [];
  const hit = tokens.some(part => part === 'hit' || part === 'hit=?1');
  const forwarded = tokens.some(part => /^fwd=(bypass|method|uri-miss|vary-miss|miss|stale|partial|request)$/.test(part));
  return {
    cacheHint: hit && forwarded ? 'mixed' : hit ? 'hit' : forwarded ? 'forwarded' : 'unknown',
    ageSeconds: age && /^\d{1,12}$/.test(age) ? Number(age) : 'unknown',
  };
};

const getJson = async (path, diagnostics) => {
  const response = await atStage(path, 'request', () =>
    fetch(`${origin}${path}`, { signal: AbortSignal.timeout(timeoutMs) }));
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  const payload = await atStage(path, 'JSON response read', () => response.json());
  if (diagnostics) Object.assign(diagnostics, curiosityCache(response.headers));
  return payload;
};

const getImage = async (sourceUrl, newsroom) => {
  const path = '/.netlify/functions/news-image';
  const route = `${path} (${newsroom} thumbnail)`;
  const source = encodeURIComponent(sourceUrl);
  const response = await atStage(route, 'request', () =>
    fetch(`${origin}${path}?url=${source}`, { signal: AbortSignal.timeout(timeoutMs) }));
  const bytes = response.ok
    ? (await atStage(route, 'image body read', () => response.arrayBuffer())).byteLength
    : 0;
  return {
    status: response.status,
    type: response.headers.get('content-type') || '',
    bytes,
  };
};

const newsrooms = [];
const curiosity = [];
const archiveFallbacks = [];

try {
  const headlines = await getJson('/.netlify/functions/headlines');
  if (!Array.isArray(headlines?.groups) || headlines.groups.length !== 4) {
    throw new Error(`Production headlines returned ${headlines?.groups?.length ?? 0} newsrooms; expected 4.`);
  }

  for (const group of headlines.groups) {
    const stories = Array.isArray(group.stories) ? group.stories : [];
    const firstImage = stories.find((story) => typeof story.image === 'string' && story.image.startsWith('http'))?.image;
    if (stories.length < 1) throw new Error(`${group.name || 'Unknown newsroom'} returned no usable stories.`);
    if (!firstImage) throw new Error(`${group.name || 'Unknown newsroom'} returned no usable article images.`);
    const image = await getImage(firstImage, group.name || 'Unknown newsroom');
    if (image.status !== 200 || !image.type.startsWith('image/') || image.bytes < 5_000) {
      throw new Error(`${group.name || 'Unknown newsroom'} thumbnail proxy failed: ${JSON.stringify(image)}`);
    }
    newsrooms.push({ source: group.name, stories: stories.length, imageBytes: image.bytes });
  }

  const collections = ['power', 'entertainment', 'sports', 'mysteries', 'michigan'];
  for (const collection of collections) {
    const diagnostics = {};
    const payload = await getJson(`/.netlify/functions/curiosity?collection=${encodeURIComponent(collection)}`, diagnostics);
    const records = Array.isArray(payload?.items) ? payload.items.length : 0;
    if (records < 1) throw new Error(`Curiosity collection ${collection} returned no usable records.`);
    if (payload.mode === 'archive') archiveFallbacks.push(collection);
    curiosity.push({ collection, records, mode: payload.mode || 'live', ...diagnostics });
  }
} finally {
  console.log('Completed newsroom checks:');
  console.table(newsrooms);
  console.log('Completed Curiosity collection checks:');
  console.table(curiosity);
}

if (archiveFallbacks.length) {
  throw new Error(`Curiosity remains usable with selected archive records, but live catalog health is degraded: ${archiveFallbacks.join(', ')}.`);
}
console.log(`Production live data health: PASS — ${origin}`);
