import test from 'node:test';
import assert from 'node:assert/strict';
import {addJob,editJob,dueFollowUps,loadTracker,saveTracker,TRACKER_KEY} from '../src/applicationTracker.mjs';
const job = {id:'greenhouse:demo:1',title:'Engineer',board:'demo',application_url:'https://example.org/job/1'};
const storage = () => {const data=new Map();return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};};
test('save and deduplicate employer listings',()=>{
  const rows=addJob([],job);
  assert.equal(addJob(rows,job).length,1);
  const s=storage();saveTracker(s,rows);assert.deepEqual(loadTracker(s),rows);
});
test('reject unsafe application links',()=>assert.throws(()=>addJob([],{...job,application_url:'javascript:alert(1)'}),/Invalid/));
test('validate date and compute due follow-ups',()=>{
  const rows=editJob(addJob([],job),job.id,{status:'applied',follow_up:'2026-12-10'});
  assert.equal(dueFollowUps(rows,'2026-12-14').length,1);
  assert.equal(dueFollowUps(editJob(rows,job.id,{status:'rejected'}),'2026-12-14').length,0);
  assert.equal(editJob(rows,job.id,{follow_up:'2026-02-31'})[0].follow_up,'');
});
test('malformed saved rows are ignored and invalid container rejected',()=>{
  const s=storage();s.setItem(TRACKER_KEY,JSON.stringify([{...job,application_url:'http://bad.example'}]));assert.deepEqual(loadTracker(s),[]);
  s.setItem(TRACKER_KEY,'{}');assert.throws(()=>loadTracker(s),/Invalid/);
});
