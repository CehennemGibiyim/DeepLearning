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

function newId() {
  try { return crypto.randomUUID(); } catch { return `e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }
}

export function recordPredictionEvidence({ modelId, prediction, batchCount = null } = {}) {
  const record = {
    version: 1,
    kind: 'prediction-evidence',
    id: newId(),
    createdAt: new Date().toISOString(),
    modelId: modelId ?? null,
    prediction: prediction ?? null,
    batchCount: batchCount ?? null,
  };
  try {
    const items = loadEvidence();
    const next = [record, ...items].slice(0, MAX_EVIDENCE);
    localStorage.setItem(EVIDENCE_KEY, JSON.stringify(next));
  } catch { /* depolama dolu/kapali olabilir */ }
  return record;
}

export function deleteEvidence(id) {
  try {
    const items = loadEvidence().filter((item) => item.id !== id);
    localStorage.setItem(EVIDENCE_KEY, JSON.stringify(items));
    return true;
  } catch { return false; }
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
  const withId = { ...record, id: record.id ?? newId() };
  try {
    const items = loadEvidence();
    const next = [withId, ...items.filter((item) => !(item.modelId && withId.modelId && item.modelId === withId.modelId && item.kind === withId.kind))].slice(0, MAX_EVIDENCE);
    localStorage.setItem(EVIDENCE_KEY, JSON.stringify(next));
    return withId;
  } catch {
    return withId; // storage full/blocked — evidence still exists in the record object
  }
}

export function latestEvidence(modelId) {
  return loadEvidence(modelId)[0] ?? null;
}

function triggerDownload(filename, text, mime = 'application/json') {
  const blob = new Blob([text], { type: mime });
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

export function evidenceToMarkdown(record) {
  if (!record) return '';
  const created = record.createdAt ? new Date(record.createdAt).toLocaleString() : '—';
  const model = record.modelId ?? record.modelName ?? '—';
  const lines = [
    '# Derinlik evidence record',
    '',
    `- **kind**: ${record.kind ?? '—'}`,
    `- **created**: ${created}`,
    `- **model**: ${model}`,
    '',
  ];
  if (record.kind === 'prediction-evidence') {
    if (record.batchCount != null) {
      lines.push(`- **batch**: ${record.batchCount} rows`);
    } else {
      lines.push(`- **prediction**: ${record.prediction ?? '—'}`);
    }
    lines.push('', '_Prediction evidence is stored in this browser only; the model result lives in the local engine._');
    return lines.join('\n');
  }
  lines.push(
    `- **source**: ${record.source === 'local-engine' ? 'local engine' : 'browser kNN'}`,
    `- **file**: ${record.fileName ?? '—'}`,
    `- **task**: ${record.taskType ?? '—'}`,
    `- **target**: ${record.target ?? '—'}`,
    `- **split**: ${record.split?.train ?? '—'} train / ${record.split?.test ?? '—'} test`,
    `- **model**: ${record.label ?? model}`,
  );
  if (record.features?.length) lines.push(`- **features**: ${record.features.join(', ')}`);
  lines.push('', '## Metrics', '');
  lines.push(`| primary | detail |`, `| --- | --- |`, `| ${record.metrics?.primary ?? '—'} | ${record.metrics?.detail ?? '—'} |`);
  if (record.baseline?.primary) {
    lines.push('', '## Baseline', '', `| ${record.baseline.primary} | ${record.baseline.detail ?? '—'} |`);
  }
  if (record.loss?.last != null) lines.push('', '## Loss', '', `- first: ${record.loss.first}`, `- last: ${record.loss.last}`, `- points: ${record.loss.points}`);
  if (record.crossValidation?.folds) lines.push('', '## Cross-validation', '', `- method: ${record.crossValidation.method ?? '—'}`, `- metric: ${record.crossValidation.metric ?? '—'} (mean ${record.crossValidation.mean ?? '—'})`, `- folds: [${record.crossValidation.folds.join(', ')}]`);
  if (record.featureImportance?.length) {
    lines.push('', '## Feature importance (permutation)', '', '| feature | importance |', '| --- | --- |', ...record.featureImportance.map((x) => `| ${x.feature} | ${x.importance} |`));
  }
  if (record.confusion?.matrix?.length) {
    lines.push('', '## Confusion matrix', '');
    lines.push(`| actual \\ predicted | ${record.confusion.labels.map((l) => `${l}`).join(' | ')} |`, `| --- | ${record.confusion.labels.map(() => '---').join(' | ')} |`);
    record.confusion.matrix.forEach((row, i) => lines.push(`| ${record.confusion.labels[i]} | ${row.join(' | ')} |`));
  }
  lines.push('');
  if (record.predictions != null) lines.push(`- **test predictions**: ${record.predictions}`);
  if (record.hasWeights) lines.push('- **weights**: stored with the model');
  lines.push('', '_Evidence is stored in this browser only; the model result lives in the local engine._');
  return lines.join('\n');
}

export function evidenceMarkdownFilename(record) {
  return `derinlik-evidence-${record?.modelId ?? 'record'}.md`;
}

export function downloadEvidenceMarkdown(record) {
  if (typeof document === 'undefined') return false;
  triggerDownload(evidenceMarkdownFilename(record), evidenceToMarkdown(record), 'text/markdown');
  return true;
}

export function evidenceFilename(record) {
  return `derinlik-evidence-${record?.modelId ?? 'record'}.json`;
}

export function evidenceNotation(record) {
  if (!record) return '';
  if (record.kind === 'prediction-evidence') {
    return record.batchCount != null ? `batch: ${record.batchCount} rows` : `prediction: ${record.prediction ?? '—'}`;
  }
  const parts = [];
  parts.push(record.source === 'local-engine' ? 'local engine' : 'browser kNN');
  if (record.fileName) parts.push(record.fileName);
  if (record.metrics?.primary) parts.push(record.metrics.primary);
  if (record.loss?.last != null) parts.push(`loss ${record.loss.last}`);
  return parts.join(' · ');
}
