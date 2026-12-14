import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeResume, MAX_RESUME_BYTES } from '../src/resumeApi.mjs';
const file = { name: 'test.pdf', type: 'application/pdf', size: 12 };
const result = { skills: ['Python'], page_count: 1 };
const response = (data, status = 200) => new Response(JSON.stringify(data), { status });

test('sends PDF as raw request body', async () => {
  const out = await analyzeResume(file, { base: 'http://localhost:8000', fetcher: async (url, options) => {
    assert.equal(url, 'http://localhost:8000/api/resume/analyze');
    assert.equal(options.method, 'POST'); assert.equal(options.headers['Content-Type'], 'application/pdf');
    assert.equal(options.body, file); return response(result);
  }});
  assert.deepEqual(out, result);
});
test('rejects non-PDF name', async () => assert.rejects(analyzeResume({ ...file, name: 'test.txt' }), /PDF/));
test('rejects wrong MIME', async () => assert.rejects(analyzeResume({ ...file, type: 'text/plain' }), /PDF/));
test('rejects oversized PDF', async () => assert.rejects(analyzeResume({ ...file, size: MAX_RESUME_BYTES + 1 }), /5 MiB/));
test('rejects empty PDF', async () => assert.rejects(analyzeResume({ ...file, size: 0 }), /5 MiB/));
test('reports backend validation failure', async () => assert.rejects(analyzeResume(file, { fetcher: async () => response({ detail: 'PDF could not be parsed' }, 422) }), /could not be parsed/));
test('rejects malformed success payload', async () => assert.rejects(analyzeResume(file, { fetcher: async () => response({ skills: [123], page_count: 1 }) }), /Unexpected/));
