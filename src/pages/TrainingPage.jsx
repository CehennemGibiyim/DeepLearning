import { useEffect, useRef, useState } from 'react';
import { BarChart3, CircleHelp, Clock3, Database, FolderOpen, Gauge, LockKeyhole, Plus, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { CopyButton, PageHeading } from '../components/ui.jsx';
import { useLang } from '../i18n.js';
import { addResult } from '../lib/results.js';
import { parseCsv } from '../lib/csv.js';
import { buildTrainingEvidence, recordEvidence, downloadEvidence, latestEvidence, evidenceFilename, evidenceNotation, recordPredictionEvidence } from '../lib/evidence.js';

const SAMPLE_CSV = `calisma_saati,devamsizlik,onceki_not,sinav_notu,gecti
2,4,55,48,0
5,1,72,78,1
8,0,85,92,1
3,3,60,57,0
7,1,78,84,1
4,2,66,63,0
9,0,90,96,1
1,5,45,38,0
6,1,74,81,1
5,2,69,71,1
3,4,58,52,0
8,1,83,89,1
4,3,64,60,0
7,0,80,87,1
2,5,50,44,0
6,2,71,76,1
9,1,88,93,1
3,2,62,59,0
5,1,70,74,1
4,4,61,55,0
7,2,77,82,1
8,0,86,90,1
2,3,54,47,0
6,1,75,80,1
5,3,67,66,0
9,0,91,97,1
1,4,48,41,0
7,1,79,85,1
4,2,65,62,0
8,1,84,88,1`;


function SavedModelsPanel({ weights, result, onToastError }) {
  const lang = useLang();
  const [saved, setSaved] = useState([]);
  const [totalBytes, setTotalBytes] = useState(0);
  const [selected, setSelected] = useState('');
  const [modelName, setModelName] = useState('modelim');
  const [inputs, setInputs] = useState({});
  const [prediction, setPrediction] = useState(null);
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState(() => { try { return JSON.parse(localStorage.getItem('derinlik-predictions') || '[]'); } catch { return []; } });
  const [batchSummary, setBatchSummary] = useState(null);
  const [evidenceInfo, setEvidenceInfo] = useState(null);
  const recordPrediction = (modelId, value) => {
    setHistory((items) => {
      const next = [{ model: modelId, prediction: String(value), at: Date.now() }, ...items].slice(0, 200);
      try { localStorage.setItem('derinlik-predictions', JSON.stringify(next)); } catch { /* yoksay */ }
      return next;
    });
  };
  const refresh = async () => {
    try { const r = await fetch('/api/saved-models'); const d = await r.json(); setSaved(d.models ?? []); setTotalBytes(d.total_bytes ?? 0); setSelected((cur) => cur || d.models?.[0]?.id || ''); }
    catch { setSaved([]); }
  };
  useEffect(() => { setEvidenceInfo(latestEvidence(selected)); }, [selected]);
  useEffect(() => { refresh(); }, []);
  const current = saved.find((m) => m.id === selected);
  const save = async () => {
    if (!weights) { setMessage(lang === 'en' ? 'Train an MLP in the local-engine mode first; the saved weights come from that result.' : 'Önce Yerel motor modunda bir MLP eğit; kaydedilecek ağırlıklar o sonuçtan gelir.'); return; }
    let evidenceRecord = null;
    try {
      evidenceRecord = result ? buildTrainingEvidence(result, { modelName: modelName.trim(), modelId: modelName.trim() }) : null;
      const r = await fetch('/api/models/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model_id: modelName.trim(), weights, evidence: evidenceRecord ?? undefined }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || (lang === 'en' ? 'Model could not be saved.' : 'Model kaydedilemedi.'));
      if (evidenceRecord) {
        recordEvidence(evidenceRecord);
        setEvidenceInfo(evidenceRecord);
        try { downloadEvidence(evidenceRecord, evidenceFilename(evidenceRecord)); } catch { /* dosya indirmesi engellenebilir */ }
      }
      setMessage(lang === 'en' ? (evidenceRecord ? `${d.saved} saved with evidence record. Note: the evidence file was downloaded automatically.` : `${d.saved} saved.`) : (evidenceRecord ? `${d.saved} kaydedildi ve kanıt kaydı otomatik indirildi.` : `${d.saved} kaydedildi.`));
      refresh();
    } catch (err) { setMessage(err.message); if (onToastError) onToastError(err.message); }
  };
  const predict = async () => {
    setPrediction(null); setMessage('');
    try {
      const features = Object.fromEntries((current?.features ?? []).map((f) => [f, Number(inputs[f])]));
      const r = await fetch('/api/predict', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model_id: selected, features }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || (lang === 'en' ? 'Prediction failed.' : 'Tahmin yapılamadı.'));
      setPrediction(d);
      recordPrediction(selected, d.prediction);
      recordPredictionEvidence({ modelId: selected, prediction: d.prediction });
      addResult({ type: 'training', model: lang === 'en' ? `Saved model: ${selected}` : `Kayıtlı model: ${selected}`, prompt: JSON.stringify(features), content: `${lang === 'en' ? 'Prediction:' : 'Tahmin:'} ${d.prediction}${d.probabilities ? ' · ' + Object.entries(d.probabilities).map(([k, v]) => `${k}: %${Math.round(v * 100)}`).join(', ') : ''}` });
    } catch (err) { setMessage(err.message); }
  };

  const runBatch = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !current) return;
    setBatchSummary(null); setMessage('');
    try {
      const rows = parseCsv(await file.text()).rows.slice(0, 500);
      const r = await fetch('/api/predict/batch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model_id: selected, rows }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || (lang === 'en' ? 'Batch prediction failed.' : 'Toplu tahmin yapılamadı.'));
      d.predictions.forEach((x) => recordPrediction(selected, x.prediction));
      recordPredictionEvidence({ modelId: selected, batchCount: d.count });
      const csv = [lang === 'en' ? 'row,prediction' : 'satir,tahmin', ...d.predictions.map((x) => `${x.row},${String(x.prediction).replaceAll(',', ' ')}`)].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' }); const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'toplu-tahmin.csv'; a.click(); URL.revokeObjectURL(url);
      setBatchSummary(lang === 'en' ? `${d.count} rows predicted, toplu-tahmin.csv downloaded.` : `${d.count} satır tahmin edildi, toplu-tahmin.csv indirildi.`);
      addResult({ type: 'training', model: lang === 'en' ? `Saved model (batch): ${selected}` : `Kayıtlı model (toplu): ${selected}`, prompt: `${file.name} · ${d.count} ${lang === 'en' ? 'rows' : 'satır'}`, content: d.predictions.slice(0, 20).map((x) => `#${x.row}: ${x.prediction}`).join('\n') });
    } catch (err) { setMessage(err.message); }
  };
  const modelHistory = history.filter((h) => h.model === selected);
  const labelCounts = Object.entries(modelHistory.reduce((acc, h) => ({ ...acc, [h.prediction]: (acc[h.prediction] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const maxCount = Math.max(1, ...labelCounts.map(([, c]) => c));
  return <section className="analysis-panel"><div className="vision-panel-heading"><div><b>{lang === 'en' ? 'Saved models & prediction' : 'Kayıtlı modeller ve tahmin'}</b><small>{lang === 'en' ? 'The engine stores models under ~/.derinlik/models (override with DERINLIK_MODELS_DIR)' : 'Motor, modelleri ~/.derinlik/models altında saklar (DERINLIK_MODELS_DIR ile değişir)'}</small>{totalBytes > 0 && <small className="models-total">{lang === 'en' ? `${saved.length} models · ${(totalBytes / 1024).toFixed(1)} KB total` : `${saved.length} model · ${(totalBytes / 1024).toFixed(1)} KB toplam`}</small>}</div><button type="button" className="refresh-models" onClick={refresh}>{lang === 'en' ? 'Refresh' : 'Yenile'}</button></div>
    <div className="suggest-grid"><input aria-label={lang === 'en' ? 'Model name' : 'Model adı'} value={modelName} onChange={(e) => setModelName(e.target.value)} placeholder={lang === 'en' ? 'Model name (e.g. test-model)' : 'Model adı (örn. sinav-modeli)'} /><button type="button" className="button button-primary small-button" onClick={save} disabled={!weights}>{lang === 'en' ? 'Save last run' : 'Son eğitimi kaydet'}</button>
    <select aria-label={lang === 'en' ? 'Saved model' : 'Kayıtlı model'} className="vision-model-select" value={selected} onChange={(e) => { setSelected(e.target.value); setPrediction(null); }}><option value="">{lang === 'en' ? 'Select a saved model' : 'Kayıtlı model seç'}</option>{saved.map((m) => <option key={m.id} value={m.id}>{m.id} ({m.is_regression ? (lang === 'en' ? 'regression' : 'regresyon') : (lang === 'en' ? 'classification' : 'sınıflandırma')}{m.size_bytes ? ` · ${(m.size_bytes / 1024).toFixed(1)} KB` : ''}{m.has_evidence ? (lang === 'en' ? ' · evidence' : ' · kanıt') : ''})</option>)}</select>{selected && <><button type="button" className="copy-button" onClick={async () => { const name = window.prompt(lang === 'en' ? 'New model name:' : 'Yeni model adı:', selected); if (!name || name.trim() === selected) return; try { const r = await fetch('/api/models/rename', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model_id: selected, new_id: name.trim() }) }); const d = await r.json(); if (!r.ok) throw new Error(d.error || (lang === 'en' ? 'Could not rename.' : 'Yeniden adlandırılamadı.')); setMessage(`${d.renamed} → ${d.to}`); setSelected(d.to); refresh(); } catch (err) { setMessage(err.message); } }}>{lang === 'en' ? 'Rename' : 'Yeniden adlandır'}</button><button type="button" className="copy-button" onClick={async () => { if (!window.confirm(lang === 'en' ? `Delete ${selected} permanently?` : `${selected} kalıcı olarak silinsin mi?`)) return; try { const r = await fetch('/api/models/remove', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model_id: selected }) }); const d = await r.json(); if (!r.ok) throw new Error(d.error || (lang === 'en' ? 'Could not delete.' : 'Silinemedi.')); setMessage(lang === 'en' ? `${d.deleted} deleted.` : `${d.deleted} silindi.`); setSelected(''); refresh(); } catch (err) { setMessage(err.message); } }}>{lang === 'en' ? 'Delete model' : 'Modeli sil'}</button></>}</div>
    {current && <div className="suggest-grid" style={{ marginTop: 9 }}>{current.features.map((f) => <label key={f}><span>{f.toUpperCase()}</span><input type="number" step="any" aria-label={f} value={inputs[f] ?? ''} onChange={(e) => setInputs({ ...inputs, [f]: e.target.value })} /></label>)}<button type="button" className="button button-primary small-button" onClick={predict}>{lang === 'en' ? 'Predict' : 'Tahmin yap'}</button></div>}
    {prediction && <p className="result-note" role="status">{lang === 'en' ? 'Prediction:' : 'Tahmin:'} <b>{String(prediction.prediction)}</b>{prediction.probabilities ? ` · ${Object.entries(prediction.probabilities).map(([k, v]) => `${k}: %${Math.round(v * 100)}`).join(' · ')}` : ''} · {lang === 'en' ? 'saved to Outputs' : "Sonuçlar'a kaydedildi"}</p>}
    {prediction && (prediction.probabilities ? Math.max(...Object.values(prediction.probabilities)) < 0.7 : false) && <p className="low-confidence" role="status">⚠ {lang === 'en' ? 'Low confidence' : 'Düşük güven'}: {lang === 'en' ? 'max probability %' + Math.round(Math.max(...Object.values(prediction.probabilities)) * 100) + ' — treat this prediction with care.' : 'maks olasılık %' + Math.round(Math.max(...Object.values(prediction.probabilities)) * 100) + ' — tahmini dikkatle kullan.'}</p>}
    {message && <p className="result-note">{message}</p>}
    {evidenceInfo && <p className="result-note" role="status"><ShieldCheck size={12} aria-hidden="true" /> {lang === 'en' ? 'Evidence recorded' : 'Kanıt kaydedildi'} · <b>{evidenceNotation(evidenceInfo)}</b> <button type="button" className="copy-button" onClick={() => { try { downloadEvidence(evidenceInfo, evidenceFilename(evidenceInfo)); } catch { /* indirme engelli olabilir */ } }}>{lang === 'en' ? 'Download evidence (JSON)' : 'Kanıt kaydını indir (JSON)'}</button></p>}
    {current && <div className="suggest-grid" style={{ marginTop: 9 }}><label><span>{lang === 'en' ? 'BATCH PREDICTION CSV (feature columns)' : 'TOPLU TAHMİN CSV (özellik sütunlarıyla)'}</span><input type="file" accept=".csv,text/csv" aria-label={lang === 'en' ? 'Batch prediction CSV file' : 'Toplu tahmin CSV dosyası'} onChange={runBatch} /></label>{batchSummary && <p className="result-note" role="status">{batchSummary}</p>}</div>}
    {selected && modelHistory.length > 1 && <div className="importance-list"><span>{lang === 'en' ? 'PREDICTIONS OVER TIME' : 'ZAMAN İÇİNDE TAHMİNLER'} ({lang === 'en' ? 'last' : 'son'} {Math.min(30, modelHistory.length)})</span><svg viewBox="0 0 300 60" role="img" aria-label={lang === 'en' ? 'Predictions over time' : 'Zaman içinde tahminler'} preserveAspectRatio="none" style={{ width: '100%', height: 60 }}>{(() => { const seq = [...modelHistory].slice(0, 30).reverse(); const labels = [...new Set(seq.map((h) => h.prediction))]; return seq.map((h, i) => { const y = labels.length > 1 ? 8 + (labels.indexOf(h.prediction) / (labels.length - 1)) * 44 : 30; return <circle key={i} cx={6 + (i / Math.max(1, seq.length - 1)) * 288} cy={y} r="3" fill="#9878ff"><title>{`${h.prediction} · ${new Date(h.at).toLocaleString()}`}</title></circle>; }); })()}</svg><small className="spark-axis"><span>{lang === 'en' ? 'oldest' : 'en eski'} · {new Date([...modelHistory].slice(0, 30).reverse()[0].at).toLocaleString()}</span><span>{lang === 'en' ? 'latest' : 'en yeni'} · {new Date([...modelHistory].slice(0, 30).reverse().at(-1).at).toLocaleString()}</span></small>
    <small className="spark-legend">{[...new Set(modelHistory.map((h) => h.prediction))].join(' · ')}</small></div>}
    {selected && labelCounts.length > 0 && <div className="importance-list"><span>{lang === 'en' ? 'PREDICTION HISTORY' : 'TAHMİN GEÇMİŞİ'} — {selected.toUpperCase()} ({modelHistory.length} {lang === 'en' ? 'predictions' : 'tahmin'})</span>{labelCounts.map(([label, count]) => <div key={label} className="importance-row"><b>{label}</b><div className="pull-bar"><i style={{ width: `${(count / maxCount) * 100}%` }} /></div><small>{count} {lang === 'en' ? 'times' : 'kez'}</small></div>)}</div>}
    {!saved.length && <p className="result-note">{lang === 'en' ? 'No saved models yet. Train with the local engine and press Save.' : 'Henüz kayıtlı model yok. Yerel motorda eğitim yapıp "Son eğitimi kaydet"e bas.'}</p>}
  </section>;
}

