// Deterministic description-skill coverage, not an ATS or hiring probability.
function normalize(skills) {
  const unique = new Map();
  for (const skill of Array.isArray(skills) ? skills : []) {
    if (typeof skill === 'string' && skill.trim()) unique.set(skill.trim().toLowerCase(), skill.trim());
  }
  return unique;
}

export function matchJob(job, candidateSkills) {
  const candidate = normalize(candidateSkills);
  const mentions = normalize(job?.description_skills);
  if (job?.description_status !== 'available' || !candidate.size || !mentions.size) {
    return { score: null, matched: [], missing: [], eligibility: 'unassessed' };
  }
  const matched = [], missing = [];
  for (const [key, name] of mentions) (candidate.has(key) ? matched : missing).push(name);
  return { score: Math.round(100 * matched.length / mentions.size), matched, missing, eligibility: 'unassessed' };
}

export function rankJobs(jobs, skills, enabled = true) {
  const rows = jobs.map(job => ({ job, match: matchJob(job, skills) }));
  if (!enabled || !normalize(skills).size) return rows;
  return rows.sort((a, b) => (b.match.score ?? -1) - (a.match.score ?? -1));
}
