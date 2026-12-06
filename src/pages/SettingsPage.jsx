import { useState } from 'react';
import { Activity, CircleHelp, Cpu, LockKeyhole, Monitor, ShieldCheck, Trash2 } from 'lucide-react';
import { CopyButton, PageHeading } from '../components/ui.jsx';
import { useLang } from '../i18n.js';
import { privacyPrefs } from '../lib/results.js';

const LOCAL_KEYS = ['derinlik-results-v1', 'derinlik-chat-v1', 'derinlik-chat-model', 'derinlik-workflow-v1', 'derinlik-plugins-v1', 'derinlik-model-suggestions', 'derinlik-privacy', 'derinlik-appearance'];

function loadAppearance() {
  try { return { accent: 'purple', reduceMotion: false, compact: false, theme: 'dark', ...JSON.parse(localStorage.getItem('derinlik-appearance') || '{}') }; } catch { return { accent: 'purple', reduceMotion: false, compact: false, theme: 'dark' }; }
}
export function applyAppearance(prefs = loadAppearance()) {
  const root = document.documentElement;
  root.dataset.accent = prefs.accent || 'purple';
  root.dataset.theme = prefs.theme || 'dark';
  root.classList.toggle('reduce-motion', Boolean(prefs.reduceMotion));
  root.classList.toggle('compact-ui', Boolean(prefs.compact));
  try { localStorage.setItem('derinlik-appearance', JSON.stringify(prefs)); } catch { /* yoksay */ }
}