export function TrainingPage({ onQuick }) {
  const lang = useLang();
  const [fileName, setFileName] = useState('');
  const [data, setData] = useState([]);
  const [target, setTarget] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [trainProgress, setTrainProgress] = useState(null);
  const trainAbortRef = useRef(null);
  const [mode, setMode] = useState('engine');
  const [epochs, setEpochs] = useState(60);
  const [hiddenUnits, setHiddenUnits] = useState(8);
  const [learningRate, setLearningRate] = useState(0.05);
  const [testSize, setTestSize] = useState(0.2);
  const [clusterK, setClusterK] = useState(3);
  const [extra, setExtra] = useState(null);
  const columns = data.length ? Object.keys(data[0]) : [];
  const numericColumns = columns.filter((col) => data.some((r) => r[col] !== '' && !Number.isNaN(Number(r[col]))) && data.filter((r) => r[col] !== '').every((r) => !Number.isNaN(Number(r[col]))));
  const targetNumeric = target && numericColumns.includes(target);
  const targetValues = target ? data.map((r) => r[target]).filter((v) => v !== '') : [];
  const uniqueTargets = [...new Set(targetValues)];
  const taskType = !target ? '' : (targetNumeric && uniqueTargets.length > 10 ? 'Regresyon' : 'Sınıflandırma');

  const loadText = (text, name) => {
    try {
      const parsed = parseCsv(text);
      if (parsed.length > 5000) throw new Error(lang === 'en' ? 'Maximum 5,000 rows are supported for the browser experiment.' : 'Tarayıcı deneyi için en fazla 5.000 satır destekleniyor.');
      setData(parsed); setFileName(name); setResult(null); setError('');
      const cols = Object.keys(parsed[0]);
      setTarget(cols[cols.length - 1] || '');
    } catch (err) { setError(err.message || (lang === 'en' ? 'Could not read CSV.' : 'CSV okunamadı.')); setData([]); setFileName(''); }
  };
  const chooseFile = (event) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    if (!/\.csv$/i.test(selected.name) && selected.type !== 'text/csv') { setError(lang === 'en' ? 'Please choose a .csv file.' : 'Lütfen bir .csv dosyası seç.'); return; }
    if (selected.size > 5 * 1024 * 1024) { setError(lang === 'en' ? 'The CSV is larger than the 5 MB limit.' : 'CSV boyutu 5 MB sınırını aşıyor.'); return; }
    const reader = new FileReader();
    reader.onload = () => loadText(String(reader.result ?? ''), selected.name);
    reader.onerror = () => setError(lang === 'en' ? 'The file could not be read.' : 'Dosya okunamadı.');
    reader.readAsText(selected);
  };

  const columnStats = (col) => {
    const values = data.map((r) => r[col]).filter((v) => v !== '');
    const missing = data.length - values.length;
    if (numericColumns.includes(col)) {
      const nums = values.map(Number);
      const mean = nums.reduce((a, b) => a + b, 0) / (nums.length || 1);
      return { missing, text: `min ${Math.min(...nums).toFixed(2)} · maks ${Math.max(...nums).toFixed(2)} · ort ${mean.toFixed(2)}` };
    }
    return { missing, text: `${new Set(values).size} farklı değer` };
  };

  const runExperiment = () => {
    setError(''); setResult(null);
    if (!data.length) { setError(lang === 'en' ? 'Load a dataset first.' : 'Önce bir veri seti yükle.'); return; }
    if (!target) { setError(lang === 'en' ? 'Pick a target column.' : ' bir hedef sütun seç.'); return; }
    const features = numericColumns.filter((c) => c !== target);
    if (!features.length) { setError(lang === 'en' ? 'At least one numeric feature column is required besides the target.' : 'Hedef dışında en az bir sayısal özellik sütunu gerekli.'); return; }
    const usable = data.filter((r) => r[target] !== '' && features.every((f) => r[f] !== '' && !Number.isNaN(Number(r[f]))));
    if (usable.length < 10) { setError(lang === 'en' ? 'At least 10 complete rows are required for the experiment.' : 'Deney için en az 10 eksiksiz satır gerekli.'); return; }
    setRunning(true);
    window.setTimeout(() => {
      try {
        // Deterministic shuffle (seeded) + 80/20 split
        let seed = 42;
        const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        const shuffled = [...usable];
        for (let i = shuffled.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
        const split = Math.max(1, Math.floor(shuffled.length * (1 - Number(testSize))));
        const train = shuffled.slice(0, split); const test = shuffled.slice(split);
        const stats = features.map((f) => { const vs = train.map((r) => Number(r[f])); const mean = vs.reduce((a, b) => a + b, 0) / vs.length; const sd = Math.sqrt(vs.reduce((a, b) => a + (b - mean) ** 2, 0) / vs.length) || 1; return { mean, sd }; });
        const vec = (r) => features.map((f, i) => (Number(r[f]) - stats[i].mean) / stats[i].sd);
        const isRegression = taskType === 'Regresyon';
        const k = Math.min(5, train.length);
        const knnPredict = (r) => {
          const v = vec(r);
          const neighbors = train.map((tr) => ({ d: Math.sqrt(vec(tr).reduce((s, x, i) => s + (x - v[i]) ** 2, 0)), y: tr[target] })).sort((a, b) => a.d - b.d).slice(0, k);
          if (isRegression) return neighbors.reduce((s, n) => s + Number(n.y), 0) / neighbors.length;
          const counts = {};
          neighbors.forEach((n) => { counts[n.y] = (counts[n.y] || 0) + 1; });
          return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        };
        const baselinePredict = () => {
          if (isRegression) return train.reduce((s, r) => s + Number(r[target]), 0) / train.length;
          const counts = {};
          train.forEach((r) => { counts[r[target]] = (counts[r[target]] || 0) + 1; });
          return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        };
        const evaluate = (predict) => {
          const preds = test.map(predict); const actual = test.map((r) => r[target]);
          if (isRegression) {
            const errs = actual.map((y, i) => Number(y) - preds[i]);
            const rmse = Math.sqrt(errs.reduce((s, e) => s + e * e, 0) / errs.length);
            const mae = errs.reduce((s, e) => s + Math.abs(e), 0) / errs.length;
            const mean = actual.reduce((s, y) => s + Number(y), 0) / actual.length;
            const ssTot = actual.reduce((s, y) => s + (Number(y) - mean) ** 2, 0) || 1;
            const r2 = 1 - errs.reduce((s, e) => s + e * e, 0) / ssTot;
            return { primary: `RMSE ${rmse.toFixed(3)}`, detail: `MAE ${mae.toFixed(3)} · R² ${r2.toFixed(3)}` };
          }
          const correct = actual.filter((y, i) => String(y) === String(preds[i])).length;
          return { primary: `Doğruluk ${(100 * correct / actual.length).toFixed(1)}%`, detail: `${correct}/${actual.length} test örneği doğru` };
        };
        const knn = evaluate(knnPredict); const base = evaluate(baselinePredict);
        let confusion;
        if (!isRegression) {
          const labs = [...new Set(usable.map((r) => String(r[target])))].sort();
          const testPreds = test.map((r) => String(knnPredict(r)));
          confusion = { labels: labs, matrix: labs.map((rl) => labs.map((cl) => test.filter((r, i) => String(r[target]) === rl && testPreds[i] === cl).length)) };
        }
        // 5-fold cross-validation for kNN (same preprocessing per fold)
        const knnWith = (trainSet, foldStats, r) => {
          const v = features.map((f, i) => (Number(r[f]) - foldStats[i].mean) / foldStats[i].sd);
          const kk = Math.min(5, trainSet.length);
          const neighbors = trainSet.map((tr) => ({ d: Math.sqrt(features.reduce((s, f, i) => s + (((Number(tr[f]) - foldStats[i].mean) / foldStats[i].sd) - v[i]) ** 2, 0)), y: tr[target] })).sort((a, b) => a.d - b.d).slice(0, kk);
          if (isRegression) return neighbors.reduce((s, n) => s + Number(n.y), 0) / neighbors.length;
          const counts = {};
          neighbors.forEach((n) => { counts[n.y] = (counts[n.y] || 0) + 1; });
          return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        };
        const foldScores = [];
        const FOLDS = 5;
        for (let fold = 0; fold < FOLDS; fold += 1) {
          const foldTest = shuffled.filter((_, i) => i % FOLDS === fold);
          const foldTrain = shuffled.filter((_, i) => i % FOLDS !== fold);
          if (!foldTest.length || !foldTrain.length) continue;
          const foldStats = features.map((f) => { const vs = foldTrain.map((r) => Number(r[f])); const mean = vs.reduce((a, b) => a + b, 0) / vs.length; return { mean, sd: Math.sqrt(vs.reduce((a, b) => a + (b - mean) ** 2, 0) / vs.length) || 1 }; });
          const preds = foldTest.map((r) => knnWith(foldTrain, foldStats, r));
          if (isRegression) {
            const mean = foldTest.reduce((s, r) => s + Number(r[target]), 0) / foldTest.length;
            const ssTot = foldTest.reduce((s, r) => s + (Number(r[target]) - mean) ** 2, 0) || 1;
            const ssRes = foldTest.reduce((s, r, i) => s + (Number(r[target]) - preds[i]) ** 2, 0);
            foldScores.push(Number((1 - ssRes / ssTot).toFixed(3)));
          } else {
            foldScores.push(Number((foldTest.filter((r, i) => String(r[target]) === String(preds[i])).length / foldTest.length).toFixed(3)));
          }
        }
        const cv = foldScores.length ? { method: '5 katlı çapraz doğrulama (kNN)', metric: isRegression ? 'R²' : 'doğruluk', mean: Number((foldScores.reduce((a, b) => a + b, 0) / foldScores.length).toFixed(3)), folds: foldScores } : undefined;
        const summary = { taskType, target, features, train: train.length, test: test.length, knn, base, fileName: fileName || 'örnek veri', confusion, cv, predictions: test.map((r) => ({ actual: r[target], predicted: knnPredict(r) })) };
        setResult(summary);
        addResult({ type: 'training', model: `kNN (k=${k}) · ${taskType}`, prompt: `${summary.fileName} · ${lang === 'en' ? 'target:' : 'hedef:'} ${target} · ${lang === 'en' ? 'features:' : 'özellikler:'} ${features.join(', ')}`, content: `kNN: ${knn.primary} (${knn.detail})\n${lang === 'en' ? 'Baseline' : 'Baz model'}: ${base.primary} (${base.detail})\n${lang === 'en' ? 'Train' : 'Eğitim'}: ${train.length} ${lang === 'en' ? 'rows' : 'satır'} · ${lang === 'en' ? 'Test' : 'Test'}: ${test.length} ${lang === 'en' ? 'rows' : 'satır'} · ${lang === 'en' ? 'Split' : 'Bölünme'}: %80/%20 (${lang === 'en' ? 'fixed seed' : 'sabit tohum'} 42)`, fileName: summary.fileName });
      } catch (err) { setError(err.message || (lang === 'en' ? 'The experiment could not run.' : 'Deney çalıştırılamadı.')); }
      finally { setRunning(false); }
    }, 30);
  };


  const runEngineExperiment = async () => {
    setError(''); setResult(null); setTrainProgress(null);
    if (!data.length) { setError(lang === 'en' ? 'Load a dataset first.' : 'Önce bir veri seti yükle.'); return; }
    if (!target) { setError(lang === 'en' ? 'Pick a target column.' : 'Bir hedef sütun seç.'); return; }
    setRunning(true);
    const controller = new AbortController();
    trainAbortRef.current = controller;
    try {
      const response = await fetch('/api/train/stream', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal, body: JSON.stringify({ rows: data, target, epochs: Number(epochs), hidden_units: Number(hiddenUnits), learning_rate: Number(learningRate), test_size: Number(testSize) }) });
      if (!response.ok || !response.body) { const payload = await response.json().catch(() => ({})); throw new Error(payload.error || (lang === 'en' ? 'Training did not complete. Is the local engine running? (python engine/server.py)' : 'Eğitim tamamlanamadı. Yerel motor çalışıyor mu? (python engine/server.py)')); }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = ''; let payload = null;
      for (;;) {
        const { done, value } = await reader.read();
        if (value) buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n'); buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line);
          if (event.type === 'progress') setTrainProgress(event);
          else if (event.type === 'done') payload = event;
          else if (event.type === 'error') throw new Error(event.error || (lang === 'en' ? 'Training error.' : 'Eğitim hatası.'));
        }
        if (done) break;
      }
      if (!payload) throw new Error(lang === 'en' ? 'No training result received.' : 'Eğitim sonucu alınamadı.');
      const summary = { taskType: payload.task_type, target: payload.target, features: payload.features, train: payload.train_rows, test: payload.test_rows, knn: payload.metrics, base: payload.baseline, fileName: fileName || 'örnek veri', modelName: `${payload.model} · yerel motor`, lossHistory: payload.loss_history, confusion: payload.confusion, cv: payload.cross_validation, weights: payload.model_weights, predictions: payload.test_predictions, importance: payload.feature_importance };
      setResult(summary);
      addResult({ type: 'training', model: `${payload.model} · ${payload.task_type}`, prompt: `${summary.fileName} · ${lang === 'en' ? 'target:' : 'hedef:'} ${payload.target} · ${payload.epochs} epoch`, content: `${payload.model}: ${payload.metrics.primary} (${payload.metrics.detail})\n${lang === 'en' ? 'Baseline' : 'Baz model'}: ${payload.baseline.primary} (${payload.baseline.detail})\n${lang === 'en' ? 'Train' : 'Eğitim'}: ${payload.train_rows} · ${lang === 'en' ? 'Test' : 'Test'}: ${payload.test_rows} · ${lang === 'en' ? 'Final loss' : 'Son kayıp'}: ${payload.final_loss}`, fileName: summary.fileName });
    } catch (err) {
      if (err.name === 'AbortError') setError(lang === 'en' ? 'Training was cancelled by the user.' : 'Eğitim kullanıcı tarafından iptal edildi.');
      else setError(err.message || (lang === 'en' ? 'The local engine could not be reached.' : 'Yerel motora ulaşılamadı.'));
    } finally { setRunning(false); setTrainProgress(null); trainAbortRef.current = null; }
  };
  const cancelTraining = () => { trainAbortRef.current?.abort(); };


  const runClustering = () => {
    const feats = numericColumns.filter((c) => c !== target);
    if (!feats.length || data.length < 6) { setError(lang === 'en' ? 'Clustering needs numeric columns and at least 6 rows.' : 'Kümeleme için sayısal sütunlar ve en az 6 satır gerekli.'); return; }
    const rows = data.filter((r) => feats.every((f) => r[f] !== ''));
    const stats = feats.map((f) => { const vs = rows.map((r) => Number(r[f])); const m = vs.reduce((a, b) => a + b, 0) / vs.length; return { m, sd: Math.sqrt(vs.reduce((a, b) => a + (b - m) ** 2, 0) / vs.length) || 1 }; });
    const vecs = rows.map((r) => feats.map((f, i) => (Number(r[f]) - stats[i].m) / stats[i].sd));
    const k = Math.min(Number(clusterK), rows.length);
    let centers = vecs.filter((_, i) => i % Math.max(1, Math.floor(vecs.length / k)) === 0).slice(0, k);
    let assign = new Array(rows.length).fill(0);
    for (let iter = 0; iter < 50; iter += 1) {
      assign = vecs.map((v) => { let best = 0, bd = Infinity; centers.forEach((c, ci) => { const d = v.reduce((s, x, i) => s + (x - c[i]) ** 2, 0); if (d < bd) { bd = d; best = ci; } }); return best; });
      const next = centers.map((c, ci) => { const members = vecs.filter((_, i) => assign[i] === ci); return members.length ? c.map((_, fi) => members.reduce((s, v) => s + v[fi], 0) / members.length) : c; });
      if (JSON.stringify(next) === JSON.stringify(centers)) break;
      centers = next;
    }
    const sizes = centers.map((_, ci) => assign.filter((a) => a === ci).length);
    const out = { kind: lang === 'en' ? 'Clustering (k-means)' : 'Kümeleme (k-means)', text: sizes.map((s, i) => lang === 'en' ? `Cluster ${i + 1}: ${s} rows` : `Küme ${i + 1}: ${s} satır`).join(' · '), sizes, feats };
    setExtra(out);
    addResult({ type: 'training', model: `k-means (k=${k})`, prompt: `${fileName || (lang === 'en' ? 'data' : 'veri')} · ${lang === 'en' ? 'features:' : 'özellikler:'} ${feats.join(', ')}`, content: out.text, fileName: fileName || (lang === 'en' ? 'data' : 'veri') });
  };
  const runAnomaly = () => {
    const col = target && numericColumns.includes(target) ? target : numericColumns[0];
    if (!col) { setError(lang === 'en' ? 'A numeric column is required for anomaly detection.' : 'Anomali için sayısal sütun gerekli.'); return; }
    const clean = data.map((r, i) => ({ i, v: Number(r[col]), raw: r[col] })).filter((x) => x.raw !== '' && !Number.isNaN(x.v));
    const mean = clean.reduce((s, x) => s + x.v, 0) / (clean.length || 1);
    const sd = Math.sqrt(clean.reduce((s, x) => s + (x.v - mean) ** 2, 0) / (clean.length || 1)) || 1;
    const found = clean.filter((x) => Math.abs((x.v - mean) / sd) > 2.5);
    const out = { kind: lang === 'en' ? `Anomaly detection · ${col}` : `Anomali tespiti · ${col}`, text: found.length ? found.slice(0, 12).map((x) => lang === 'en' ? `Row ${x.i + 2}: ${x.v} (z=${((x.v - mean) / sd).toFixed(2)})` : `Satır ${x.i + 2}: ${x.v} (z=${((x.v - mean) / sd).toFixed(2)})`).join('\n') : (lang === 'en' ? 'No anomaly found above the threshold (|z| > 2.5).' : 'Eşik (|z| > 2.5) üzerinde anomali bulunamadı.'), sizes: [], feats: [col] };
    setExtra(out);
    addResult({ type: 'training', model: lang === 'en' ? 'Anomaly (z-score)' : 'Anomali (z-skoru)', prompt: `${fileName || (lang === 'en' ? 'data' : 'veri')} · ${lang === 'en' ? 'column:' : 'sütun:'} ${col}`, content: out.text, fileName: fileName || (lang === 'en' ? 'data' : 'veri') });
  };
  const runForecast = () => {
    const col = target && numericColumns.includes(target) ? target : numericColumns[0];
    if (!col) { setError(lang === 'en' ? 'A numeric column is required for the time series.' : 'Zaman serisi için sayısal sütun gerekli.'); return; }
    const series = data.map((r) => Number(r[col])).filter((v) => !Number.isNaN(v));
    if (series.length < 8) { setError(lang === 'en' ? 'At least 8 numeric values are required for the time series.' : 'Zaman serisi için en az 8 sayısal değer gerekli.'); return; }
    const horizon = 5; const win = Math.min(5, series.length);
    const ma = [];
    for (let h = 0; h < horizon; h += 1) { const pool = [...series.slice(-win + Math.min(h, 0)), ...ma].slice(-win); const base = [...series, ...ma]; ma.push(base.slice(-win).reduce((a, b) => a + b, 0) / win); }
    const n = series.length; const xm = (n - 1) / 2; const ym = series.reduce((a, b) => a + b, 0) / n;
    const slope = series.reduce((s, y, x) => s + (x - xm) * (y - ym), 0) / (series.reduce((s, _y, x) => s + (x - xm) ** 2, 0) || 1);
    const trend = Array.from({ length: horizon }, (_, h) => ym + slope * (n + h - xm));
    const combined = trend.map((v, i) => ((v + ma[i]) / 2));
    const out = { kind: lang === 'en' ? `Time-series forecast · ${col}` : `Zaman serisi tahmini · ${col}`, text: combined.map((v, i) => lang === 'en' ? `+${i + 1}: ${v.toFixed(2)} (trend ${trend[i].toFixed(2)} · moving avg ${ma[i].toFixed(2)})` : `+${i + 1}: ${v.toFixed(2)} (trend ${trend[i].toFixed(2)} · hareketli ort. ${ma[i].toFixed(2)})`).join('\n'), series, forecast: combined, feats: [col] };
    setExtra(out);
    addResult({ type: 'training', model: lang === 'en' ? 'Time series (trend + moving average)' : 'Zaman serisi (trend + hareketli ortalama)', prompt: `${fileName || (lang === 'en' ? 'data' : 'veri')} · ${lang === 'en' ? 'column:' : 'sütun:'} ${col} · 5 ${lang === 'en' ? 'steps' : 'adım'}`, content: out.text, fileName: fileName || (lang === 'en' ? 'data' : 'veri') });
  };

  return <><PageHeading eyebrow={lang === 'en' ? 'TRAINING & EXPERIMENTS' : "EĞİTİM VE DENEYLER"} title={lang === 'en' ? 'Training area' : "Eğitim alanı"} description={lang === 'en' ? 'Open a CSV in your browser, inspect stats and run experiments. Data never leaves the browser unless you choose the local engine.' : "CSV veri setini tarayıcında aç, istatistikleri gör ve basit bir kNN deneyi çalıştır. Veri tarayıcıdan çıkmaz."} action={<button className="button button-primary" onClick={() => onQuick('Eğitim')}><Plus size={16} /> {lang === 'en' ? 'Design a training' : 'Eğitim tasarla'}</button>} />
    <div className="training-layout"><section className="vision-input-panel"><div className="vision-panel-heading"><div><b>{lang === 'en' ? 'Dataset' : 'Veri seti'}</b><small>{lang === 'en' ? 'CSV import (max 5 MB / 5,000 rows)' : 'CSV içe aktarma (en fazla 5 MB / 5.000 satır)'}</small></div><span className="privacy-mini"><LockKeyhole size={12}/> {lang === 'en' ? 'Local' : 'Yerel'}</span></div>
      <label className="image-drop"><input type="file" accept=".csv,text/csv" onChange={chooseFile} /><span className="drop-content"><span className="drop-icon"><Database size={22}/></span><b>{fileName || (lang === 'en' ? 'Choose a CSV file' : 'CSV dosyası seç')}</b><small>{lang === 'en' ? '.csv with a header row' : 'Başlık satırı içeren .csv'}</small><span className="button button-secondary small-button"><FolderOpen size={14}/> {lang === 'en' ? 'Choose from computer' : 'Bilgisayardan seç'}</span></span></label>
      <button type="button" className="button button-secondary vision-submit" onClick={() => loadText(SAMPLE_CSV, 'ornek-sinav.csv')}><Sparkles size={15}/> {lang === 'en' ? 'Try the sample dataset (30 rows)' : 'Örnek veri setiyle dene (30 satır)'}</button>
      {data.length > 0 && <><div className="summary-list training-summary"><div><span>{lang === 'en' ? 'Rows' : 'Satır'}</span><b>{data.length}</b></div><div><span>{lang === 'en' ? 'Columns' : 'Sütun'}</span><b>{columns.length}</b></div><div><span>{lang === 'en' ? 'Numeric columns' : 'Sayısal sütun'}</span><b>{numericColumns.length}</b></div></div>
      <label className="vision-label" htmlFor="target-col">{lang === 'en' ? 'TARGET COLUMN (TO PREDICT)' : 'HEDEF SÜTUN (TAHMİN EDİLECEK)'}</label><select id="target-col" className="vision-model-select" value={target} onChange={(event) => { setTarget(event.target.value); setResult(null); }}>{columns.map((c) => <option key={c} value={c}>{c}</option>)}</select>
      {taskType && <div className="empty-hint"><BarChart3 size={16}/> {lang === 'en' ? 'Task type:' : 'Görev türü:'} <b>{taskType}</b> · {uniqueTargets.length} {lang === 'en' ? 'distinct target values' : 'farklı hedef değer'} · {lang === 'en' ? 'Features:' : 'Özellikler:'} {numericColumns.filter((c) => c !== target).join(', ') || (lang === 'en' ? 'none' : 'yok')}</div>}
      <label className="vision-label">{lang === 'en' ? 'RUN MODE' : 'ÇALIŞTIRMA MODU'}</label><div className="filter-tabs" role="group" aria-label={lang === 'en' ? 'Run mode' : 'Çalıştırma modu'}><button type="button" className={mode === 'engine' ? 'selected' : ''} onClick={() => setMode('engine')}>{lang === 'en' ? 'Local engine (MLP)' : 'Yerel motor (MLP)'}</button><button type="button" className={mode === 'browser' ? 'selected' : ''} onClick={() => setMode('browser')}>{lang === 'en' ? 'Browser (kNN)' : 'Tarayıcı (kNN)'}</button></div>
      <label className="vision-label">{lang === 'en' ? 'TEST RATIO' : 'TEST ORANI'}: %{Math.round(Number(testSize) * 100)}</label><input type="range" min="0.1" max="0.5" step="0.05" value={testSize} onChange={(e) => setTestSize(e.target.value)} aria-label={lang === 'en' ? 'Test ratio' : 'Test oranı'} className="split-range" />
      {mode === 'engine' && <div className="hyper-grid"><label><span>{lang === 'en' ? 'EPOCHS' : 'EPOCH'}</span><input type="number" min="1" max="300" value={epochs} onChange={(e) => setEpochs(e.target.value)} /></label><label><span>{lang === 'en' ? 'HIDDEN UNITS' : 'GİZLİ BİRİM'}</span><input type="number" min="1" max="64" value={hiddenUnits} onChange={(e) => setHiddenUnits(e.target.value)} /></label><label><span>{lang === 'en' ? 'LEARNING RATE' : 'ÖĞRENME ORANI'}</span><input type="number" min="0.001" max="1" step="0.01" value={learningRate} onChange={(e) => setLearningRate(e.target.value)} /></label></div>}
      <button type="button" className="button button-primary vision-submit" onClick={mode === 'engine' ? runEngineExperiment : runExperiment} disabled={running || !target}><Zap size={15}/>{running ? (lang === 'en' ? 'Experiment running…' : 'Deney çalışıyor…') : mode === 'engine' ? (lang === 'en' ? 'Train with the local engine' : 'Yerel motorda eğit') : (lang === 'en' ? 'Run the kNN experiment' : 'kNN deneyini çalıştır')}</button>
      {mode === 'engine' && running && trainProgress && <div className="train-progress" role="status"><div className="pull-bar"><i style={{ width: `${Math.round((trainProgress.epoch / trainProgress.epochs) * 100)}%` }} /></div><span>{lang === 'en' ? 'Epoch' : 'Epoch'} {trainProgress.epoch}/{trainProgress.epochs} · {lang === 'en' ? 'loss' : 'kayıp'} {trainProgress.loss}</span><button type="button" className="copy-button" onClick={cancelTraining}>{lang === 'en' ? 'Cancel training' : 'Eğitimi iptal et'}</button></div>}
      <div className="vision-local-note"><ShieldCheck size={14}/><span>{lang === 'en' ? 'The experiment runs entirely in the browser: 80/20 split, standardized features with k=5 kNN and baseline comparison. The result is saved to Outputs.' : 'Deney tamamen tarayıcıda çalışır: %80 eğitim / %20 test, standartlaştırılmış özelliklerle k=5 kNN ve baz model karşılaştırması. Sonuç Sonuçlar ekranına kaydedilir.'}</span></div></>}
      {error && <div className="chat-error"><CircleHelp size={15}/><span>{error}</span><button onClick={() => setError('')} aria-label={lang === 'en' ? 'Close warning' : 'Uyarıyı kapat'}><X size={14}/></button></div>}
    </section>
    <section className="vision-result-panel"><div className="vision-panel-heading"><div><b>{lang === 'en' ? 'Data preview and results' : 'Veri önizleme ve sonuç'}</b><small>{lang === 'en' ? 'Stats, first rows and metrics' : 'İstatistikler, ilk satırlar ve metrikler'}</small></div>{result && <span className="runtime-badge runtime-on"><i/>{lang === 'en' ? 'Done' : 'Tamamlandı'}</span>}</div>
      {!data.length ? <div className="vision-result-empty"><div className="empty-illustration"><BarChart3 size={24}/></div><h2>{lang === 'en' ? 'No data set yet' : 'Henüz veri seti yok'}</h2><p>{lang === 'en' ? 'Choose a CSV or try the sample dataset right away. Training progress and metrics will appear here.' : 'Bir CSV seç veya örnek veri setiyle hemen dene. Eğitim ilerlemesi ve metrikler burada görünecek.'}</p></div> : <>
      <div className="table-wrap"><table className="data-table"><thead><tr>{columns.map((c) => <th key={c}>{c}{c === target ? ' 🎯' : ''}</th>)}</tr></thead><tbody>{data.slice(0, 8).map((r, i) => <tr key={i}>{columns.map((c) => <td key={c}>{r[c]}</td>)}</tr>)}</tbody></table></div>
      <div className="col-stats">{columns.map((c) => { const s = columnStats(c); return <div key={c} className="col-stat"><b>{c}</b><small>{s.text} · {lang === 'en' ? 'missing' : 'eksik'} {s.missing}</small></div>; })}</div>
      {result && <div className="vision-answer training-result"><div className="answer-model"><span className="model-icon violet"><BarChart3 size={16}/></span><span><b>{result.taskType} · {result.modelName || 'kNN (k=5)'}</b><small>{result.fileName} · {lang === 'en' ? 'target:' : 'hedef:'} {result.target}</small></span><span className="answer-copy"><CopyButton text={`kNN: ${result.knn.primary} (${result.knn.detail}) | Baz: ${result.base.primary} (${result.base.detail})`} /></span></div><div className="metric-grid"><div><span>kNN</span><b>{result.knn.primary}</b><small>{result.knn.detail}</small></div><div><span>{lang === 'en' ? 'Baseline' : 'Baz model'}</span><b>{result.base.primary}</b><small>{result.base.detail}</small></div><div><span>{lang === 'en' ? 'Split' : 'Bölünme'}</span><b>{result.train} / {result.test}</b><small>{lang === 'en' ? 'train / test rows' : 'eğitim / test satırı'}</small></div></div>{result.lossHistory?.length > 1 && <div className="loss-chart"><span>{lang === 'en' ? 'TRAINING LOSS (EPOCH)' : 'EĞİTİM KAYBI (EPOCH)'}</span><svg viewBox="0 0 300 70" role="img" aria-label={lang === 'en' ? 'Training loss curve' : 'Eğitim kaybı eğrisi'} preserveAspectRatio="none"><polyline fill="none" stroke="#a995ff" strokeWidth="2" points={result.lossHistory.map((v, i) => `${(i / (result.lossHistory.length - 1)) * 300},${66 - ((v - Math.min(...result.lossHistory)) / ((Math.max(...result.lossHistory) - Math.min(...result.lossHistory)) || 1)) * 60}`).join(' ')} /></svg><small>{lang === 'en' ? 'First' : 'İlk'}: {result.lossHistory[0]} · {lang === 'en' ? 'Last' : 'Son'}: {result.lossHistory[result.lossHistory.length - 1]}</small></div>}{result.cv && <p className="result-note">{lang === 'en' ? 'Cross-validation' : 'Çapraz doğrulama'}: {result.cv.method} · {lang === 'en' ? 'average' : 'ortalama'} {result.cv.metric}: {result.cv.mean} · {lang === 'en' ? 'folds' : 'katlar'}: [{result.cv.folds.join(', ')}]</p>}{result.cv && <div className="importance-list"><span>{lang === 'en' ? 'CROSS-VALIDATION FOLDS' : 'ÇAPRAZ DOĞRULAMA KATLARI'} ({result.cv.metric})</span>{result.cv.folds.map((score, i) => <div key={i} className="importance-row"><b>{lang === 'en' ? 'Fold' : 'Kat'} {i + 1}</b><div className="pull-bar"><i style={{ width: `${Math.max(0, Math.min(100, score * 100))}%` }} /></div><small>{score}</small></div>)}</div>}{result.importance?.length > 0 && <div className="importance-list"><span>{lang === 'en' ? 'FEATURE IMPORTANCE (permutation)' : 'ÖZELLİK ÖNEMİ (permütasyon)'}</span>{result.importance.map((x) => <div key={x.feature} className="importance-row"><b>{x.feature}</b><div className="pull-bar"><i style={{ width: `${Math.min(100, Math.abs(x.importance) * 100)}%` }} /></div><small>{x.importance}</small></div>)}</div>}{result.predictions?.length > 0 && <button type="button" className="button button-secondary small-button" onClick={() => { const csv = (lang === 'en' ? 'actual,predicted' : 'gercek,tahmin') + '\n' + result.predictions.map((x) => `${x.actual},${x.predicted}`).join('\n'); const blob = new Blob([csv], { type: 'text/csv' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = lang === 'en' ? 'test-predictions.csv' : 'tahminler.csv'; a.click(); URL.revokeObjectURL(url); }}>{lang === 'en' ? 'Download test predictions (CSV)' : 'Test tahminlerini indir (CSV)'}</button>}{result.weights && <button type="button" className="button button-secondary small-button" onClick={() => { const blob = new Blob([JSON.stringify({ model: result.modelName, target: result.target, ...result.weights }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'derinlik-model.json'; a.click(); URL.revokeObjectURL(url); }}>{lang === 'en' ? 'Download model weights (JSON)' : 'Model ağırlıklarını indir (JSON)'}</button>}{result.confusion && <div className="confusion"><span>{lang === 'en' ? 'CONFUSION MATRIX (row: actual, column: predicted)' : 'KARMAŞIKLIK MATRİSİ (satır: gerçek, sütun: tahmin)'}</span><table className="data-table"><thead><tr><th></th>{result.confusion.labels.map((l) => <th key={l}>{l}</th>)}</tr></thead><tbody>{result.confusion.matrix.map((row, ri) => <tr key={ri}><th>{result.confusion.labels[ri]}</th>{row.map((v, ci) => <td key={ci} className={ri === ci ? 'diag' : ''}>{v}</td>)}</tr>)}</tbody></table></div>}<p className="result-note">{lang === 'en' ? 'The result was saved to Outputs. Local-engine mode runs pure-Python MLP training; browser mode is the fast kNN comparison.' : 'Sonuç Sonuçlar ekranına kaydedildi. Yerel motor modu, saf Python MLP eğitimi çalıştırır; tarayıcı modu hızlı kNN karşılaştırmasıdır.'}</p></div>}
      </>}
    </section></div>
    {data.length > 0 && <section className="analysis-panel"><div className="vision-panel-heading"><div><b>{lang === 'en' ? 'Additional learning tools' : 'Ek öğrenme araçları'}</b><small>{lang === 'en' ? 'Clustering · anomaly · time series (in the browser)' : 'Kümeleme · anomali · zaman serisi (tarayıcıda)'}</small></div></div><div className="suggest-grid"><label><span>{lang === 'en' ? 'CLUSTER COUNT (K)' : 'KÜME SAYISI (K)'}</span><input type="number" min="2" max="6" value={clusterK} onChange={(e) => setClusterK(e.target.value)} aria-label={lang === 'en' ? 'Cluster count' : 'Küme sayısı'} /></label><button type="button" className="button button-secondary" onClick={runClustering}>{lang === 'en' ? 'Run clustering (k-means)' : 'Kümelemeyi çalıştır (k-means)'}</button><button type="button" className="button button-secondary" onClick={runAnomaly}>{lang === 'en' ? 'Detect anomalies (z-score)' : 'Anomali tespit et (z-skoru)'}</button><button type="button" className="button button-secondary" onClick={runForecast}>{lang === 'en' ? 'Time-series forecast (5 steps)' : 'Zaman serisi tahmini (5 adım)'}</button></div><small className="result-note">{lang === 'en' ? 'Numeric columns are used; if a target is selected, anomaly/time-series work on it, otherwise on the first numeric column.' : 'Sayısal sütunlar kullanılır; hedef seçiliyse anomali/zaman serisi hedef sütunda, değilse ilk sayısal sütunda çalışır.'}</small>{extra && <div className="vision-answer analysis-result"><div className="answer-model"><span className="model-icon teal"><BarChart3 size={16}/></span><span><b>{extra.kind}</b><small>{lang === 'en' ? 'Saved to Outputs' : 'Sonuçlar’a kaydedildi'}</small></span><span className="answer-copy"><CopyButton text={extra.text} /></span></div><p>{extra.text}</p>{extra.forecast && <svg viewBox="0 0 300 70" className="forecast-chart" role="img" aria-label={lang === 'en' ? 'Time-series chart' : 'Zaman serisi grafiği'} preserveAspectRatio="none"><polyline fill="none" stroke="#77b5f3" strokeWidth="2" points={[...extra.series.slice(-20), ...extra.forecast].map((v, i, arr) => `${(i / (arr.length - 1)) * 300},${66 - ((v - Math.min(...arr)) / ((Math.max(...arr) - Math.min(...arr)) || 1)) * 60}`).join(' ')} /></svg>}</div>}</section>}
    <SavedModelsPanel weights={result?.weights} result={result} />
    <div className="info-strip"><div><Gauge size={17}/><span><b>{lang === 'en' ? 'Source awareness' : 'Kaynak farkındalığı'}</b><small>{lang === 'en' ? 'The experiment runs in the browser; large datasets (5,000+ rows) need the local engine.' : 'Deney tarayıcıda çalışır; büyük verilerde (5.000+ satır) yerel motor gerekir.'}</small></span></div><div><Clock3 size={17}/><span><b>{lang === 'en' ? 'Reproducible experiments' : 'Tekrarlanabilir deneyler'}</b><small>{lang === 'en' ? 'With the fixed seed (42) and the same split, results are reproducible; the experiment is saved to Outputs.' : 'Sabit tohum (42) ve aynı bölünme ile sonuçlar tekrar üretilebilir; deney Sonuçlar’a kaydedilir.'}</small></span></div></div>
  </>;
}
