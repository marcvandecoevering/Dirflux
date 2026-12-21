import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../scripts/security-maintenance.js';

test('a closed GitHub socket retries the branch check and reads the fresh revision', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    if (++calls === 1) throw new TypeError('fetch failed', {cause: {code: 'UND_ERR_SOCKET'}});
    return Response.json({object: {sha: 'fresh'}});
  });
  assert.equal((await api('git/ref/heads/main')).object.sha, 'fresh');
  assert.equal(calls, 2);
});

test('GitHub writes and permission failures are never retried', async t => {
  const request = t.mock.method(globalThis, 'fetch', async (_, options) =>
    new Response('', {status: options.method === 'POST' ? 503 : 403}));
  await assert.rejects(api('issues', 'POST', {}), /503/);
  await assert.rejects(api('issues'), /403/);
  assert.equal(request.mock.callCount(), 2);
});
