import test from 'node:test';
import assert from 'node:assert/strict';
import { matchJob, rankJobs } from '../src/jobMatching.mjs';
const job = (id, description_skills, description_status='available') => ({ id, description_skills, description_status });
test('coverage is explainable and ignores case and duplicates', () => {
  assert.deepEqual(matchJob(job('a', ['Java','Python','Java']), [' java ', 'JAVA']), {score:50, matched:['Java'], missing:['Python'], eligibility:'unassessed'});
});
test('missing job evidence is not a zero score', () => {
  for (const j of [job('a', [], 'unavailable'), job('a', [], 'available'), job('a',['Java'],'over_limit')]) assert.equal(matchJob(j,['Java']).score,null);
});
test('no confirmed candidate skills means no ranking', () => {
  assert.equal(matchJob(job('a',['Java']),[]).score,null);
});
test('zero is a valid score when there is evidence on both sides', () => {
  assert.equal(matchJob(job('a',['Java']),['Python']).score,0);
});
test('ranks known scores above unknown without mutating source order', () => {
  const jobs=[job('unknown',[]),job('low',['Python']),job('high',['Java']),job('tie',['Java'])];
  assert.deepEqual(rankJobs(jobs,['Java']).map(row=>row.job.id),['high','tie','low','unknown']);
  assert.deepEqual(jobs.map(j=>j.id),['unknown','low','high','tie']);
});
test('source order preserved when ranking disabled', () => {
  const jobs=[job('a',['Python']),job('b',['Java'])];
  assert.deepEqual(rankJobs(jobs,['Java'],false).map(row=>row.job.id),['a','b']);
});
