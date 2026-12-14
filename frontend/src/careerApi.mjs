const BASE = (import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');
async function post(path, payload, {fetcher=globalThis.fetch, signal}={}) {
  const response = await fetcher(BASE + path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload), signal});
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof data?.detail === 'string' ? data.detail : 'Career request failed (' + response.status + ')');
  return data;
}
export async function careerSearch(payload, options) {
  const data = await post('/api/career/search', payload, options);
  if (!data || data.requires_review !== true || !Array.isArray(data.results) || !Array.isArray(data.failed_boards) || !Array.isArray(data.trace) ||
    !data.results.every(j => typeof j.id === 'string' && typeof j.title === 'string' && j.synthetic === false && j.match?.eligibility === 'unassessed')) throw new Error('Invalid career report');
  return data;
}
export async function applicationDraft(payload, options) {
  const data = await post('/api/career/draft', payload, options);
  if (!data || data.requires_review !== true || !Array.isArray(data.resume_skill_order) || !Array.isArray(data.checklist) ||
    typeof data.cover_letter !== 'string' || typeof data.outreach !== 'string' || !['template','ai_unverified'].includes(data.method)) throw new Error('Invalid application draft');
  return data;
}
