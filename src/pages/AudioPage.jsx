import { useEffect, useRef, useState } from 'react';
import { AudioLines, CircleHelp, FileAudio, FolderOpen, LockKeyhole, Mic, ShieldCheck, Sparkles, Square, Volume2, X } from 'lucide-react';
import { CopyButton, PageHeading , EngineOfflineHint} from '../components/ui.jsx';
import { useLang } from '../i18n.js';
import { addResult } from '../lib/results.js';

const ACCEPTED = ['audio/wav', 'audio/x-wav', 'audio/mpeg', 'audio/mp3', 'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/x-m4a'];

export function AudioPage({ engine }) {
  const lang = useLang();
  const [file, setFile] = useState(null);
  const [audioData, setAudioData] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [language, setLanguage] = useState('tr');
  const [format, setFormat] = useState('txt');
  const [resultFormat, setResultFormat] = useState('txt');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [ttsText, setTtsText] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const speak = () => {
    if (!('speechSynthesis' in window)) { setError('Bu tarayıcı metin seslendirmeyi desteklemiyor.'); return; }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(ttsText.trim() || text);
    utter.lang = language === 'en' ? 'en-US' : 'tr-TR';
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };
  const stopSpeak = () => { window.speechSynthesis?.cancel(); setSpeaking(false); };
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const whisper = engine?.whisper;

  useEffect(() => () => { recorderRef.current?.stream?.getTracks().forEach((t) => t.stop()); }, []);

  const acceptBlob = (blob, name) => {
    setText(''); setError('');
    if (blob.size > 10 * 1024 * 1024) { setError('Ses boyutu 10 MB sınırını aşıyor.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      setFile({ name, size: blob.size, type: blob.type || 'audio/webm' });
      setAudioData(dataUrl.split(',')[1] ?? '');
      setAudioUrl(dataUrl);
    };
    reader.onerror = () => setError('Ses okunamadı.');
    reader.readAsDataURL(blob);
  };
  const chooseFile = (event) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    if (!ACCEPTED.includes(selected.type) && !/\.(wav|mp3|webm|ogg|m4a)$/i.test(selected.name)) { setError('WAV, MP3, WebM, OGG veya M4A ses dosyası seç.'); return; }
    acceptBlob(selected, selected.name);
  };

  const toggleRecord = async () => {
    if (recording) { recorderRef.current?.stop(); return; }
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        acceptBlob(new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' }), 'mikrofon-kaydi.webm');
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError('Mikrofon izni verilmedi veya bu tarayıcı kayıt desteklemiyor.');
    }
  };

  const run = async (event) => {
    event.preventDefault();
    setError(''); setText('');
    if (!audioData || !file) { setError('Önce bir ses dosyası seç veya mikrofonla kaydet.'); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/transcribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audio: audioData, mime_type: file.type, language: language || undefined, format }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Ses metne çevrilemedi.');
      setText(data.text || '(boş metin)'); setResultFormat(data.format || 'txt');
      addResult({ type: 'audio', prompt: file.name, content: data.text || '', model: data.model, fileName: file.name });
    } catch (err) { setError(err.message || 'Yerel motora ulaşılamadı.'); }
    finally { setBusy(false); }
  };

  return <><EngineOfflineHint engine={engine} /><PageHeading eyebrow={lang === 'en' ? 'LOCAL AUDIO' : "YEREL SES İŞLEME"} title={lang === 'en' ? 'Speech to text' : "Ses → Metin"} description={lang === 'en' ? 'Turn audio files or mic recordings into text with Whisper on your computer.' : "Ses dosyanı veya mikrofon kaydını, bilgisayarındaki Whisper ile metne çevir. Whisper kurulu değilse motor bunu açıkça bildirir."} action={<span className={`runtime-badge ${whisper?.available ? 'runtime-on' : ''}`}><i />{whisper ? (whisper.available ? `Whisper hazır (${whisper.model})` : 'Whisper kurulu değil') : 'Motor bekleniyor'}</span>} />
    <div className="vision-layout"><form className="vision-input-panel" onSubmit={run}><div className="vision-panel-heading"><div><b>{lang === 'en' ? 'Input' : 'Girdi'}</b><small>Ses dosyası veya mikrofon</small></div><span className="privacy-mini"><LockKeyhole size={12}/> Yerel</span></div>
      {!whisper?.available && <div className="vision-setup audio-setup"><b>{lang === 'en' ? 'Whisper does not appear to be installed on this computer.' : 'Whisper bu bilgisayarda kurulu görünmüyor.'}</b><span>Kurulumdan sonra motor otomatik tanır:</span><code>pip install openai-whisper</code><span className="registry-install"><CopyButton text="pip install openai-whisper" label="Komutu kopyala" /></span><small>Alternatif: <code>DERINLIK_WHISPER_CMD</code> ile mevcut bir whisper komutunu göster.</small></div>}
      <label className="image-drop audio-drop"><input type="file" accept="audio/*,.wav,.mp3,.webm,.ogg,.m4a" onChange={chooseFile} /><span className="drop-content"><span className="drop-icon"><FileAudio size={22}/></span><b>{file ? file.name : 'Ses dosyası seç'}</b><small>WAV · MP3 · WebM · OGG · M4A · en fazla 10 MB</small><span className="button button-secondary small-button"><FolderOpen size={14}/> {lang === 'en' ? 'Choose from computer' : 'Bilgisayardan seç'}</span></span></label>
      <button type="button" className={`button ${recording ? 'button-primary' : 'button-secondary'} vision-submit`} onClick={toggleRecord}>{recording ? <><Square size={14}/> {lang === 'en' ? 'Stop recording' : 'Kaydı durdur'}</> : <><Mic size={15}/> {lang === 'en' ? 'Record with microphone' : 'Mikrofonla kaydet'}</>}</button>
      {audioUrl && <audio controls src={audioUrl} className="audio-player" aria-label="Seçilen ses önizlemesi" />}
      <label className="vision-label" htmlFor="audio-format">ÇIKTI BİÇİMİ</label><select id="audio-format" className="vision-model-select" value={format} onChange={(e) => setFormat(e.target.value)}><option value="txt">Metin (.txt)</option><option value="srt">{lang === 'en' ? 'Subtitles (.srt)' : 'Altyazı (.srt)'}</option><option value="vtt">{lang === 'en' ? 'Subtitles (.vtt)' : 'Altyazı (.vtt)'}</option></select>
      <label className="vision-label" htmlFor="audio-lang">{lang === 'en' ? 'SPOKEN LANGUAGE' : 'KONUŞMA DİLİ'}</label><select id="audio-lang" className="vision-model-select" value={language} onChange={(e) => setLanguage(e.target.value)}><option value="tr">Türkçe</option><option value="en">İngilizce</option><option value="">Otomatik algıla</option></select>
      <button className="button button-primary vision-submit" disabled={busy || !file}><Sparkles size={15}/>{busy ? 'Metin çıkarılıyor…' : 'Metne çevir'}</button>
      <div className="vision-local-note"><ShieldCheck size={14}/><span>Ses, yerel motora Base64 ile gönderilir; motor sesi geçici klasörde işleyip siler, Git&apos;e veya sunucuya kaydetmez.</span></div>
      {error && <div className="chat-error"><CircleHelp size={15}/><span>{error}</span><button onClick={() => setError('')} aria-label="Uyarıyı kapat"><X size={14}/></button></div>}
      <div className="tts-box"><label className="vision-label" htmlFor="tts-text">METNİ SESLENDİR (TARAYICI)</label><textarea id="tts-text" className="vision-prompt" rows={3} value={ttsText} onChange={(e) => setTtsText(e.target.value)} placeholder="Seslendirilecek metni yaz; boş bırakırsan deşifre metni okunur." /><span className="button-row"><button type="button" className="button button-secondary" onClick={speak} disabled={!ttsText.trim() && !text}><Volume2 size={14}/> {lang === 'en' ? 'Transcribe' : 'Seslendir'}</button>{speaking && <button type="button" className="button button-secondary" onClick={stopSpeak}><Square size={13}/> {lang === 'en' ? 'Stop' : 'Durdur'}</button>}</span><small className="result-note">{lang === 'en' ? "Speech uses the browser built-in voices; no setup needed." : 'Seslendirme tarayıcının yerleşik sesleriyle yapılır; kuruluma gerek yoktur.'}</small></div>
    </form>
    <section className="vision-result-panel"><div className="vision-panel-heading"><div><b>Çıktı metni</b><small>Whisper sonucu</small></div>{text && <span className="runtime-badge runtime-on"><i/>Tamamlandı</span>}</div>
      {text ? <div className="vision-answer"><div className="answer-model"><span className="model-icon mint"><AudioLines size={16}/></span><span><b>{file?.name}</b><small>Yerel Whisper çıktısı · Sonuçlar&apos;a kaydedildi</small></span><span className="answer-copy"><CopyButton text={text} label="Metni kopyala" /><button type="button" className="copy-button" onClick={() => { const blob = new Blob([text], { type: 'text/plain' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `desifre.${resultFormat}`; a.click(); URL.revokeObjectURL(url); }}>.{resultFormat} indir</button></span></div><p>{text}</p></div>
      : <div className="vision-result-empty"><div className="empty-illustration"><AudioLines size={24}/></div><h2>Metin burada belirecek</h2><p>{whisper?.available ? 'Sesini seçip "Metne çevir"e bas.' : 'Önce Whisper kurulumunu tamamla; motor hazır olduğunda bu ekran çalışır. Sahte metin üretilmez.'}</p></div>}
      <div className="vision-safety"><ShieldCheck size={14}/><span>{lang === 'en' ? 'Output is a model estimate; double-check names and numbers.' : 'Çıktı model tahminidir; isim ve sayıları özellikle doğrula.'}</span></div>
    </section></div>
  </>;
}
