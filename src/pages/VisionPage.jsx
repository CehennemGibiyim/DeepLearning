import { useState, useEffect } from 'react';
import { Activity, ArrowRight, CircleHelp, FileImage, FolderOpen, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import { CopyButton, PageHeading , EngineOfflineHint} from '../components/ui.jsx';
import { useLang } from '../i18n.js';
import { addResult } from '../lib/results.js';

export function VisionPage({ engine }) {
  const lang = useLang();
  const [installedModels, setInstalledModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [file, setFile] = useState(null);
  const [queue, setQueue] = useState([]);
  const [visionMode, setVisionMode] = useState('analyze');
  const [detections, setDetections] = useState([]);
  const [batchResults, setBatchResults] = useState([]);
  const [preview, setPreview] = useState('');
  const [imageData, setImageData] = useState('');
  const [prompt, setPrompt] = useState(() => {
    try {
      const ctx = JSON.parse(localStorage.getItem('derinlik-studio-context') || 'null');
      if (ctx?.content && Date.now() - ctx.at < 10 * 60 * 1000) { localStorage.removeItem('derinlik-studio-context'); return lang === 'en' ? `Previous step output: ${ctx.content.slice(0, 300)}\n\nExplain how it relates to this image: ` : `Önceki adım çıktısı: ${ctx.content.slice(0, 300)}\n\nBu görselle ilişkisini açıkla: `; }
    } catch { /* yoksay */ }
    return lang === 'en' ? 'What is in this image? Explain the important details.' : 'Bu görüntüde neler var? Önemli ayrıntıları açıkla.';
  });
  const [answer, setAnswer] = useState('');
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);

  const refreshModels = async () => {
    setLoadingModels(true);
    try {
      const response = await fetch('/api/models');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || (lang === 'en' ? 'Could not fetch the model list.' : 'Model listesi alınamadı.'));
      const allModels = data.models ?? [];
      setInstalledModels(allModels);
      const visionModels = allModels.filter((model) => /vision|llava|qwen.*vl|gemma3|minicpm.?v|moondream/i.test(`${model.name} ${model.family ?? ''}`));
      setSelectedModel((current) => visionModels.some((model) => model.name === current) ? current : visionModels[0]?.name ?? '');
    } catch (requestError) {
      setError(requestError.message || (lang === 'en' ? 'Could not reach the local model list.' : 'Yerel model listesine ulaşılamadı.'));
    } finally {
      setLoadingModels(false);
    }
  };

  useEffect(() => { refreshModels(); }, []);

  const handleFile = (selected) => {
    if (!selected) return;
    setAnswer(''); setMeta(null); setError(''); setDetections([]);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setFile(null); setPreview(''); setImageData('');
      setError(lang === 'en' ? 'Choose a JPEG, PNG or WebP image.' : 'JPEG, PNG veya WebP türünde bir görsel seç.');
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setFile(null); setPreview(''); setImageData('');
      setError(lang === 'en' ? 'Image is over the 10 MB limit.' : 'Görsel boyutu 10 MB sınırını aşıyor.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      setFile(selected);
      setPreview(dataUrl);
      setImageData(dataUrl.split(',')[1] ?? '');
    };
    reader.onerror = () => setError(lang === 'en' ? 'Could not read the image. Try another file.' : 'Görsel okunamadı. Başka bir dosya dene.');
    reader.readAsDataURL(selected);
  };

  const chooseFile = (event) => { handleFile(event.target.files?.[0]); event.target.value = ''; };
  const onDrop = (event) => { event.preventDefault(); setDragging(false); handleFile(event.dataTransfer.files?.[0]); };
  const onPaste = (event) => {
    const item = [...(event.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
    if (item) { event.preventDefault(); handleFile(item.getAsFile()); }
  };

  const analyze = async (event) => {
    event.preventDefault();
    setError(''); setAnswer(''); setMeta(null);
    if (!imageData || !file) { setError(lang === 'en' ? 'Choose the image you want to analyze first.' : 'Önce analiz etmek istediğin görseli seç.'); return; }
    if (!selectedModel) { setError(lang === 'en' ? 'No image model found. Run the install command and refresh the list.' : 'Kurulu bir görsel modeli bulunamadı. Kurulum komutunu çalıştırıp listeyi yenile.'); return; }
    if (!prompt.trim()) { setError(lang === 'en' ? 'Write a question about the image.' : 'Görsel hakkında bir soru yaz.'); return; }
    const effectivePrompt = visionMode === 'detect'
      ? (lang === 'en' ? 'Detect objects in this image. Respond ONLY in this JSON format: [{"label":"object name","confidence":0.0-1.0,"x":0-100,"y":0-100,"w":0-100,"h":0-100}] — x,y is the top-left corner, w,h is width/height (percent). Do not write other text.' : 'Görseldeki nesneleri tespit et. YALNIZCA şu JSON biçiminde yanıt ver: [{"label":"nesne adı","confidence":0.0-1.0 arası sayı,"x":0-100,"y":0-100,"w":0-100,"h":0-100}] — x,y sol üst köşe, w,h genişlik/yükseklik (yüzde). Başka metin yazma.')
      : visionMode === 'classify'
        ? (lang === 'en' ? 'Classify this image. Respond ONLY in this JSON format: [{"label":"class name","confidence":0.0-1.0}] — the 5 most likely classes, no other text.' : 'Bu görseli sınıflandır. YALNIZCA şu JSON biçiminde yanıt ver: [{"label":"sınıf adı","confidence":0.0-1.0 arası sayı}] — en olası 5 sınıf, başka metin yazma.')
        : prompt.trim();
    setBusy(true);
    try {
      const response = await fetch('/api/vision/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: selectedModel, prompt: effectivePrompt, image: imageData, mime_type: file.type }),
      });
      if (!response.ok) { let msg = lang === 'en' ? 'Image analysis could not be completed.' : 'Görsel analizi tamamlanamadı.'; try { msg = (await response.json()).error || msg; } catch { /* yoksay */ } throw new Error(msg); }
      if (!response.body) throw new Error(lang === 'en' ? 'Could not receive the stream response.' : 'Akış yanıtı alınamadı.');
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = ''; let streamed = ''; let data = { content: '' };
      const handleLine = (line) => { if (!line.trim()) return; let ev; try { ev = JSON.parse(line); } catch { return; } if (ev.type === 'token') { streamed += ev.content || ''; setAnswer(streamed); } else if (ev.type === 'done') { data = { ...ev, content: streamed }; } else if (ev.type === 'error') { throw new Error(ev.error || (lang === 'en' ? 'Stream error' : 'Akış hatası')); } };
      for (;;) { const { done, value } = await reader.read(); if (done) break; buffer += decoder.decode(value, { stream: true }); const lines = buffer.split('\n'); buffer = lines.pop() ?? ''; lines.forEach(handleLine); }
      if (buffer.trim()) handleLine(buffer);
      data = { ...data, content: streamed };
      setAnswer(data.content); setMeta({ model: data.model, tokens: data.completion_tokens, promptTokens: data.prompt_tokens, durationNs: data.total_duration_ns });
      if (visionMode !== 'analyze') {
        try {
          const jsonText = data.content.match(/\[[\s\S]*\]/)?.[0] ?? '[]';
          const parsed = JSON.parse(jsonText).filter((d) => d && typeof d.label === 'string').slice(0, 20);
          setDetections(parsed);
        } catch { setDetections([]); }
      } else setDetections([]);
      addResult({ type: 'vision', prompt: prompt.trim(), content: data.content, model: data.model, tokens: data.completion_tokens, durationNs: data.total_duration_ns, fileName: file.name });
    } catch (requestError) {
      setError(requestError.message || (lang === 'en' ? 'The local image model did not respond.' : 'Yerel görsel model yanıt vermedi.'));
    } finally {
      setBusy(false);
    }
  };

  const visionModels = installedModels.filter((model) => /vision|llava|qwen.*vl|gemma3|minicpm.?v|moondream/i.test(`${model.name} ${model.family ?? ''}`));
  return <><EngineOfflineHint engine={engine} /><PageHeading eyebrow={lang === 'en' ? 'LOCAL IMAGE PROCESSING' : "YEREL GÖRÜNTÜ İŞLEME"} title={lang === 'en' ? 'Image analysis' : "Görüntü analizi"} description={lang === 'en' ? 'Pick an image and ask your local multimodal model. Files are not uploaded to the internet.' : "Bir görsel seç, yerel çok modlu modeline soru sor. Dosya internete yüklenmez."} action={<span className={`runtime-badge ${visionModels.length ? 'runtime-on' : ''}`}><i />{visionModels.length ? `${visionModels.length} ${lang === 'en' ? 'vision model' + (visionModels.length > 1 ? 's' : '') : 'görsel model'}` : (lang === 'en' ? 'Waiting for a vision model' : 'Görsel model bekleniyor')}</span>} />
    <div className="vision-layout" onPaste={onPaste}><form className="vision-input-panel" onSubmit={analyze}><div className="vision-panel-heading"><div><b>{lang === 'en' ? 'Input' : 'Girdi'}</b><small>{lang === 'en' ? 'Image and prompt' : 'Görsel ve talimat'}</small></div><span className="privacy-mini"><LockKeyhole size={12}/> {lang === 'en' ? 'Local' : 'Yerel'}</span></div>
      <label className={`image-drop ${preview ? 'has-image' : ''} ${dragging ? 'dragging' : ''}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseFile} />
        {preview ? <><img src={preview} alt={lang === 'en' ? 'Image selected for analysis' : 'Analiz için seçilen görsel'}/>{detections.filter((d) => visionMode === 'detect' && [d.x,d.y,d.w,d.h].every((v) => typeof v === 'number')).map((d, i) => <span key={i} className="detect-box" style={{ left: `${d.x}%`, top: `${d.y}%`, width: `${d.w}%`, height: `${d.h}%` }}><em>{d.label}{typeof d.confidence === 'number' ? ` %${Math.round(d.confidence * 100)}` : ''}</em></span>)}<span className="image-overlay"><FileImage size={14}/> {lang === 'en' ? 'Change image' : 'Görseli değiştir'}</span></> : <span className="drop-content"><span className="drop-icon"><FileImage size={22}/></span><b>{dragging ? (lang === 'en' ? 'Drop the image here' : 'Görseli buraya bırak') : (lang === 'en' ? 'Choose, drag-drop, or paste an image (Ctrl+V)' : 'Görsel seç, sürükle-bırak veya yapıştır (Ctrl+V)')}</b><small>{lang === 'en' ? 'JPEG · PNG · WebP · max 10 MB' : 'JPEG · PNG · WebP · en fazla 10 MB'}</small><span className="button button-secondary small-button"><FolderOpen size={14}/> {lang === 'en' ? 'Choose from computer' : 'Bilgisayardan seç'}</span></span>}
      </label>
      <div className="batch-box"><label className="vision-label">{lang === 'en' ? 'BATCH ANALYSIS (MULTIPLE IMAGES)' : 'TOPLU ANALİZ (BİRDEN ÇOK GÖRSEL)'}</label><label className="button button-secondary small-button file-label">{lang === 'en' ? 'Choose images' : 'Görselleri seç'}<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { setQueue([...(e.target.files ?? [])].slice(0, 8)); e.target.value = ''; }} /></label>{queue.length > 0 && <span className="result-note">{queue.length} {lang === 'en' ? 'image' + (queue.length > 1 ? 's' : '') + ' in queue' : 'görsel kuyrukta'}</span>}<button type="button" className="button button-secondary small-button" disabled={busy || !queue.length || !selectedModel} onClick={async () => { setBusy(true); setBatchResults([]); for (const qf of queue) { const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result ?? '')); r.onerror = rej; r.readAsDataURL(qf); }); try { const response = await fetch('/api/vision', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: selectedModel, prompt: prompt.trim(), image: dataUrl.split(',')[1] ?? '', mime_type: qf.type }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || (lang === 'en' ? 'Analysis failed' : 'Analiz başarısız')); const entry = { name: qf.name, content: data.content }; setBatchResults((items) => [...items, entry]); addResult({ type: 'vision', prompt: prompt.trim(), content: data.content, model: data.model, fileName: qf.name }); } catch (err) { setBatchResults((items) => [...items, { name: qf.name, content: `${lang === 'en' ? 'Error' : 'Hata'}: ${err.message}` }]); } } setBusy(false); }}>{lang === 'en' ? 'Analyze queue' : 'Kuyruğu analiz et'}</button>{batchResults.length > 0 && <div className="batch-results">{batchResults.map((r) => <div key={r.name} className="batch-item"><b>{r.name}</b><p>{r.content}</p></div>)}</div>}</div>
      {file && <div className="selected-file"><FileImage size={14}/><span>{file.name}</span><small>{(file.size / (1024 * 1024)).toFixed(2)} MB</small></div>}
      <label className="vision-label">{lang === 'en' ? 'ANALYSIS MODE' : 'ANALİZ MODU'}</label><div className="filter-tabs" role="group" aria-label={lang === 'en' ? 'Analysis mode' : 'Analiz modu'}>{[['analyze', lang === 'en' ? 'Free analysis' : 'Serbest analiz'],['detect', lang === 'en' ? 'Object detection' : 'Nesne tespiti'],['classify', lang === 'en' ? 'Classification' : 'Sınıflandırma']].map(([id,label]) => <button type="button" key={id} className={visionMode === id ? 'selected' : ''} onClick={() => { setVisionMode(id); setDetections([]); }}>{label}</button>)}</div>
      <label className="vision-label" htmlFor="vision-prompt">{lang === 'en' ? 'WHAT DO YOU WANT TO LEARN?' : 'NE ÖĞRENMEK İSTİYORSUN?'}</label><textarea id="vision-prompt" className="vision-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={4} maxLength={4000} placeholder={lang === 'en' ? 'e.g. Count the objects in the image and describe their colors.' : 'Örneğin: Görseldeki nesneleri say ve renklerini belirt.'} /><div className="prompt-chips" role="group" aria-label={lang === 'en' ? 'Suggested questions' : 'Hazır sorular'}>{(lang === 'en' ? ['What is in this image? Explain the important details.', 'Count the objects in the image and describe their colors.', 'Transcribe the text in the image exactly.', 'Describe this image briefly and clearly for accessibility.', 'Is there an issue or anomaly worth noting in the image?'] : ['Bu görüntüde neler var? Önemli ayrıntıları açıkla.', 'Görseldeki nesneleri say ve renklerini belirt.', 'Görseldeki yazıları aynen aktar.', 'Bu görseli erişilebilirlik için kısa ve net betimle.', 'Görselde dikkat çeken bir sorun veya anormallik var mı?']).map((sample) => <button type="button" key={sample} className={prompt === sample ? 'selected' : ''} onClick={() => setPrompt(sample)}>{sample}</button>)}</div>
      <div className="vision-model-row"><label htmlFor="vision-model">{lang === 'en' ? 'LOCAL MODEL' : 'YEREL MODEL'}</label><button type="button" className="refresh-models" onClick={refreshModels} disabled={loadingModels}><Activity size={13}/>{loadingModels ? (lang === 'en' ? 'Refreshing' : 'Yenileniyor') : (lang === 'en' ? 'Refresh' : 'Yenile')}</button></div>
      <select id="vision-model" className="vision-model-select" value={selectedModel} onChange={(event) => setSelectedModel(event.target.value)} disabled={!visionModels.length}><option value="">{lang === 'en' ? 'Choose a vision model' : 'Görsel model seç'}</option>{visionModels.map((model) => <option key={model.name} value={model.name}>{model.name}{model.parameter_size ? ` · ${model.parameter_size}` : ''}</option>)}</select>
      <button className="button button-primary vision-submit" disabled={busy || !file || !selectedModel}><Sparkles size={15}/>{busy ? (lang === 'en' ? 'Analyzing image…' : 'Görsel inceleniyor…') : (lang === 'en' ? 'Start local analysis' : 'Yerel analiz başlat')}<ArrowRight size={14}/></button>
      <div className="vision-local-note"><ShieldCheck size={14}/><span>{lang === 'en' ? 'The image is sent from browser memory to the local API. It is never stored on a server or GitHub.' : "Görsel, tarayıcı belleğinden yerel API’ye gönderilir. Sunucuya veya GitHub’a kaydedilmez."}</span></div>
    </form>
    <section className="vision-result-panel"><div className="vision-panel-heading"><div><b>{lang === 'en' ? 'Result' : 'Analiz sonucu'}</b><small>{lang === 'en' ? 'Model reply and status' : 'Model yanıtı ve işlem durumu'}</small></div>{answer && <span className="runtime-badge runtime-on"><i/>{lang === 'en' ? 'Completed' : 'Tamamlandı'}</span>}</div>
      {answer ? <div className="vision-answer"><div className="answer-model"><span className="model-icon violet"><Sparkles size={16}/></span><span><b>{selectedModel}</b><small>{lang === 'en' ? 'Local model reply' : 'Yerel model yanıtı'}</small></span><span className="answer-copy"><CopyButton text={answer} label={lang === 'en' ? 'Copy answer' : 'Yanıtı kopyala'} /></span></div><p>{answer}</p>{detections.length > 0 && <div className="detect-list">{detections.map((d, i) => <span key={i} className="detect-chip">{d.label}{typeof d.confidence === 'number' ? ` · %${Math.round(d.confidence * 100)}` : ''}</span>)}</div>}{meta && <div className="vision-meta">{[meta.tokens ? `${meta.tokens} ${lang === 'en' ? 'output tokens' : 'çıktı tokenı'}` : '', meta.promptTokens ? `${meta.promptTokens} ${lang === 'en' ? 'input tokens' : 'girdi tokenı'}` : '', meta.durationNs ? `${(meta.durationNs / 1e9).toFixed(1)} ${lang === 'en' ? 's' : 'sn'}` : '', file ? `${file.name} · ${(file.size / (1024 * 1024)).toFixed(2)} MB` : ''].filter(Boolean).join(' · ')}</div>}</div> : <div className="vision-result-empty"><div className="empty-illustration"><FileImage size={24}/></div><h2>{lang === 'en' ? 'Result appears here' : 'Analiz sonucu burada'}</h2><p>{lang === 'en' ? 'Pick an image and ask a question. The result appears here when the local vision model runs.' : 'Görseli seçip bir soru yaz. Sonuç, yerel görsel modeli çalıştırıldığında burada görünecek.'}</p>{!visionModels.length && <div className="vision-setup"><b>{lang === 'en' ? 'No vision model installed in Ollama.' : "Ollama'da kurulu görsel modeli bulunamadı."}</b><span>{lang === 'en' ? 'Run this command in the terminal while Ollama is running:' : 'Ollama çalışırken terminalde şu komutu çalıştır:'}</span><code>ollama pull qwen2.5vl:3b</code><small>{lang === 'en' ? 'After the download completes, ' : 'İndirme tamamlanınca '}<button type="button" onClick={refreshModels}>{lang === 'en' ? 'refresh the model list' : 'model listesini yenile'}</button>.</small></div>}</div>}
      {busy && <div className="vision-loading"><span className="loading-orb"><Sparkles size={17}/></span><b>{lang === 'en' ? 'Model is examining the image…' : 'Model görseli inceliyor…'}</b><small>{lang === 'en' ? 'The first run may take a while depending on model size and hardware.' : 'İlk çalıştırma model boyutuna ve donanıma göre zaman alabilir.'}</small></div>}
      {error && <div className="chat-error"><CircleHelp size={15}/><span>{error}</span><button onClick={() => setError('')} aria-label={lang === 'en' ? 'Dismiss warning' : 'Uyarıyı kapat'}><X size={14}/></button></div>}
      <div className="vision-safety"><ShieldCheck size={14}/><span>{lang === 'en' ? 'Results are model estimates. Verify the output before critical decisions.' : 'Sonuçlar model tahminidir. Kritik kararlar için çıktıyı ayrıca doğrula.'}</span></div>
    </section></div>
  </>;
}
