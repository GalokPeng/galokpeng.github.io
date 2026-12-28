// Start wrangler dev --local --port 8974 before running this test.
// Never seed or exercise the published counter.
import assert from 'node:assert/strict';
import test from 'node:test';

const origin = 'http://127.0.0.1:8974';
const url = origin + '/api/site-totals';
const read = async () => (await fetch(url)).json();
function post(kind, extra = {}) {
  return fetch(url, {method: 'POST', headers: {Origin: origin, 'X-Galok-Visit': kind, ...extra}});
}

test('only valid same-origin visits update the aggregate', async () => {
  const before = await read();
  assert.equal((await fetch(url)).headers.get('cache-control'), 'no-store');
  assert.equal((await post('first', {Origin: 'https://example.org'})).status, 403);
  assert.equal((await post('unknown')).status, 403);
  assert.equal((await fetch(url, {method: 'PUT'})).status, 405);
  for (const extra of [{DNT: '1'}, {'Sec-GPC': '1'}, {'User-Agent': 'TestBot'}]) {
    assert.deepEqual(await (await post('first', extra)).json(), before);
  }
  assert.deepEqual(await read(), before);
  await Promise.all(Array.from({length: 20}, (_, i) => post(i % 4 ? 'view' : 'first')));
  assert.deepEqual(await read(), {views: before.views + 20, visitors: before.visitors + 5});
});
