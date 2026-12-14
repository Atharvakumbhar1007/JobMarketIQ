import test from 'node:test';
import assert from 'node:assert/strict';
import {careerSearch,applicationDraft} from '../src/careerApi.mjs';
const respond = data => new Response(JSON.stringify(data));
test('career search posts selected boards and rejects unsafe reports', async () => {
  const payload = {boards:['demo'],skills:['Python']};
  const data = {results:[],failed_boards:[],trace:['discovery'],requires_review:true};
  assert.deepEqual(await careerSearch(payload,{fetcher:async(url,opts)=>{
    assert.ok(url.endsWith('/api/career/search'));assert.equal(opts.method,'POST');assert.deepEqual(JSON.parse(opts.body),payload);return respond(data);
  }}),data);
  await assert.rejects(careerSearch(payload,{fetcher:async()=>respond({...data,requires_review:false})}),/Invalid/);
});
test('draft must be review-only', async () => {
  const draft = {requires_review:true,cover_letter:'Draft',outreach:'Hello',resume_skill_order:[],checklist:[],method:'template'};
  assert.deepEqual(await applicationDraft({use_ai:false},{fetcher:async()=>respond(draft)}),draft);
  await assert.rejects(applicationDraft({},{fetcher:async()=>respond({...draft,method:'sent'})}),/Invalid/);
});
test('reports API failures',async()=> {
  await assert.rejects(careerSearch({},{fetcher:async()=>new Response(JSON.stringify({detail:'Not configured'}),{status:503})}),/Not configured/);
});