export function SettingsPage({ engine, onToast }) {
  const lang = useLang();
  const [tab, setTab] = useState('engine');
  const [privacy, setPrivacy] = useState(privacyPrefs);
  const [appearance, setAppearance] = useState(loadAppearance);
  const [cleared, setCleared] = useState('');

  const savePrivacy = (next) => { setPrivacy(next); try { localStorage.setItem('derinlik-privacy', JSON.stringify(next)); } catch { /* yoksay */ } };
  const saveAppearance = (next) => { setAppearance(next); applyAppearance(next); };
  const clearKeys = (keys, label) => { keys.forEach((k) => { try { localStorage.removeItem(k); } catch { /* yoksay */ } }); setCleared(label); onToast(`${label} temizlendi.`); };
  const storedCount = LOCAL_KEYS.filter((k) => { try { return localStorage.getItem(k); } catch { return false; } }).length;

  return <><PageHeading eyebrow={lang === 'en' ? 'PREFERENCES' : "TERCİHLER"} title={lang === 'en' ? 'Settings' : "Ayarlar"} description={lang === 'en' ? 'Local engine, privacy and app preferences. Preferences persist in this browser.' : "Yerel çalışma motoru, gizlilik ve uygulama tercihleri. Tercihler bu tarayıcıda saklanır."} />
    <div className="settings-layout"><div className="settings-nav" role="tablist" aria-label="Ayar bölümleri">
      <button className={tab === 'engine' ? 'selected' : ''} onClick={() => setTab('engine')}><Cpu size={16}/> Yerel motor</button>
      <button className={tab === 'privacy' ? 'selected' : ''} onClick={() => setTab('privacy')}><ShieldCheck size={16}/> Gizlilik</button>
      <button className={tab === 'appearance' ? 'selected' : ''} onClick={() => setTab('appearance')}><Monitor size={16}/> Görünüm</button></div>

      {tab === 'engine' && <section className="settings-content"><div className="settings-title"><span className="status-icon lavender"><Cpu size={17}/></span><div><h2>Yerel çalışma motoru</h2><p>Modellerin bilgisayarında çalışmasını sağlayan servis.</p></div><span className={`offline-pill ${engine ? 'online-pill' : ''}`}>{engine ? 'Bağlı' : 'Bağlı değil'}</span></div><div className={`settings-alert ${engine ? 'settings-success' : ''}`}><CircleHelp size={17}/><div><b>{engine ? `Derinlik motoru ${engine.version} çalışıyor` : 'Derinlik motoru çalışmıyor'}</b><p>{engine ? `Python ${engine.python} · ${engine.platform} · ${engine.cpu_threads ?? '—'} mantıksal CPU iş parçacığı. Ollama ${engine.ollama?.available ? 'bağlı' : 'henüz bağlı değil'} · Whisper ${engine.whisper?.available ? `hazır (${engine.whisper.model})` : 'kurulu değil'}.` : 'Aşağıdaki komutla yerel API servisini başlat. Servis yalnızca bu bilgisayardaki 127.0.0.1 adresinde dinler.'}</p></div></div>{!engine && <div className="engine-command"><span>Terminal · proje klasöründe</span><code>python engine/server.py</code><CopyButton text="python engine/server.py" label="Komutu kopyala" /></div>}<div className="setting-row"><div><b>API adresi</b><span>Arayüz bu servise aynı bilgisayardan bağlanır.</span></div><span className={engine ? 'local-mode' : 'disabled-value'}>{engine ? '127.0.0.1:8765' : 'Yanıt yok'}</span></div><div className="setting-row"><div><b>Yerel model sağlayıcısı</b><span>Ollama üzerinden kurduğun modelleri listeler ve çalıştırır.</span></div><span className={engine?.ollama?.available ? 'local-mode' : 'disabled-value'}>{engine?.ollama?.available ? `${engine.ollama.models.length} model` : 'Ollama bağlı değil'}</span></div><div className="setting-row"><div><b>Ses sağlayıcısı (Whisper)</b><span>Kurulu whisper komutu ile yerel deşifre yapar.</span></div><span className={engine?.whisper?.available ? 'local-mode' : 'disabled-value'}>{engine?.whisper?.available ? engine.whisper.command : 'Kurulu değil'}</span></div><div className="setting-row"><div><b>Örnek küçük model</b><span>İndirme, Ollama tarafından bilgisayarında yapılır.</span></div><span className="setting-command"><code className="inline-code">ollama pull qwen2.5:0.5b</code><CopyButton text="ollama pull qwen2.5:0.5b" label="Komutu kopyala" /></span></div><div className="setting-row"><div><b>Çalıştırma modu</b><span>İstekler yerel motor ve yerel Ollama servisi üzerinden gider.</span></div><span className="local-mode"><LockKeyhole size={13}/> Yerel öncelikli</span></div><button className="button button-secondary" onClick={() => { fetch('/api/health').then((response) => { if (!response.ok) throw new Error(); return response.json(); }).then(() => onToast('Yerel motor yanıt veriyor.')).catch(() => onToast('Yerel motor yanıt vermiyor. Terminalden python engine/server.py çalıştır.')); }}><Activity size={15}/> Bağlantıyı test et</button></section>}

      {tab === 'privacy' && <section className="settings-content"><div className="settings-title"><span className="status-icon teal"><ShieldCheck size={17}/></span><div><h2>Gizlilik ve yerel veriler</h2><p>Neyin bu tarayıcıda saklanacağını sen belirlersin.</p></div></div>
        <div className="setting-row"><div><b>Sonuçları kaydet</b><span>Kapalıysa sohbet/görsel/eğitim/ses sonuçları Sonuçlar ekranına yazılmaz.</span></div><button type="button" className={`plugin-toggle ${privacy.saveResults ? 'on' : ''}`} role="switch" aria-checked={privacy.saveResults} aria-label="Sonuçları kaydet" onClick={() => savePrivacy({ ...privacy, saveResults: !privacy.saveResults })}><i /></button></div>
        <div className="setting-row"><div><b>Sohbet geçmişini kaydet</b><span>Kapalıysa konuşma sayfa yenilenince saklanmaz (mevcut kayıt silinmez).</span></div><button type="button" className={`plugin-toggle ${privacy.saveChat ? 'on' : ''}`} role="switch" aria-checked={privacy.saveChat} aria-label="Sohbet geçmişini kaydet" onClick={() => savePrivacy({ ...privacy, saveChat: !privacy.saveChat })}><i /></button></div>
        <div className="setting-row"><div><b>Tarayıcıda saklanan öğeler</b><span>{storedCount} yerel kayıt anahtarı bulunuyor. Hiçbiri sunucuya gönderilmez.</span></div></div>
        <div className="button-row settings-actions"><button className="button button-secondary" onClick={() => clearKeys(['derinlik-results-v1'], 'Sonuç geçmişi')}><Trash2 size={14}/> Sonuçları temizle</button><button className="button button-secondary" onClick={() => clearKeys(['derinlik-chat-v1', 'derinlik-chat-model'], 'Sohbet geçmişi')}><Trash2 size={14}/> Sohbeti temizle</button><button className="button button-secondary" onClick={() => clearKeys(LOCAL_KEYS, 'Tüm yerel veriler')}><Trash2 size={14}/> Tüm yerel verileri temizle</button></div>
        {cleared && <p className="result-note">{cleared} temizlendi. Bazı ekranlar yenilenince boş duruma döner.</p>}
        <div className="vision-local-note"><ShieldCheck size={14}/><span>Motor yalnızca 127.0.0.1 üzerinde dinler ve yalnızca izin verilen yerel arayüz kökenlerinden gelen istekleri kabul eder.</span></div></section>}

      {tab === 'appearance' && <section className="settings-content"><div className="settings-title"><span className="status-icon amber"><Monitor size={17}/></span><div><h2>Görünüm</h2><p>Değişiklikler anında uygulanır ve saklanır.</p></div></div>
        <div className="setting-row"><div><b>Arayüz dili / Interface language</b><span>Kabuk, gezinme ve ana sayfa çevrilir; çalışma ekranları aşamalı çevriliyor.</span></div><span className="button-row">{[['tr', 'Türkçe'], ['en', 'English']].map(([id, label]) => <button key={id} type="button" className="copy-button" onClick={() => { try { localStorage.setItem('derinlik-lang', id); } catch { /* yoksay */ } window.dispatchEvent(new Event('derinlik-lang')); }}>{label}</button>)}</span></div>
        <div className="setting-row"><div><b>Tema</b><span>Koyu veya açık arayüz.</span></div><span className="button-row">{[['dark', 'Koyu'], ['light', 'Açık']].map(([id, label]) => <button key={id} type="button" className={`copy-button ${appearance.theme === id ? 'selected-chip' : ''}`} onClick={() => saveAppearance({ ...appearance, theme: id })}>{label}</button>)}</span></div>
        <div className="setting-row"><div><b>Vurgu rengi</b><span>Birincil buton ve vurgu rengi.</span></div><span className="button-row">{[['purple', 'Mor'], ['blue', 'Mavi'], ['green', 'Yeşil']].map(([id, label]) => <button key={id} type="button" className={`copy-button ${appearance.accent === id ? 'selected-chip' : ''}`} onClick={() => saveAppearance({ ...appearance, accent: id })}>{label}</button>)}</span></div>
        <div className="setting-row"><div><b>Hareketi azalt</b><span>Animasyonları kapatır.</span></div><button type="button" className={`plugin-toggle ${appearance.reduceMotion ? 'on' : ''}`} role="switch" aria-checked={appearance.reduceMotion} aria-label="Hareketi azalt" onClick={() => saveAppearance({ ...appearance, reduceMotion: !appearance.reduceMotion })}><i /></button></div>
        <div className="setting-row"><div><b>Kompakt görünüm</b><span>Kart ve liste aralıklarını daraltır.</span></div><button type="button" className={`plugin-toggle ${appearance.compact ? 'on' : ''}`} role="switch" aria-checked={appearance.compact} aria-label="Kompakt görünüm" onClick={() => saveAppearance({ ...appearance, compact: !appearance.compact })}><i /></button></div>
        <p className="result-note">Açık tema beta durumdadır; bazı grafik alanları koyu kalabilir.</p></section>}
    </div>
  </>;
}
