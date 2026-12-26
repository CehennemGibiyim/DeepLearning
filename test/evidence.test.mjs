import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTrainingEvidence, evidenceFilename, evidenceNotation } from '../src/lib/evidence.js';

const ENGINE_RESULT = {
  taskType: 'Sınıflandırma',
  target: 'gecti',
  features: ['calisma_saati', 'devamsizlik'],
  train: 24,
  test: 6,
  modelName: 'MLP (4→8→2) · yerel motor',
  fileName: 'ornek-sinav.csv',
  knn: { primary: 'Doğruluk %100.0', detail: '6/6 test örneği doğru' },
  base: { primary: 'Doğruluk %66.7', detail: 'Çoğunluk sınıfı (1) · baz model' },
  lossHistory: [0.69, 0.32, 0.11],
  cv: { method: 'kNN (k=5) · 5 katlı çapraz doğrulama', metric: 'doğruluk', mean: 0.9, folds: [0.8, 0.9] },
  importance: [{ feature: 'calisma_saati', importance: 0.05 }],
  confusion: { labels: ['0', '1'], matrix: [[3, 0], [0, 3]] },
  predictions: [{ actual: '0', predicted: '0' }],
  weights: { w1: [], features: ['calisma_saati', 'devamsizlik'] },
};

test('buildTrainingEvidence captures a complete record', () => {
  const e = buildTrainingEvidence(ENGINE_RESULT, { modelName: 'sinav', modelId: 'sinav' });
  assert.equal(e.version, 1);
  assert.equal(e.kind, 'training-evidence');
  assert.equal(e.schema, 'derinlik/evidence/v1');
  assert.equal(e.source, 'local-engine');
  assert.equal(e.fileName, 'ornek-sinav.csv');
  assert.equal(e.target, 'gecti');
  assert.deepEqual(e.features, ['calisma_saati', 'devamsizlik']);
  assert.deepEqual(e.split, { train: 24, test: 6 });
  assert.equal(e.metrics.primary, 'Doğruluk %100.0');
  assert.equal(e.loss.first, 0.69);
  assert.equal(e.loss.last, 0.11);
  assert.equal(e.loss.points, 3);
  assert.equal(e.crossValidation.metric, 'doğruluk');
  assert.equal(e.featureImportance[0].feature, 'calisma_saati');
  assert.equal(e.confusion.labels.length, 2);
  assert.equal(e.predictions, 1);
  assert.equal(e.hasWeights, true);
  assert.equal(e.modelName, 'sinav');
  assert.equal(e.modelId, 'sinav');
  assert.ok(Date.parse(e.createdAt));
});

test('buildTrainingEvidence flags browser kNN runs', () => {
  const e = buildTrainingEvidence({ ...ENGINE_RESULT, modelName: 'kNN (k=5) · Sınıflandırma' });
  assert.equal(e.source, 'browser-knn');
});

test('buildTrainingEvidence requires a result object', () => {
  assert.throws(() => buildTrainingEvidence(null), /eksik/);
});

test('evidenceFilename and evidenceNotation are stable', () => {
  const e = buildTrainingEvidence(ENGINE_RESULT, { modelName: 'sinav', modelId: 'sinav' });
  assert.equal(evidenceFilename(e), 'derinlik-evidence-sinav.json');
  assert.match(evidenceNotation(e), /local engine/);
  assert.match(evidenceNotation(e), /Doğruluk %100\.0/);
});


test('recordEvidence stores a record with an id and dedupes by model', async () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
  // recordEvidence expects crypto.randomUUID in the import scope; provide it
  if (!globalThis.crypto?.randomUUID) {
    globalThis.crypto = { randomUUID: () => `test-${Math.random().toString(36).slice(2, 10)}` };
  }
  const { recordEvidence, loadEvidence, buildTrainingEvidence, recordPredictionEvidence, deleteEvidence } = await import('../src/lib/evidence.js');
  const learned = buildTrainingEvidence({
    taskType: 'Sınıflandırma', target: 'sinif', features: ['x'], train: 10, test: 5,
    modelName: 'MLP · yerel motor', knn: { primary: 'Doğruluk %100.0', detail: '5/5' },
    base: { primary: 'Doğruluk %50.0', detail: 'baz' }, predictions: [1, 2],
  }, { modelName: 'sinav', modelId: 'sinav' });
  const first = recordEvidence(learned);
  assert.ok(first.id, 'first record has an id');
  assert.equal(first.kind, 'training-evidence');
  const second = recordEvidence({ ...learned, id: undefined });
  assert.ok(second.id, 'second record gets an id');
  // Both were recorded: latest wins, but the same-model training evidence dedupes.
  assert.equal(loadEvidence('sinav').length, 1, 'same-model training evidence is deduplicated');

  // Prediction evidence keeps timestamped prediction records.
  const pred = recordPredictionEvidence({ modelId: 'sinav', prediction: 'evet' });
  assert.ok(pred.id);
  assert.equal(pred.kind, 'prediction-evidence');
  const all = loadEvidence('sinav');
  assert.equal(all.length, 2, 'training + prediction records kept');

  assert.equal(deleteEvidence(pred.id), true);
  assert.equal(loadEvidence('sinav').length, 1, 'prediction evidence removed');
});

test('evidenceToMarkdown renders training and prediction evidence records', async () => {
  const { evidenceToMarkdown } = await import('../src/lib/evidence.js');

  // Training evidence renders the machine-readable sections.
  const md = evidenceToMarkdown({
    kind: 'training-evidence',
    createdAt: '2026-11-30T12:00:00.000Z',
    source: 'local-engine',
    fileName: 'sample.csv',
    target: 'gecti',
    taskType: 'Sınıflandırma',
    features: ['a', 'b'],
    split: { train: 24, test: 6 },
    label: 'yerel motor',
    metrics: { primary: 'Doğruluk %95.0', detail: '5/6' },
    baseline: { primary: 'Doğruluk %66.7', detail: '4/6' },
    loss: { first: 0.9, last: 0.2, points: 3 },
    crossValidation: { method: 'K-fold (5)', metric: 'accuracy', mean: 0.92, folds: [0.9, 0.95, 0.88, 0.93, 0.97] },
    featureImportance: [{ feature: 'a', importance: 0.12 }],
    confusion: { labels: ['no', 'yes'], matrix: [[5, 1], [0, 6]] },
    predictions: 6,
    hasWeights: true,
    modelId: 'sinav',
  });
  assert.ok(md.includes('# Derinlik evidence record'), 'has title');
  assert.ok(md.includes('**kind**: training-evidence'));
  assert.ok(md.includes('**split**: 24 train / 6 test'));
  assert.ok(md.includes('`a`') === false && md.includes('| a | 0.12 |'), 'feature importance table row');
  assert.ok(md.includes('| actual \\ predicted | no | yes |'));
  assert.ok(md.includes('weights'));

  // Prediction evidence renders a minimal record.
  const predMd = evidenceToMarkdown({ kind: 'prediction-evidence', createdAt: '2026-11-30T12:00:00.000Z', modelId: 'sinav', prediction: 'evet' });
  assert.ok(predMd.includes('**kind**: prediction-evidence'));
  assert.ok(predMd.includes('**prediction**: evet'));
  assert.ok(!predMd.includes('Cross-validation'));

  const batchMd = evidenceToMarkdown({ kind: 'prediction-evidence', createdAt: '2026-11-30T12:00:00.000Z', modelId: 'sinav', batchCount: 10 });
  assert.ok(batchMd.includes('**batch**: 10 rows'));
});
