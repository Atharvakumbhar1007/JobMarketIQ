import test from 'node:test';
import assert from 'node:assert/strict';
import { getBoards, searchLiveJobs, safeApplicationUrl } from '../src/liveJobsApi.mjs';
const response = (data, status = 200) => new Response(JSON.stringify(data), { status });
const mock = (data, status) => async () => response(data, status);
const job = {id:'greenhouse:demo:1', title:'Engineer', synthetic:false, source:'greenhouse', board:'demo'};
const payload = {source:'greenhouse', synthetic:false, total:1, results:[job]};
test('returns only configured board tokens, deduplicated', async () => {
  assert.deepEqual(await getBoards({fetcher:mock({boards:['demo','demo']})}), ['demo']);
});
test('empty board list is allowed', async () => {
  assert.deepEqual(await getBoards({fetcher:mock({boards:[]})}), []);
});
test('rejects malformed board responses', async () => {
  await assert.rejects(getBoards({fetcher:mock({boards:['../bad']})}), /Invalid/);
});
test('encodes filters and forwards cancellation signal', async () => {
  const signal = new AbortController().signal;
  const fetcher = async (url, options) => {
    const parsed = new URL(url);
    assert.equal(parsed.pathname,'/api/live-jobs');
    assert.equal(parsed.searchParams.get('title'),'C++ & Java');
    assert.equal(parsed.searchParams.get('location'),'Pune');
    assert.equal(options.signal, signal);
    return response(payload);
  };
  assert.deepEqual(await searchLiveJobs({board:'demo',title:' C++ & Java ',location:'Pune'},{fetcher,signal}),payload);
});
test('reports backend failure rather than fake results', async () => {
  await assert.rejects(searchLiveJobs({board:'demo'},{fetcher:mock({detail:'Employer job board unavailable'},502)}), /unavailable/);
});
test('rejects synthetic response and wrong board', async () => {
  await assert.rejects(searchLiveJobs({board:'demo'},{fetcher:mock({...payload,synthetic:true})}),/Invalid/);
  await assert.rejects(searchLiveJobs({board:'demo'},{fetcher:mock({...payload,results:[{...job,board:'other'}]})}),/Invalid/);
});
test('rejects missing and invalid board tokens before fetching', async () => {
  await assert.rejects(searchLiveJobs({board:'../demo'},{fetcher:()=>assert.fail('unexpected fetch')}),/Select/);
});
test('allows credential-free HTTPS links only', () => {
  assert.equal(safeApplicationUrl('https://example.org/jobs/1'),'https://example.org/jobs/1');
  for (const url of ['javascript:alert(1)','http://example.org','https://user:secret@example.org','https://example.org/\nabc','//example.org',null]) assert.equal(safeApplicationUrl(url),null);
});
