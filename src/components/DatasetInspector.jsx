import { useMemo, useState } from 'react';
import { AlertCircle, Check, Database, FileSpreadsheet, LockKeyhole, RotateCcw, Upload } from 'lucide-react';
import { MAX_CSV_BYTES, parseCsv } from '../utils/csv.js';

const separators = [
  { value: ',', label: 'Virgül (,)' },
  { value: ';', label: 'Noktalı virgül (;)' },
  { value: '\t', label: 'Sekme (tab)' },
];

export function DatasetInspector() {
  const [source, setSource] = useState(null);
  const [delimiter, setDelimiter] = useState(',');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const report = useMemo(() => {
    if (!source) return null;
    try {
      const parsed = parseCsv(source.text, delimiter);
      const width = parsed.headers.length;
      const invalid = parsed.rows.filter((row) => row.length !== width).length;
      const duplicateHeaders = parsed.headers.filter((name, index) => !name.trim() || parsed.headers.findIndex((item) => item.trim().toLowerCase() === name.trim().toLowerCase()) !== index);
      const missing = parsed.headers.map((header, index) => ({
        header: header.trim() || `Sütun ${index + 1}`,
        count: parsed.rows.filter((row) => !row[index]?.trim()).length,
      }));
      const seen = new Set();
      let duplicates = 0;
      parsed.rows.forEach((row) => {
        const key = JSON.stringify(row);
        if (seen.has(key)) duplicates += 1;
        else seen.add(key);
      });
      return { ...parsed, invalid, duplicateHeaders, missing, duplicates };
    } catch (issue) {
      return { error: issue.message };
    }
  }, [source, delimiter]);

  const chooseFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setSource(null);
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Yalnızca .csv dosyası kabul edilir.');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_CSV_BYTES) {
      setError('Dosya 10 MB sınırını aşıyor. Daha küçük bir CSV seç.');
      event.target.value = '';
      return;
    }
    setBusy(true);
    try {
      const text = await file.text();
      setSource({ name: file.name, size: file.size, text });
    } catch {
      setError('Dosya tarayıcıda okunamadı. UTF-8 kodlamalı CSV olarak tekrar dışa aktar.');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  };

  const clearFile = () => {
    setSource(null);
    setError('');
  };

  const formatBytes = (bytes) => bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;

  return <details className="dataset-inspector">
    <summary><span className="dataset-summary-icon"><Database size={17}/></span><span className="dataset-summary-copy"><b>CSV veri setini yerelde incele</b><small>Dosya yapısını ve eksik değerleri kontrol et · yükleme yok</small></span><span className="dataset-summary-action">İncelemeyi aç</span></summary>
    <div className="dataset-inspector-body">
      <div className="dataset-privacy"><LockKeyhole size={14}/><span>Yalnızca senin seçtiğin, en fazla 10 MB’lık CSV tarayıcı belleğinde okunur. Dosya sunucuya gönderilmez ve kaydedilmez. Bu araç sadece ön inceleme yapar; henüz model eğitmez.</span></div>
      <div className="dataset-controls"><label className="dataset-file-button"><Upload size={14}/>{busy ? 'Dosya okunuyor…' : source ? 'Başka CSV seç' : 'CSV dosyası seç'}<input type="file" accept=".csv,text/csv" onChange={chooseFile} disabled={busy}/></label><label className="dataset-delimiter"><span>AYRAÇ</span><select value={delimiter} onChange={(event) => setDelimiter(event.target.value)}>{separators.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>{source && <button className="dataset-clear" onClick={clearFile}><RotateCcw size={13}/> Bellekten kaldır</button>}</div>
      {error && <div className="dataset-error" role="alert"><AlertCircle size={15}/>{error}</div>}
      {report?.error && <div className="dataset-error" role="alert"><AlertCircle size={15}/>{report.error}</div>}
      {report && !report.error && <div className="dataset-report"><div className="dataset-file-meta"><FileSpreadsheet size={15}/><b>{source.name}</b><span>{formatBytes(source.size)}</span></div><div className="dataset-metrics"><div><b>{report.rows.length.toLocaleString('tr-TR')}</b><span>veri satırı</span></div><div><b>{report.headers.length}</b><span>sütun</span></div><div><b>{report.duplicates}</b><span>yinelenen satır</span></div><div><b>{report.blankRows}</b><span>boş satır</span></div></div>
        {(report.invalid || report.duplicateHeaders.length) ? <div className="dataset-warning"><AlertCircle size={14}/><span>{report.invalid ? `${report.invalid} satır başlık sütun sayısıyla eşleşmiyor. ` : ''}{report.duplicateHeaders.length ? 'Başlıklar boş veya yineleniyor; eğitim öncesi düzelt.' : ''}</span></div> : <div className="dataset-ok"><Check size={14}/><span>Satır yapısı başlıklarla uyumlu. Bu, verinin içerik/lisans uygunluğunu veya model kalitesini doğrulamaz.</span></div>}
        <div className="dataset-columns"><h4>Sütun ve boş değer özeti</h4><div>{report.missing.map((column, index) => <span key={`${column.header}-${index}`}><b>{column.header}</b><small>{column.count} eksik</small></span>)}</div></div>
        <details className="dataset-preview"><summary>İlk 5 satırı yerelde görüntüle</summary><div className="dataset-table-wrap"><table><thead><tr>{report.headers.map((header, index) => <th key={index}>{header || `Sütun ${index + 1}`}</th>)}</tr></thead><tbody>{report.rows.slice(0, 5).map((row, index) => <tr key={index}>{report.headers.map((_, cellIndex) => <td key={cellIndex}>{(row[cellIndex] ?? '').slice(0, 120) || <i>boş</i>}</td>)}</tr>)}</tbody></table></div><small>Önizleme bu tarayıcıda kalır. Hassas/kişisel bilgi içerebilecek verileri seçerken dikkat et.</small></details>
      </div>}
    </div>
  </details>;
}
