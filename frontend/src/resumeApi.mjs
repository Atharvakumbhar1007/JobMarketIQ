const API_BASE = (import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export async function analyzeResume(file, { fetcher = fetch, base = API_BASE, signal } = {}) {
  if (!file || !/\.pdf$/i.test(file.name || '') || (file.type && file.type !== 'application/pdf')) {
    throw new Error('Choose a PDF file.');
  }
  if (!file.size || file.size > MAX_RESUME_BYTES) throw new Error('PDF must be between 1 byte and 5 MiB.');
  const response = await fetcher(`${base}/api/resume/analyze`, {
    method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: file, signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof data?.detail === 'string' ? data.detail : `Resume analysis failed (${response.status}).`);
  if (!Array.isArray(data?.skills) || !data.skills.every(x => typeof x === 'string') || !Number.isInteger(data.page_count)) {
    throw new Error('Unexpected resume API response.');
  }
  return data;
}
