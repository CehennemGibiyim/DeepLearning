import { Activity, ArrowRight, Cpu, Database, Library, LockKeyhole, ShieldCheck, Sparkles, WandSparkles, Zap } from 'lucide-react';
import { PageHeading } from '../components/ui.jsx';
import { readResults, formatDate } from '../lib/results.js';
import { tr } from '../i18n.js';
import { taskTiles } from '../data.jsx';

export function HomePage({ engine, onNavigate, onQuick, onToast, lang = 'tr' }) {
  const results = readResults();
  const trainings = results.filter((r) => r.type === 'training');
  const last = results[0];
  return <>
    <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13} /> YEREL AI ÇALIŞMA ALANIN</div><h1>{tr('greeting', lang)}</h1><p>{tr('greetingSub', lang)}</p></div><button className="button button-secondary" onClick={() => onNavigate('library')}><Library size={16} /> {tr('explore', lang)}</button></div>
    <section className="hero-card">
      <div className="hero-glow" /><div className="hero-content"><div className="hero-tag"><span className="pulse-dot" /> {tr('heroTag', lang)}</div><h2>{tr('heroTitleA', lang)}<br /><span>{tr('heroTitleB', lang)}</span></h2><p>{tr('heroText', lang)}</p><button className="button button-primary" onClick={() => onQuick()}><WandSparkles size={16} /> {tr('createOp', lang)} <ArrowRight size={15} /></button></div>
      <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" /><div className="core-glyph"><span /><span /><span /><span /></div><div className="float-chip chip-top"><Sparkles size={14} /> Model seçimi</div><div className="float-chip chip-bottom"><Zap size={14} /> Yerel öncelikli</div></div>
      <div className="hero-foot"><span><LockKeyhole size={13} /> Verin bilgisayarında kalacak şekilde tasarlanıyor</span><span>Önizleme sürümü <span className="tiny-dot" /></span></div>
    </section>
    <div className="section-heading"><div><h2>{tr('whatToDo', lang)}</h2><p>{tr('whatToDoSub', lang)}</p></div><button className="text-button" onClick={() => onNavigate('quick')}>{tr('allOps', lang)} <ArrowRight size={14} /></button></div>
    <div className="task-grid">{taskTiles.map((tile) => { const Icon = tile.icon; return <button className="task-card" key={tile.title} onClick={() => tile.category === 'Eğitim' ? onNavigate('training') : tile.category === 'Metin' ? onNavigate('chat') : tile.category === 'Görüntü' ? onNavigate('vision') : tile.category === 'Ses' ? onNavigate('audio') : tile.category === 'Video' ? onNavigate('live') : onQuick(tile.category)}><span className={`task-icon ${tile.tone}`}><Icon size={19} /></span><span className="task-card-copy"><b>{tile.title}</b><small>{tile.detail}</small></span><ArrowRight size={15} className="task-arrow" /></button>; })}</div>
    <div className="section-heading section-heading-spaced"><div><h2>{tr('yourWorkspace', lang)}</h2><p>Başlamak için yerel motoru bağlaman gerekecek.</p></div></div>
    <div className="status-grid">
      <div className="status-card"><div className="status-card-heading"><span className="status-icon lavender"><Cpu size={17} /></span><span className={`status-live ${engine ? 'is-ready' : ''}`}><i /> {engine ? 'HAZIR' : 'MOTOR'}</span></div><h3>Yerel çalıştırıcı</h3><p>{engine ? (engine.ollama?.available ? `${engine.ollama.models.length} model bulundu · ${engine.platform}` : `Servis bağlı · Ollama bekleniyor · ${engine.platform}`) : 'Yerel API kapalı · bilgisayarına bağlanmadı'}</p><button className="inline-link" onClick={() => onNavigate('settings')}>Bağlantı ayrıntılarını gör <ArrowRight size={13} /></button></div>
      <div className="status-card"><div className="status-card-heading"><span className="status-icon teal"><Database size={17} /></span><span className="subtle-label">HAZIR</span></div><h3>Veri ve eğitim</h3><p>{trainings.length ? `${trainings.length} eğitim deneyi kaydedildi` : 'CSV içe aktararak ilk deneyini oluştur'}</p><button className="inline-link" onClick={() => onNavigate('training')}>Eğitim alanına git <ArrowRight size={13} /></button></div>
      <div className="status-card"><div className="status-card-heading"><span className="status-icon amber"><Activity size={17} /></span><span className="subtle-label">GEÇMİŞ</span></div><h3>Son sonuçlar</h3><p>{last ? `${results.length} sonuç · son: ${formatDate(last.createdAt)}` : 'Henüz tamamlanmış iş yok'}</p><button className="inline-link" onClick={() => onNavigate('outputs')}>Sonuçları gör <ArrowRight size={13} /></button></div>
    </div>
    <div className="bottom-note"><ShieldCheck size={15} /><span><b>Yerel öncelikli.</b> Panel yerel motorun durumunu kontrol eder. Bir model yanıtı için ayrıca Ollama kurulu olmalı ve model bilgisayara indirilmelidir.</span><button onClick={() => onNavigate('settings')}>Teknik notlar</button></div>
  </>;
}
