import { useState, useEffect, useRef } from 'react';
import { ArrowRight, ChevronDown, CircleHelp, FileText, LockKeyhole, MessageSquareText, Settings2, ShieldCheck, Sparkles, Square, Trash2, WandSparkles, X } from 'lucide-react';
import { CopyButton, MarkdownText, PageHeading , EngineOfflineHint} from '../components/ui.jsx';
import { useLang } from '../i18n.js';
import { addResult, privacyPrefs } from '../lib/results.js';

const SESSIONS_KEY = 'derinlik-chat-sessions-v1';
function loadSessions() {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSIONS_KEY) || '[]');
    if (Array.isArray(raw) && raw.length) return raw;
  } catch { /* yoksay */ }
  try {
    const legacy = JSON.parse(localStorage.getItem('derinlik-chat-v1') || '[]');
    if (Array.isArray(legacy) && legacy.length) return [{ id: 'oturum-1', title: 'Önceki sohbet', messages: legacy, updatedAt: new Date().toISOString() }];
  } catch { /* yoksay */ }
  return [{ id: 'oturum-1', title: 'Yeni sohbet', messages: [], updatedAt: new Date().toISOString() }];
}
function sessionTitle(messages) {
  const first = messages.find((m) => m.role === 'user')?.content ?? 'Yeni sohbet';
  return first.length > 34 ? `${first.slice(0, 34)}…` : first;
}

