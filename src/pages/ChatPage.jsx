import { useState, useEffect, useRef } from 'react';
import { ArrowRight, ChevronDown, CircleHelp, FileText, LockKeyhole, MessageSquareText, Settings2, ShieldCheck, Sparkles, Square, Trash2, WandSparkles, X } from 'lucide-react';
import { CopyButton, MarkdownText, PageHeading } from '../components/ui.jsx';
import { addResult, privacyPrefs } from '../lib/results.js';

export function ChatPage({ engine }) {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(() => { try { return localStorage.getItem('derinlik-chat-model') || ''; } catch { return ''; } });
  const [messages, setMessages] = useState(() => { try { const raw = JSON.parse(localStorage.getItem('derinlik-chat-v1') || '[]'); return Array.isArray(raw) ? raw.filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content) : []; } catch { return []; } });
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [doc, setDoc] = useState(null);
  const abortControllerRef = useRef(null);

  const TEXT_TOOLS = [
    ['Özetle', 'Aşağıdaki metni kısa ve net özetle:\n\n'],
    ['İngilizceye çevir', 'Aşağıdaki metni İngilizceye çevir, yalnızca çeviriyi yaz:\n\n'],
    ['Duygu analizi', 'Aşağıdaki metnin duygu durumunu (pozitif/negatif/nötr), gerekçesini ve güvenini belirt:\n\n'],
    ['Anahtar bilgiler', 'Aşağıdaki metindeki anahtar bilgileri madde madde çıkar:\n\n'],
    ['Kodu açıkla', 'Aşağıdaki kodu satır satır, yeni başlayan birine anlatır gibi açıkla:\n\n'],
    ['Plan çıkar', 'Aşağıdaki konuyu adım adım uygulanabilir bir çalışma planına dönüştür:\n\n'],
  ];
  const applyTool = (prefix) => setDraft((d) => prefix + d);
  const loadDoc = (event) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    if (!/\.(txt|md)$/i.test(selected.name)) { setError('Belge olarak yalnızca .txt veya .md destekleniyor.'); return; }
    if (selected.size > 200 * 1024) { setError('Belge 200 KB sınırını aşıyor.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const chunks = String(reader.result ?? '').split(/\n\s*\n/).map((c) => c.trim()).filter((c) => c.length > 20).slice(0, 200);
      setDoc({ name: selected.name, chunks });
      setError('');
    };
    reader.onerror = () => setError('Belge okunamadı.');
    reader.readAsText(selected);
  };
  const docContext = (question) => {
    if (!doc?.chunks.length) return '';
    const words = [...new Set(question.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3))];
    const scored = doc.chunks.map((chunk) => ({ chunk, score: words.reduce((s, w) => s + (chunk.toLowerCase().includes(w) ? 1 : 0), 0) })).sort((a, b) => b.score - a.score).slice(0, 2).filter((x) => x.score > 0);
    const picked = (scored.length ? scored : doc.chunks.slice(0, 1).map((chunk) => ({ chunk }))).map((x) => x.chunk).join('\n---\n').slice(0, 3500);
    return `Aşağıdaki belge parçalarını kullanarak cevap ver; belgede yoksa bunu söyle.\nBELGE (${doc.name}):\n${picked}\n\nSoru: `;
  };

  useEffect(() => {
    let active = true;
    fetch('/api/models').then((response) => response.json()).then((data) => {
      if (!active) return;
      const installed = data.models ?? [];
      setModels(installed);
      setSelectedModel((current) => current && installed.some((model) => model.name === current) ? current : installed[0]?.name ?? '');
    }).catch(() => { if (active) setModels([]); });
    return () => { active = false; };
  }, []);

  useEffect(() => { try { if (privacyPrefs().saveChat) localStorage.setItem('derinlik-chat-v1', JSON.stringify(messages.filter((m) => m.content && !m.streaming).slice(-50))); } catch { /* depolama dolu/kapali olabilir */ } }, [messages]);
  useEffect(() => { try { if (selectedModel) localStorage.setItem('derinlik-chat-model', selectedModel); } catch { /* yoksay */ } }, [selectedModel]);

  const stop = () => { abortControllerRef.current?.abort(); };
  const newChat = () => { stop(); setMessages([]); setError(''); try { localStorage.removeItem('derinlik-chat-v1'); } catch { /* yoksay */ } };

  const regenerate = () => {
    if (busy) return;
    const lastUserIndex = [...messages].map((m, i) => (m.role === 'user' ? i : -1)).filter((i) => i >= 0).pop();
    if (lastUserIndex === undefined) return;
    const base = messages.slice(0, lastUserIndex + 1);
    setMessages(base);
    send(null, messages[lastUserIndex].content, base);
  };

  const send = async (event, overrideText, baseMessages) => {
    event?.preventDefault();
    const content = (overrideText ?? draft).trim();
    if (!content || busy) return;
    if (!selectedModel) {
      setError('Henüz yerel model yok. Ayarlardaki kurulum adımlarını takip edip modeli indirdikten sonra yeniden dene.');
      return;
    }
    const historySource = (baseMessages ?? messages).filter((m) => m.content);
    const history = (overrideText ? historySource.slice(0, -1) : historySource).map((m) => ({ role: m.role, content: m.content }));
    setError('');
    if (!overrideText) { setDraft(''); setMessages((items) => [...items, { role: 'user', content }, { role: 'assistant', content: '', model: selectedModel, streaming: true }]); } else { setMessages((items) => [...items, { role: 'assistant', content: '', model: selectedModel, streaming: true }]); }
    setBusy(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;
    let received = '';
    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: selectedModel, message: docContext(content) + content, history, options: { ...(systemPrompt.trim() ? { system: systemPrompt.trim() } : {}), temperature: Number(temperature) } }),
        signal: controller.signal,
      });
      if (!response.ok) {
        let message = 'Yerel model isteği tamamlanamadı.';
        try { const data = await response.json(); message = data.error || message; } catch { /* govde yok */ }
        throw new Error(message);
      }
      if (!response.body) throw new Error('Akış yanıtı alınamadı.');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const handleLine = (line) => {
        if (!line.trim()) return;
        let eventData;
        try { eventData = JSON.parse(line); } catch { return; }
        if (eventData.type === 'token') {
          received += eventData.content || '';
          setMessages((items) => items.map((m, i) => i === items.length - 1 ? { ...m, content: received } : m));
        } else if (eventData.type === 'done') {
          setMessages((items) => items.map((m, i) => i === items.length - 1 ? { ...m, streaming: false, model: eventData.model || m.model, tokens: eventData.completion_tokens, durationNs: eventData.total_duration_ns } : m));
          if (received.trim()) addResult({ type: 'chat', prompt: content, content: received, model: eventData.model || selectedModel, tokens: eventData.completion_tokens, durationNs: eventData.total_duration_ns });
        } else if (eventData.type === 'error') {
          throw new Error(eventData.error || 'Akış sırasında hata oluştu.');
        }
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        lines.forEach(handleLine);
      }
      if (buffer.trim()) handleLine(buffer);
      setMessages((items) => items.map((m, i) => i === items.length - 1 ? { ...m, streaming: false } : m));
    } catch (requestError) {
      const stopped = requestError.name === 'AbortError';
      setMessages((items) => {
        const last = items[items.length - 1];
        if (stopped && last?.role === 'assistant') return items.map((m, i) => i === items.length - 1 ? { ...m, streaming: false, stopped: true } : m);
        return last?.role === 'assistant' && !last.content ? items.slice(0, -1) : items;
      });
      if (!stopped) setError(requestError.message || 'Yerel motor yanıt vermedi.');
    } finally {
      abortControllerRef.current = null;
      setBusy(false);
    }
  };

  return <><PageHeading eyebrow="YEREL MODEL" title="Sohbet laboratuvarı" description="Ollama üzerinde bilgisayarına kurduğun modellerle doğrudan konuş. Yanıtlar akışlı gelir, konuşma geçmişi bu tarayıcıda saklanır." action={<span className={`runtime-badge ${models.length ? 'runtime-on' : ''}`}><i />{models.length ? `${models.length} model` : 'Model bekleniyor'}</span>} />
    <div className="chat-layout"><div className="chat-head"><div><span className="status-icon lavender"><MessageSquareText size={17}/></span><div><b>Yerel sohbet</b><small>{engine ? (engine.ollama?.available ? 'İstekler bu bilgisayardaki Ollama servisine gider.' : 'Yerel API açık; Ollama servisi henüz yanıt vermiyor.') : 'Yerel motor bağlantısı bekleniyor.'}</small></div></div><div className="chat-head-actions"><button type="button" className="button button-secondary small-button" onClick={newChat} disabled={!messages.length && !busy}><Trash2 size={13}/> Yeni sohbet</button><label className="chat-model-select"><span>MODEL</span><select value={selectedModel} onChange={(event) => setSelectedModel(event.target.value)} disabled={!models.length || busy}><option value="">Model seç</option>{models.map((model) => <option key={model.name} value={model.name}>{model.name}</option>)}</select><ChevronDown size={14}/></label></div></div>
      <div className="chat-messages">{messages.length === 0 ? <div className="chat-empty"><div className="empty-illustration"><MessageSquareText size={24}/></div><h2>Yerel modelinle konuş</h2><p>Mesajların bu uygulamadaki yerel motor üzerinden Ollama'ya iletilir. Konuşma bağlamı için önceki mesajlar da birlikte gönderilir.</p>{!models.length && <div className="chat-setup"><b>{engine?.ollama?.available ? 'Ollama çalışıyor ancak yüklü model bulunamadı.' : 'Ollama veya model henüz hazır değil.'}</b><span>Bilgisayarında Ollama kurduktan sonra terminalde çalıştır:</span><code>ollama pull qwen2.5:0.5b</code><small>Model indirildikten sonra bu ekranı yenile.</small></div>}<div className="prompt-suggestions">{['Kendini kısaca tanıt.', 'Derin öğrenme nedir?', 'Bir öğrenme planı öner.'].map((prompt) => <button key={prompt} onClick={() => setDraft(prompt)}>{prompt}<ArrowRight size={13}/></button>)}</div></div> : <div className="message-list" aria-live="polite">{messages.map((item, index) => <div className={`chat-message ${item.role}`} key={`${index}-${item.role}`}><span className="message-avatar">{item.role === 'user' ? 'K' : <Sparkles size={14}/>}</span><div className="message-body"><div className="message-label">{item.role === 'user' ? 'Sen' : item.model || selectedModel}{item.role === 'assistant' && item.content && <CopyButton text={item.content} />}{item.role === 'assistant' && item.content && index === messages.length - 1 && !busy && <button type="button" className="copy-button" onClick={regenerate}>Yeniden üret</button>}</div><div className="md-wrap"><MarkdownText text={item.content} />{item.streaming && !item.content ? <span className="thinking"><i/><i/><i/> Model yanıt hazırlıyor…</span> : null}{item.streaming && item.content ? <span className="stream-caret" aria-hidden="true">▍</span> : null}</div>{(item.tokens || item.durationNs || item.stopped) ? <small>{[item.tokens ? `${item.tokens} çıktı tokenı` : '', item.durationNs ? `${(item.durationNs / 1e9).toFixed(1)} sn` : '', item.stopped ? 'durduruldu' : ''].filter(Boolean).join(' · ')}</small> : null}</div></div>)}</div>}</div>
      <div className="chat-tools"><span className="chat-tools-label"><WandSparkles size={13}/> METİN ARAÇLARI</span>{TEXT_TOOLS.map(([label, prefix]) => <button type="button" key={label} onClick={() => applyTool(prefix)}>{label}</button>)}<label className="chat-doc-button"><FileText size={13}/> {doc ? `Belge: ${doc.name} (${doc.chunks.length} parça)` : 'Belge ekle (.txt/.md)'}<input type="file" accept=".txt,.md" onChange={loadDoc} hidden /></label>{doc && <button type="button" className="chat-doc-button" onClick={() => setDoc(null)}><X size={13}/> Belgeyi kaldır</button>}<button type="button" className="chat-doc-button" aria-expanded={showSettings} onClick={() => setShowSettings(!showSettings)}><Settings2 size={13}/> Model ayarları</button></div>
      {showSettings && <div className="chat-settings"><label><span>SİSTEM PROMPTU</span><input value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} maxLength={2000} placeholder="Örn. Kısa ve Türkçe cevap ver, madde madde yaz." /></label><label><span>YARATICILIK (TEMPERATURE): {temperature}</span><input type="range" min="0" max="2" step="0.1" value={temperature} onChange={(e) => setTemperature(e.target.value)} aria-label="Temperature" /></label></div>}
      <form className="chat-composer" onSubmit={send}><textarea aria-label="Mesajın" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form.requestSubmit(); } }} placeholder={models.length ? 'Mesajını yaz… (Enter ile gönder, Shift + Enter ile alt satır)' : 'Önce bir yerel model yükle…'} rows={2} maxLength={8000} /><div className="composer-footer"><span><LockKeyhole size={13}/> Yerel motor · geçmiş bu tarayıcıda saklanır</span>{busy ? <button type="button" className="button button-secondary" onClick={stop}><Square size={13}/> Durdur</button> : <button className="button button-primary" disabled={!draft.trim()}><span>Gönder</span><ArrowRight size={14}/></button>}</div></form>
      {error && <div className="chat-error"><CircleHelp size={15}/><span>{error}</span><button onClick={() => setError('')} aria-label="Uyarıyı kapat"><X size={14}/></button></div>}
      <div className="chat-disclaimer"><ShieldCheck size={14}/> Model yanıtları yerel modelin çıktısıdır; doğruluğunu kontrol et. Kullandığın modelin lisansını ayrıca incele.</div>
    </div>
  </>;
}
