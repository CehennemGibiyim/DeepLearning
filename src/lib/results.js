export const RESULTS_KEY = 'derinlik-results-v1';
export function readResults() {
  try {
    const raw = JSON.parse(localStorage.getItem(RESULTS_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((r) => r && ['chat', 'vision', 'training', 'audio'].includes(r.type) && typeof r.content === 'string') : [];
  } catch { return []; }
}
export function privacyPrefs() {
  try { return { saveResults: true, saveChat: true, ...JSON.parse(localStorage.getItem('derinlik-privacy') || '{}') }; } catch { return { saveResults: true, saveChat: true }; }
}
export function addResult(entry) {
  if (!privacyPrefs().saveResults) return;
  try {
    const items = [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, createdAt: new Date().toISOString(), ...entry }, ...readResults()].slice(0, 100);
    localStorage.setItem(RESULTS_KEY, JSON.stringify(items));
  } catch { /* depolama dolu/kapali olabilir */ }
}
export function formatDate(iso) {
  try { return new Date(iso).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; }
}
