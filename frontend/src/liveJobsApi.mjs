// The employer-feed endpoint is separate from the synthetic analytics API.
const API_BASE = (import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');

async function readJson(path, { signal, fetcher = globalThis.fetch } = {}) {
  const response = await fetcher(`${API_BASE}${path}`, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) {
    let detail;
    try { detail = (await response.json()).detail; } catch { /* non-JSON upstream error */ }
    throw new Error(typeof detail === 'string' ? detail : `Request failed (${response.status})`);
  }
  return response.json();
}

export async function getBoards(options) {
  const payload = await readJson('/api/live-jobs/boards', options);
  if (!Array.isArray(payload?.boards) || !payload.boards.every(b => typeof b === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(b))) {
    throw new Error('Invalid employer board response');
  }
  return [...new Set(payload.boards)];
}

export function safeApplicationUrl(value) {
  if (typeof value !== 'string' || /[\u0000-\u0020\u007f]/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export async function searchLiveJobs({ board, title = '', location = '' }, options) {
  if (typeof board !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(board)) throw new Error('Select an employer board');
  const params = new URLSearchParams({ board, title: title.trim(), location: location.trim(), limit: '100' });
  const payload = await readJson(`/api/live-jobs?${params}`, options);
  if (payload?.synthetic !== false || payload.source !== 'greenhouse' || !Array.isArray(payload.results) || !Number.isInteger(payload.total) || payload.total < payload.results.length) {
    throw new Error('Invalid live job response');
  }
  if (!payload.results.every(job => job && typeof job.id === 'string' && typeof job.title === 'string' && job.synthetic === false && job.source === 'greenhouse' && job.board === board)) {
    throw new Error('Invalid listing in live job response');
  }
  return payload;
}
