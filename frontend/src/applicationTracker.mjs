import {safeApplicationUrl} from './liveJobsApi.mjs';
export const TRACKER_KEY = 'jobmarketiq.applications.v1';
export const STATUSES = ['saved','applied','interview','offer','rejected','withdrawn'];
const MAX = 300;
function cleanDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(value + 'T00:00:00Z');
  return Number.isNaN(date.valueOf()) || date.toISOString().slice(0,10) !== value ? '' : value;
}
function clean(row) {
  if (!row || typeof row.id !== 'string' || !/^greenhouse:[a-zA-Z0-9_-]{1,80}:\d+$/.test(row.id) ||
      typeof row.title !== 'string' || !row.title.trim() || !safeApplicationUrl(row.application_url)) return null;
  return {id:row.id,title:row.title.slice(0,250),board:String(row.board || '').slice(0,80),
    location:String(row.location || '').slice(0,250),application_url:safeApplicationUrl(row.application_url),
    status:STATUSES.includes(row.status)?row.status:'saved',follow_up:cleanDate(row.follow_up),
    saved_at:typeof row.saved_at === 'string' ? row.saved_at.slice(0,40):''};
}
export function loadTracker(storage) {
  const raw = storage.getItem(TRACKER_KEY);
  if (!raw) return [];
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows)) throw new Error('Invalid stored tracker');
  return [...new Map(rows.slice(0,MAX).map(clean).filter(Boolean).map(row=>[row.id,row])).values()];
}
export function saveTracker(storage, rows) {
  if (!Array.isArray(rows) || rows.length > MAX) throw new Error('Tracker limit reached');
  storage.setItem(TRACKER_KEY,JSON.stringify(rows.map(clean).filter(Boolean)));
}
export function addJob(rows, job, now = new Date()) {
  const row = clean({...job,status:'saved',follow_up:'',saved_at:now.toISOString()});
  if (!row) throw new Error('Invalid employer listing');
  if (rows.some(item=>item.id===row.id)) return rows;
  if (rows.length >= MAX) throw new Error('Tracker limit reached');
  return [row,...rows];
}
export function editJob(rows,id,changes) {
  return rows.map(row => row.id !== id ? row : clean({...row,status:changes.status ?? row.status,follow_up:changes.follow_up ?? row.follow_up}));
}
export function dueFollowUps(rows,today) {
  return rows.filter(row=>row.follow_up && row.follow_up<=today && !['offer','rejected','withdrawn'].includes(row.status));
}
export function localToday(now = new Date()) {
  return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
}