export function ChatPage({ engine }) {
  const lang = useLang();
  const [sessions, setSessions] = useState(loadSessions);
  const [activeId, setActiveId] = useState(() => { try { return localStorage.getItem('derinlik-chat-active') || ''; } catch { return ''; } });
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(() => { try { return localStorage.getItem('derinlik-chat-model') || ''; } catch { return ''; } });
  const [messages, setMessages] = useState(() => {
    const list = loadSessions();
    const active = list.find((s) => s.id === (() => { try { return localStorage.getItem('derinlik-chat-active') || ''; } catch { return ''; } })()) ?? list[0];
    return (active?.messages ?? []).filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content);
  });
  const [draft, setDraft] = useState(() => {
    try {
      const ctx = JSON.parse(localStorage.getItem('derinlik-studio-context') || 'null');
      if (ctx?.content && Date.now() - ctx.at < 10 * 60 * 1000) { localStorage.removeItem('derinlik-studio-context'); return `Önceki adımın çıktısı:\n${ctx.content}\n\nBuna göre devam et: `; }
    } catch { /* yoksay */ }
    return '';
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [doc, setDoc] = useState(null);
  const [compareModel, setCompareModel] = useState('');
  const [compareOn, setCompareOn] = useState(false);
  const [compareResults, setCompareResults] = useState([]);
  const [customTools, setCustomTools] = useState(() => { try { return JSON.parse(localStorage.getItem('derinlik-custom-tools') || '[]'); } catch { return []; } });
  const [newTool, setNewTool] = useState({ name: '', prefix: '' });
  const SLASH = { '/özet': 'Aşağıdaki metni kısa ve net özetle:\n\n', '/çevir': 'Aşağıdaki metni İngilizceye çevir, yalnızca çeviriyi yaz:\n\n', '/duygu': 'Aşağıdaki metnin duygu durumunu, gerekçesini ve güvenini belirt:\n\n', '/kod': 'Aşağıdaki kodu yeni başlayan birine anlatır gibi açıkla:\n\n', '/plan': 'Aşağıdaki konuyu adım adım uygulanabilir bir plana dönüştür:\n\n' };
  const saveCustomTool = () => {
    if (!newTool.name.trim() || !newTool.prefix.trim()) return;
    const next = [...customTools, { name: newTool.name.trim(), prefix: newTool.prefix }].slice(0, 12);
    setCustomTools(next);
    try { localStorage.setItem('derinlik-custom-tools', JSON.stringify(next)); } catch { /* yoksay */ }
    setNewTool({ name: '', prefix: '' });
  };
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

  useEffect(() => {
    const clean = messages.filter((m) => m.content && !m.streaming).slice(-100);
    setSessions((list) => {
      const id = activeId || list[0]?.id || 'oturum-1';
      const next = list.some((s) => s.id === id) ? list.map((s) => s.id === id ? { ...s, title: sessionTitle(clean), messages: clean, updatedAt: new Date().toISOString() } : s) : [{ id, title: sessionTitle(clean), messages: clean, updatedAt: new Date().toISOString() }, ...list];
      try {
        if (privacyPrefs().saveChat) { localStorage.setItem(SESSIONS_KEY, JSON.stringify(next.slice(0, 20))); localStorage.setItem('derinlik-chat-v1', JSON.stringify(clean)); }
      } catch { /* yoksay */ }
      return next;
    });
  }, [messages, activeId]);
  useEffect(() => { try { if (selectedModel) localStorage.setItem('derinlik-chat-model', selectedModel); } catch { /* yoksay */ } }, [selectedModel]);

  const stop = () => { abortControllerRef.current?.abort(); };
  const newChat = () => {
    stop();
    const id = `oturum-${Date.now()}`;
    setSessions((list) => [{ id, title: 'Yeni sohbet', messages: [], updatedAt: new Date().toISOString() }, ...list].slice(0, 20));
    setActiveId(id);
    try { localStorage.setItem('derinlik-chat-active', id); } catch { /* yoksay */ }
    setMessages([]); setError('');
  };
  const switchSession = (id) => {
    stop();
    const target = sessions.find((s) => s.id === id);
    setActiveId(id);
    try { localStorage.setItem('derinlik-chat-active', id); } catch { /* yoksay */ }
    setMessages(target?.messages ?? []);
    setError('');
  };
  const deleteSession = () => {
    if (!activeId && !sessions.length) return;
    const id = activeId || sessions[0]?.id;
    const next = sessions.filter((s) => s.id !== id);
    setSessions(next.length ? next : [{ id: `oturum-${Date.now()}`, title: 'Yeni sohbet', messages: [], updatedAt: new Date().toISOString() }]);
    const fallback = next[0];
    setActiveId(fallback?.id ?? '');
    setMessages(fallback?.messages ?? []);
  };
  const exportChat = () => {
    const md = messages.map((m) => `### ${m.role === 'user' ? 'Sen' : (m.model || 'Model')}\n\n${m.content}`).join('\n\n');
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'derinlik-sohbet.md'; a.click(); URL.revokeObjectURL(url);
  };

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
    let content = (overrideText ?? draft).trim();
    if (!overrideText && content.startsWith('/')) {
      const [cmd, ...rest] = content.split(/\s+/);
      if (SLASH[cmd.toLowerCase()] && rest.length) content = SLASH[cmd.toLowerCase()] + rest.join(' ');
    }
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
      if (compareOn && compareModel && compareModel !== selectedModel) {
        try {
          const second = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: compareModel, message: content, history, options: { temperature: Number(temperature) } }) });
          const secondData = await second.json();
          if (second.ok) setCompareResults((items) => [{ prompt: content, mainModel: selectedModel, main: received, secondModel: compareModel, second: secondData.content, secondTokens: secondData.completion_tokens }, ...items].slice(0, 6));
        } catch { /* karşılaştırma sessizce atlanır */ }
      }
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

  return <><EngineOfflineHint engine={engine} /><PageHeading eyebrow={lang === 'en' ? 'LOCAL MODEL' : "YEREL MODEL"} title={lang === 'en' ? 'Chat lab' : "Sohbet laboratuvarı"} description={lang === 'en' ? 'Talk directly with models installed on your computer via Ollama.' : "Ollama üzerinde bilgisayarına kurduğun modellerle doğrudan konuş. Yanıtlar akışlı gelir, konuşma geçmişi bu tarayıcıda saklanır."} action={<span className={`runtime-badge ${models.length ? 'runtime-on' : ''}`}><i />{models.length ? `${models.length} model` : 'Model bekleniyor'}</span>} />
    <div className="chat-layout"><div className="chat-head"><div><span className="status-icon lavender"><MessageSquareText size={17}/></span><div><b>Yerel sohbet</b><small>{engine ? (engine.ollama?.available ? 'İstekler bu bilgisayardaki Ollama servisine gider.' : 'Yerel API açık; Ollama servisi henüz yanıt vermiyor.') : 'Yerel motor bağlantısı bekleniyor.'}</small></div></div><div className="chat-head-actions"><label className="chat-model-select"><span>OTURUM</span><select value={activeId || sessions[0]?.id || ''} onChange={(e) => switchSession(e.target.value)} aria-label="Sohbet oturumu">{sessions.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select><ChevronDown size={14}/></label><button type="button" className="button button-secondary small-button" onClick={exportChat} disabled={!messages.length}>{lang === 'en' ? 'Export (.md)' : 'Dışa aktar (.md)'}</button><button type="button" className="button button-secondary small-button danger-button" onClick={deleteSession} disabled={!sessions.length}>Oturumu sil</button><button type="button" className="button button-secondary small-button" onClick={newChat} disabled={!messages.length && !busy}><Trash2 size={13}/> {lang === 'en' ? 'New chat' : 'Yeni sohbet'}</button><label className="chat-model-select"><span>MODEL</span><select value={selectedModel} onChange={(event) => setSelectedModel(event.target.value)} disabled={!models.length || busy}><option value="">Model seç</option>{models.map((model) => <option key={model.name} value={model.name}>{model.name}</option>)}</select><ChevronDown size={14}/></label></div></div>
      <div className="chat-messages">{messages.length === 0 ? <div className="chat-empty"><div className="empty-illustration"><MessageSquareText size={24}/></div><h2>Yerel modelinle konuş</h2><p>{lang === 'en' ? 'Your messages go through the local engine to Ollama. Earlier messages are sent along for context.' : "Mesajların bu uygulamadaki yerel motor üzerinden Ollama’ya iletilir. Konuşma bağlamı için önceki mesajlar da birlikte gönderilir."}</p>{!models.length && <div className="chat-setup"><b>{engine?.ollama?.available ? 'Ollama çalışıyor ancak yüklü model bulunamadı.' : 'Ollama veya model henüz hazır değil.'}</b><span>Bilgisayarında Ollama kurduktan sonra terminalde çalıştır:</span><code>ollama pull qwen2.5:0.5b</code><small>{lang === 'en' ? 'Refresh this screen after the model downloads.' : 'Model indirildikten sonra bu ekranı yenile.'}</small></div>}<div className="prompt-suggestions">{['Kendini kısaca tanıt.', 'Derin öğrenme nedir?', 'Bir öğrenme planı öner.'].map((prompt) => <button key={prompt} onClick={() => setDraft(prompt)}>{prompt}<ArrowRight size={13}/></button>)}</div></div> : <div className="message-list" aria-live="polite">{messages.map((item, index) => <div className={`chat-message ${item.role}`} key={`${index}-${item.role}`}><span className="message-avatar">{item.role === 'user' ? 'K' : <Sparkles size={14}/>}</span><div className="message-body"><div className="message-label">{item.role === 'user' ? 'Sen' : item.model || selectedModel}{item.role === 'assistant' && item.content && <CopyButton text={item.content} />}{item.role === 'assistant' && item.content && index === messages.length - 1 && !busy && <button type="button" className="copy-button" onClick={regenerate}>Yeniden üret</button>}</div><div className="md-wrap"><MarkdownText text={item.content} />{item.streaming && !item.content ? <span className="thinking"><i/><i/><i/> {lang === 'en' ? 'Preparing reply…' : 'Model yanıt hazırlıyor…'}</span> : null}{item.streaming && item.content ? <span className="stream-caret" aria-hidden="true">▍</span> : null}</div>{(item.tokens || item.durationNs || item.stopped) ? <small>{[item.tokens ? `${item.tokens} çıktı tokenı` : '', item.durationNs ? `${(item.durationNs / 1e9).toFixed(1)} sn` : '', item.stopped ? 'durduruldu' : ''].filter(Boolean).join(' · ')}</small> : null}</div></div>)}</div>}</div>
      <div className="chat-tools"><span className="chat-tools-label"><WandSparkles size={13}/> {lang === 'en' ? 'TEXT TOOLS' : 'METİN ARAÇLARI'}</span>{TEXT_TOOLS.map(([label, prefix]) => <button type="button" key={label} onClick={() => applyTool(prefix)}>{label}</button>)}<label className="chat-doc-button"><FileText size={13}/> {doc ? `Belge: ${doc.name} (${doc.chunks.length} parça)` : 'Belge ekle (.txt/.md)'}<input type="file" accept=".txt,.md" onChange={loadDoc} hidden /></label>{doc && <button type="button" className="chat-doc-button" onClick={() => setDoc(null)}><X size={13}/> {lang === 'en' ? 'Remove document' : 'Belgeyi kaldır'}</button>}<button type="button" className="chat-doc-button" aria-expanded={showSettings} onClick={() => setShowSettings(!showSettings)}><Settings2 size={13}/> {lang === 'en' ? 'Model settings' : 'Model ayarları'}</button>{customTools.map((tool) => <button type="button" key={tool.name} onClick={() => applyTool(tool.prefix)}>{tool.name}</button>)}</div>
      <div className="chat-tools chat-tools-sub"><span className="chat-tools-label">ŞABLON EKLE</span><input aria-label="Şablon adı" placeholder="Şablon adı" value={newTool.name} onChange={(e) => setNewTool({ ...newTool, name: e.target.value })} /><input aria-label="Şablon öneki" placeholder="Önek komutu (örn. Tablo halinde yaz:)" value={newTool.prefix} onChange={(e) => setNewTool({ ...newTool, prefix: e.target.value })} /><button type="button" onClick={saveCustomTool}>{lang === 'en' ? 'Add' : 'Ekle'}</button><span className="chat-slash-hint">{lang === 'en' ? 'Commands: /özet /çevir /duygu /kod /plan + text' : 'Komutlar: /özet /çevir /duygu /kod /plan + metin'}</span></div>
      <div className="chat-tools chat-tools-sub"><span className="chat-tools-label">{lang === 'en' ? 'MODEL COMPARISON' : 'MODEL KARŞILAŞTIR'}</span><button type="button" aria-pressed={compareOn} onClick={() => setCompareOn(!compareOn)}>{compareOn ? 'Karşılaştırma açık' : 'Karşılaştırmayı aç'}</button><select aria-label="Karşılaştırma modeli" value={compareModel} onChange={(e) => setCompareModel(e.target.value)} disabled={!models.length}><option value="">İkinci model seç</option>{models.filter((m) => m.name !== selectedModel).map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}</select>{compareResults.length > 0 && <span className="chat-slash-hint">{compareResults.length} karşılaştırma aşağıda</span>}</div>
      {compareResults.map((r, i) => <div className="compare-grid" key={i}><div className="compare-card"><b>{r.mainModel}</b><p>{r.main}</p></div><div className="compare-card"><b>{r.secondModel}{r.secondTokens ? ` · ${r.secondTokens} token` : ''}</b><p>{r.second}</p></div></div>)}
      {showSettings && <div className="chat-settings"><label><span>SİSTEM PROMPTU</span><input value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} maxLength={2000} placeholder="Örn. Kısa ve Türkçe cevap ver, madde madde yaz." /></label><label><span>YARATICILIK (TEMPERATURE): {temperature}</span><input type="range" min="0" max="2" step="0.1" value={temperature} onChange={(e) => setTemperature(e.target.value)} aria-label="Temperature" /></label></div>}
      <form className="chat-composer" onSubmit={send}><textarea aria-label="Mesajın" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form.requestSubmit(); } }} placeholder={models.length ? 'Mesajını yaz… (Enter ile gönder, Shift + Enter ile alt satır)' : 'Önce bir yerel model yükle…'} rows={2} maxLength={8000} /><div className="composer-footer"><span><LockKeyhole size={13}/> {lang === 'en' ? 'Local engine · history stays in this browser' : 'Yerel motor · geçmiş bu tarayıcıda saklanır'}</span>{busy ? <button type="button" className="button button-secondary" onClick={stop}><Square size={13}/> {lang === 'en' ? 'Stop' : 'Durdur'}</button> : <button className="button button-primary" disabled={!draft.trim()}><span>{lang === 'en' ? 'Send' : 'Gönder'}</span><ArrowRight size={14}/></button>}</div></form>
      {error && <div className="chat-error"><CircleHelp size={15}/><span>{error}</span><button onClick={() => setError('')} aria-label="Uyarıyı kapat"><X size={14}/></button></div>}
      <div className="chat-disclaimer"><ShieldCheck size={14}/> {lang === 'en' ? 'Replies come from your local model; verify accuracy and check the model license separately.' : 'Model yanıtları yerel modelin çıktısıdır; doğruluğunu kontrol et. Kullandığın modelin lisansını ayrıca incele.'}</div>
    </div>
  </>;
}
