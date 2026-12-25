// Evidence recorder: turns an in-browser or local-engine training result into a
// portable JSON record. Records are stored in localStorage (per browser) and can
// be downloaded as files. Nothing leaves the machine.
const EVIDENCE_KEY = 'derinlik-evidence-v1';
const MAX_EVIDENCE = 50;

export function buildTrainingEvidence(result, { modelName = '', modelId = null } = {}) {
  if (!result || typeof result !== 'object') throw new Error('Eğitim sonucu eksik.');
  const modelLabel = String(result.modelName ?? '');
  const source = /yerel motor|local engine/i.test(modelLabel) ? 'local-engine' : 'browser-knn';
  return {
    version: 1,
    kind: 'training-evidence',
    schema: 'derinlik/evidence/v1',
    createdAt: new Date().toISOString(),
    source,
    fileName: result.fileName ?? null,
    target: result.target ?? null,
    taskType: result.taskType ?? null,
    features: Array.isArray(result.features) ? result.features.slice(0, 20) : [],
    split: { train: result.train ?? null, test: result.test ?? null },
    label: result.modelName ?? '',
    metrics: { primary: result.knn?.primary ?? null, detail: result.knn?.detail ?? null },
    baseline: { primary: result.base?.primary ?? null, detail: result.base?.detail ?? null },
    loss: Array.isArray(result.lossHistory) && result.lossHistory.length > 1
      ? { first: result.lossHistory[0], last: result.lossHistory[result.lossHistory.length - 1], points: result.lossHistory.length }
      : null,
    crossValidation: result.cv ?? null,
    featureImportance: Array.isArray(result.importance) ? result.importance.slice(0, 5) : [],
    confusion: result.confusion ?? null,
    predictions: Array.isArray(result.predictions) ? result.predictions.length : 0,
    hasWeights: Boolean(result.weights),
    modelName: modelName || null,
    modelId: modelId ?? null,
  };
}

export function loadEvidence(modelId) {
  try {
    const raw = JSON.parse(localStorage.getItem(EVIDENCE_KEY) || '[]');
    const items = Array.isArray(raw) ? raw : [];
    return modelId ? items.filter((item) => item.modelId === modelId) : items;
  } catch {
    return [];
  }
}

export function recordEvidence(record) {
  try {
    const items = loadEvidence();
    const next = [record, ...items.filter((item) => !(item.modelId && record.modelId && item.modelId === record.modelId))].slice(0, MAX_EVIDENCE);
    localStorage.setItem(EVIDENCE_KEY, JSON.stringify(next));
    return record;
  } catch {
    return record; // storage full/blocked — evidence still exists in the record object
  }
}

export function latestEvidence(modelId) {
  return loadEvidence(modelId)[0] ?? null;
}

function triggerDownload(filename, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadEvidence(record, filename) {
  if (typeof document === 'undefined') return false;
  const name = filename ?? `derinlik-evidence-${record?.modelId ?? 'modelim'}-${Date.now()}.json`;
  triggerDownload(name, JSON.stringify(record, null, 2));
  return true;
}

export function evidenceFilename(record) {
  return `derinlik-evidence-${record?.modelId ?? 'record'}.json`;
}

export function evidenceNotation(record) {
  if (!record) return '';
  const parts = [];
  parts.push(record.source === 'local-engine' ? 'local engine' : 'browser kNN');
  if (record.fileName) parts.push(record.fileName);
  if (record.metrics?.primary) parts.push(record.metrics.primary);
  if (record.loss?.last != null) parts.push(`loss ${record.loss.last}`);
  return parts.join(' · ');
}
