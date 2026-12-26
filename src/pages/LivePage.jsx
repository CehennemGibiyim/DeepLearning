import { useState, useEffect, useRef } from 'react';
import { CircleHelp, Monitor, Plus, ShieldCheck, Sparkles, Video } from 'lucide-react';
import { CopyButton, PageHeading , EngineOfflineHint} from '../components/ui.jsx';
import { useLang } from '../i18n.js';
import { addResult } from '../lib/results.js';

export function LivePage({ onToast, engine }) {
  const lang = useLang();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const sourceActive = cameraOn || Boolean(fileUrl);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [prompt, setPrompt] = useState(() => lang === 'en' ? 'What is in this frame? Explain the important details.' : 'Bu karede neler var? Önemli ayrıntıları açıkla.');
  const [captured, setCaptured] = useState('');
  const [answer, setAnswer] = useState('');
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [autoCapture, setAutoCapture] = useState(false);
  const busyRef = useRef(false);
  const [autoSeconds, setAutoSeconds] = useState(10);
  const visionModels = models.filter((model) => /vision|llava|qwen.*vl|gemma3|minicpm.?v|moondream/i.test(`${model.name} ${model.family ?? ''}`));

  useEffect(() => {
    fetch('/api/models').then((r) => r.json()).then((data) => {
      const all = data.models ?? [];
      setModels(all);
      const vm = all.filter((model) => /vision|llava|qwen.*vl|gemma3|minicpm.?v|moondream/i.test(`${model.name} ${model.family ?? ''}`));
      setSelectedModel((cur) => vm.some((m) => m.name === cur) ? cur : vm[0]?.name ?? '');
    }).catch(() => setModels([]));
    return () => { streamRef.current?.getTracks().forEach((track) => track.stop()); };
  }, []);

  useEffect(() => { if (cameraOn && videoRef.current && streamRef.current) videoRef.current.srcObject = streamRef.current; }, [cameraOn]);
  useEffect(() => {
    if (!autoCapture || !sourceActive) return undefined;
    const timer = window.setInterval(() => { if (!busy) captureAndAnalyze(); }, Math.max(5, Number(autoSeconds) || 10) * 1000);
    return () => window.clearInterval(timer);
    // captureAndAnalyze her render'da yeniden oluşur; zamanlayıcı bilinçli olarak temel durumlara bağlıdır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoCapture, sourceActive, autoSeconds, selectedModel, prompt]);

  const startCamera = async () => {
    setError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(lang === 'en' ? 'This browser does not support camera access.' : 'Bu tarayıcı kamera erişimini desteklemiyor.');
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (fileUrl) { URL.revokeObjectURL(fileUrl); setFileUrl(''); setFileName(''); }
      setCameraOn(true);
    } catch (err) {
      setError(err.name === 'NotAllowedError' ? (lang === 'en' ? 'Camera permission denied. Allow camera access from the camera icon in the browser address bar and try again.' : 'Kamera izni verilmedi. Tarayıcı adres çubuğundaki kamera simgesinden izin verip tekrar dene.') : (err.message || (lang === 'en' ? 'Could not start the camera.' : 'Kamera açılamadı.')));
    }
  };
  const chooseVideoFile = (event) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    if (!selected.type.startsWith('video/')) { setError(lang === 'en' ? 'Please choose a video file.' : 'Lütfen bir video dosyası seç.'); return; }
    stopCamera();
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFileUrl(URL.createObjectURL(selected));
    setFileName(selected.name);
    setCaptured(''); setAnswer(''); setError('');
  };
  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  };

  const captureAndAnalyze = async () => {
    if (busyRef.current) return;
    setError(''); setAnswer(''); setMeta(null);
    const video = videoRef.current;
    if (!sourceActive || !video?.videoWidth) { setError(lang === 'en' ? 'Start the camera or choose a video file first.' : 'Önce kamerayı başlat veya bir video dosyası seç.'); return; }
    if (!selectedModel) { setError(lang === 'en' ? 'No image model installed (e.g. ollama pull qwen2.5vl:3b).' : 'Kurulu bir görsel modeli bulunamadı (ör. ollama pull qwen2.5vl:3b).'); return; }
    if (!prompt.trim()) { setError(lang === 'en' ? 'Write a question about the frame.' : 'Kare hakkında bir soru yaz.'); return; }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCaptured(dataUrl);
    setBusy(true); busyRef.current = true;
    try {
      const response = await fetch('/api/vision', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: selectedModel, prompt: prompt.trim(), image: dataUrl.split(',')[1] ?? '', mime_type: 'image/jpeg' }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || (lang === 'en' ? 'Image analysis could not be completed.' : 'Görsel analizi tamamlanamadı.'));
      setAnswer(data.content);
      setMeta({ tokens: data.completion_tokens, durationNs: data.total_duration_ns });
      addResult({ type: 'vision', prompt: prompt.trim(), content: data.content, model: data.model, tokens: data.completion_tokens, durationNs: data.total_duration_ns, fileName: 'canli-kare.jpg' });
    } catch (err) { setError(err.message || (lang === 'en' ? 'The local image model did not respond.' : 'Yerel görsel model yanıt vermedi.')); }
    finally { setBusy(false); busyRef.current = false; }
  };

  return <><EngineOfflineHint engine={engine} /><PageHeading eyebrow={lang === 'en' ? 'LIVE MEDIA' : "CANLI MEDYA"} title={lang === 'en' ? 'Video and camera studio' : "Video ve kamera stüdyosu"} description={lang === 'en' ? 'Capture a frame and ask your local vision model. Frames are never written to disk.' : "Kamerandan tek kare yakala, yerel görsel modeline sor. Kareler diske yazılmaz; yalnızca analiz için yerel motora gönderilir."} action={<span className={`runtime-badge ${cameraOn ? 'runtime-on' : ''}`}><i />{cameraOn ? (lang === 'en' ? 'Camera on' : 'Kamera açık') : fileUrl ? (lang === 'en' ? `File: ${fileName}` : `Dosya: ${fileName}`) : (lang === 'en' ? 'Camera off' : 'Kamera kapalı')}</span>} />
    <div className="live-layout"><div className="video-preview"><div className="preview-top"><span><span className={`status-dot ${cameraOn ? 'online' : ''}`} /> {cameraOn ? (lang === 'en' ? 'LIVE' : 'CANLI') : (lang === 'en' ? 'PREVIEW' : 'ÖNİZLEME')}</span><span className="preview-actions"><label className="button button-secondary small-button file-label">{lang === 'en' ? 'Choose a video file' : 'Video dosyası seç'}<input type="file" accept="video/*" onChange={chooseVideoFile} hidden /></label>{cameraOn ? <button className="button button-secondary small-button" onClick={stopCamera}>{lang === 'en' ? 'Stop camera' : 'Kamerayı kapat'}</button> : <button className="button button-primary small-button" onClick={startCamera}><Video size={14}/> {lang === 'en' ? 'Start camera' : 'Kamerayı başlat'}</button>}</span></div>
      <div className="live-stage">{sourceActive ? <video ref={videoRef} src={fileUrl || undefined} autoPlay={!fileUrl} controls={Boolean(fileUrl)} playsInline muted={!fileUrl} className="live-video" aria-label={lang === 'en' ? 'Video preview' : 'Video önizlemesi'} /> : <div className="preview-center"><div className="video-placeholder-icon"><Video size={26} /></div><h3>{lang === 'en' ? 'Camera off' : 'Kamera kapalı'}</h3><p>{lang === 'en' ? 'The browser will ask for camera permission. Video is previewed only on this device.' : 'Başlattığında tarayıcı senden açık kamera izni ister. Görüntü yalnızca bu cihazda önizlenir.'}</p><button className="button button-secondary" onClick={startCamera}><Plus size={15} /> {lang === 'en' ? 'Start camera' : 'Kamerayı başlat'}</button></div>}</div>
      <div className="preview-bottom"><span><Monitor size={14} /> {captured ? (lang === 'en' ? 'Last frame captured · JPEG' : 'Son kare yakalandı · JPEG') : (lang === 'en' ? 'Output: camera frame' : 'Çıkış: kamera karesi')}</span>{captured && <img src={captured} alt={lang === 'en' ? 'Captured frame' : 'Yakalanan kare'} className="captured-thumb" />}</div></div>
      <div className="pipeline-panel"><div className="panel-title"><div><b>{lang === 'en' ? 'Live analysis' : 'Canlı analiz'}</b><small>{lang === 'en' ? 'Capture frame & ask' : 'Kare yakala ve modele sor'}</small></div><span className={`runtime-badge ${visionModels.length ? 'runtime-on' : ''}`}><i />{visionModels.length ? `${visionModels.length} ${lang === 'en' ? 'vision model' + (visionModels.length > 1 ? 's' : '') : 'görsel model'}` : (lang === 'en' ? 'No model' : 'Model yok')}</span></div>
        <label className="vision-label" htmlFor="live-prompt">{lang === 'en' ? 'QUESTION ABOUT THE FRAME' : 'KARE HAKKINDA SORU'}</label><textarea id="live-prompt" className="vision-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} maxLength={4000} />
        <label className="vision-label" htmlFor="live-model">{lang === 'en' ? 'LOCAL VISION MODEL' : 'YEREL GÖRSEL MODEL'}</label><select id="live-model" className="vision-model-select" value={selectedModel} onChange={(e) => setSelectedModel(e.target.value)} disabled={!visionModels.length}><option value="">{lang === 'en' ? 'Choose a vision model' : 'Görsel model seç'}</option>{visionModels.map((model) => <option key={model.name} value={model.name}>{model.name}</option>)}</select>
        {!visionModels.length && <div className="vision-setup live-setup"><b>{lang === 'en' ? 'No vision model installed in Ollama.' : "Ollama'da kurulu görsel modeli bulunamadı."}</b><code>ollama pull qwen2.5vl:3b</code><CopyButton text="ollama pull qwen2.5vl:3b" label={lang === 'en' ? 'Copy command' : 'Komutu kopyala'} /></div>}
        <button className="button button-primary vision-submit" onClick={captureAndAnalyze} disabled={busy || !sourceActive || !selectedModel}><Sparkles size={15}/>{busy ? (lang === 'en' ? 'Analyzing frame…' : 'Kare inceleniyor…') : (lang === 'en' ? 'Capture frame & analyze' : 'Kareyi yakala ve analiz et')}</button>
        <div className="auto-capture"><label><span>{lang === 'en' ? 'AUTO CAPTURE' : 'OTOMATİK YAKALAMA'}</span><select className="vision-model-select" value={autoSeconds} onChange={(e) => setAutoSeconds(e.target.value)} aria-label={lang === 'en' ? 'Auto capture interval' : 'Otomatik yakalama aralığı'}><option value="5">{lang === 'en' ? '5s' : '5 sn'}</option><option value="10">{lang === 'en' ? '10s' : '10 sn'}</option><option value="30">{lang === 'en' ? '30s' : '30 sn'}</option><option value="60">{lang === 'en' ? '60s' : '60 sn'}</option></select></label><button type="button" className={`button ${autoCapture ? 'button-primary' : 'button-secondary'} small-button`} aria-pressed={autoCapture} onClick={() => setAutoCapture(!autoCapture)} disabled={!sourceActive}>{autoCapture ? (lang === 'en' ? 'Auto capture on' : 'Otomatik yakalama açık') : (lang === 'en' ? 'Turn on auto capture' : 'Otomatik yakalamayı aç')}</button></div>
        {busy && <div className="vision-loading live-loading"><span className="loading-orb"><Sparkles size={17}/></span><b>{lang === 'en' ? 'Model is examining the frame…' : 'Model kareyi inceliyor…'}</b></div>}
        {answer && <div className="vision-answer live-answer"><div className="answer-model"><span className="model-icon violet"><Sparkles size={16}/></span><span><b>{selectedModel}</b><small>{lang === 'en' ? 'Live frame reply' : 'Canlı kare yanıtı'}{meta?.tokens ? ` · ${meta.tokens} token` : ''}{meta?.durationNs ? ` · ${(meta.durationNs / 1e9).toFixed(1)} ${lang === 'en' ? 's' : 'sn'}` : ''}</small></span><span className="answer-copy"><CopyButton text={answer} /></span></div><p>{answer}</p></div>}
        {error && <div className="chat-error"><CircleHelp size={15}/><span>{error}</span><button onClick={() => setError('')} aria-label={lang === 'en' ? 'Dismiss warning' : 'Uyarıyı kapat'}><X size={14}/></button></div>}
        <div className="privacy-callout"><ShieldCheck size={15}/><span>{lang === 'en' ? 'The camera opens only with your permission and closes when you leave the tab. Frames are never written to disk; results are saved to Outputs.' : 'Kamera yalnızca izninle açılır, sekmeden ayrıldığında kapatılır. Yakalanan kare diske yazılmaz; analiz sonucu Sonuçlar’a kaydedilir.'}</span></div>
      </div></div>
  </>;
}

function ScanIcon({ size = 16 }) { return <span className="scan-glyph" style={{ width: size, height: size }} />; }
