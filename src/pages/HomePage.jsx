import { Activity, ArrowRight, Cpu, Database, Eye, Library, LockKeyhole, ShieldCheck, Sparkles, WandSparkles, Zap } from 'lucide-react';
import { PageHeading } from '../components/ui.jsx';
import { readResults, formatDate } from '../lib/results.js';
import { loadEvidence, evidenceNotation } from '../lib/evidence.js';
import { tr } from '../i18n.js';
import { taskTiles } from '../data.jsx';

const TILE_EN = {
  'Metin': { title: 'Work with text', detail: 'Chat, summarize, Q&A' },
  'Görüntü': { title: 'Analyze an image', detail: 'Classification, object detection' },
  'Ses': { title: 'Process audio', detail: 'Transcribe, classify' },
  'Video': { title: 'Set up a video stream', detail: 'Live or recorded media' },
  'Eğitim': { title: 'Train your model', detail: 'Build a run from a dataset' },
};

export function HomePage({ engine, onNavigate, onQuick, onToast, lang = 'tr' }) {
  const results = readResults();
  const trainings = results.filter((r) => r.type === 'training');
  const last = results[0];
  const latestEvidence = loadEvidence()[0] ?? null;
  return <>
    <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13} /> {lang === 'en' ? 'YOUR LOCAL AI WORKSPACE' : 'YEREL AI ÇALIŞMA ALANIN'}</div><h1>{tr('greeting', lang)}</h1><p>{tr('greetingSub', lang)}</p></div><button className="button button-secondary" onClick={() => onNavigate('library')}><Library size={16} /> {tr('explore', lang)}</button></div>
    <section className="hero-card">
      <div className="hero-glow" /><div className="hero-content"><div className="hero-tag"><span className="pulse-dot" /> {tr('heroTag', lang)}</div><h2>{tr('heroTitleA', lang)}<br /><span>{tr('heroTitleB', lang)}</span></h2><p>{tr('heroText', lang)}</p><button className="button button-primary" onClick={() => onQuick()}><WandSparkles size={16} /> {tr('createOp', lang)} <ArrowRight size={15} /></button></div>
      <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" /><div className="core-glyph"><span /><span /><span /><span /></div><div className="float-chip chip-top"><Sparkles size={14} /> {lang === 'en' ? 'Model choice' : 'Model seçimi'}</div><div className="float-chip chip-bottom"><Zap size={14} /> {lang === 'en' ? 'Local-first' : 'Yerel öncelikli'}</div></div>
      <div className="hero-foot"><span><LockKeyhole size={13} /> {lang === 'en' ? 'Designed to keep your data on your computer' : 'Verin bilgisayarında kalacak şekilde tasarlanıyor'}</span><span>{lang === 'en' ? 'Preview release' : 'Önizleme sürümü'} <span className="tiny-dot" /></span></div>
    </section>
    <div className="section-heading"><div><h2>{tr('whatToDo', lang)}</h2><p>{tr('whatToDoSub', lang)}</p></div><button className="text-button" onClick={() => onNavigate('quick')}>{tr('allOps', lang)} <ArrowRight size={14} /></button></div>
    <div className="task-grid">{taskTiles.map((tile) => { const Icon = tile.icon; const tileTitle = lang === 'en' && (TILE_EN[tile.category]?.title) ? TILE_EN[tile.category].title : tile.title; const tileDetail = lang === 'en' && (TILE_EN[tile.category]?.detail) ? TILE_EN[tile.category].detail : tile.detail; return <button className="task-card" key={tile.title} onClick={() => tile.category === 'Eğitim' ? onNavigate('training') : tile.category === 'Metin' ? onNavigate('chat') : tile.category === 'Görüntü' ? onNavigate('vision') : tile.category === 'Ses' ? onNavigate('audio') : tile.category === 'Video' ? onNavigate('live') : onQuick(tile.category)}><span className={`task-icon ${tile.tone}`}><Icon size={19} /></span><span className="task-card-copy"><b>{tileTitle}</b><small>{tileDetail}</small></span><ArrowRight size={15} className="task-arrow" /></button>; })}</div>
    <div className="section-heading section-heading-spaced"><div><h2>{tr('yourWorkspace', lang)}</h2><p>{lang === 'en' ? 'Connect the local engine to get started.' : 'Başlamak için yerel motoru bağlaman gerekecek.'}</p></div></div>
    <div className="status-grid">
      <div className="status-card"><div className="status-card-heading"><span className="status-icon lavender"><Cpu size={17} /></span><span className={`status-live ${engine ? 'is-ready' : ''}`}><i /> {engine ? (lang === 'en' ? 'READY' : 'HAZIR') : (lang === 'en' ? 'ENGINE' : 'MOTOR')}</span></div><h3>{lang === 'en' ? 'Local runner' : 'Yerel çalıştırıcı'}</h3><p>{engine ? (lang === 'en' ? (engine.ollama?.available ? `${engine.ollama.models.length} models found · ${engine.platform}` : `Service connected · Ollama expected · ${engine.platform}`) : (engine.ollama?.available ? `${engine.ollama.models.length} model bulundu · ${engine.platform}` : `Servis bağlı · Ollama bekleniyor · ${engine.platform}`)) : (lang === 'en' ? 'Local API is off · not connected to your computer' : 'Yerel API kapalı · bilgisayarına bağlanmadı')}</p><button className="inline-link" onClick={() => onNavigate('settings')}>{lang === 'en' ? 'Connection details' : 'Bağlantı ayrıntılarını gör'} <ArrowRight size={13} /></button></div>
      <div className="status-card"><div className="status-card-heading"><span className="status-icon teal"><Database size={17} /></span><span className="subtle-label">{lang === 'en' ? 'READY' : 'HAZIR'}</span></div><h3>{lang === 'en' ? 'Data & training' : 'Veri ve eğitim'}</h3><p>{trainings.length ? (lang === 'en' ? `${trainings.length} training runs saved` : `${trainings.length} eğitim deneyi kaydedildi`) : (lang === 'en' ? 'Create your first run by importing a CSV' : 'CSV içe aktararak ilk deneyini oluştur')}</p><button className="inline-link" onClick={() => onNavigate('training')}>{lang === 'en' ? 'Go to training' : 'Eğitim alanına git'} <ArrowRight size={13} /></button></div>
      <div className="status-card"><div className="status-card-heading"><span className="status-icon amber"><Activity size={17} /></span><span className="subtle-label">{lang === 'en' ? 'HISTORY' : 'GEÇMİŞ'}</span></div><h3>{lang === 'en' ? 'Latest results' : 'Son sonuçlar'}</h3><p>{last ? (lang === 'en' ? `${results.length} results · latest: ${formatDate(last.createdAt)}` : `${results.length} sonuç · son: ${formatDate(last.createdAt)}`) : (lang === 'en' ? 'No completed jobs yet' : 'Henüz tamamlanmış iş yok')}</p>{latestEvidence && <p className="home-evidence-line"><ShieldCheck size={12} aria-hidden="true" /><span>{lang === 'en' ? 'Latest evidence:' : 'Son kanıt:'}</span> <b>{evidenceNotation(latestEvidence)}</b> <span>·</span> <button type="button" onClick={() => onNavigate('outputs')}><Eye size={11} aria-hidden="true" /> {lang === 'en' ? 'View' : 'Görüntüle'}</button></p>}<button className="inline-link" onClick={() => onNavigate('outputs')}>{lang === 'en' ? 'View results' : 'Sonuçları gör'} <ArrowRight size={13} /></button></div>
    </div>
    <div className="bottom-note"><ShieldCheck size={15} /><span><b>{lang === 'en' ? 'Local-first.' : 'Yerel öncelikli.'}</b> {lang === 'en' ? 'The panel checks the local engine. Real model replies need Ollama installed and a model pulled onto the computer.' : 'Panel yerel motorun durumunu kontrol eder. Bir model yanıtı için ayrıca Ollama kurulu olmalı ve model bilgisayara indirilmelidir.'}</span><button onClick={() => onNavigate('settings')}>{lang === 'en' ? 'Technical notes' : 'Teknik notlar'}</button></div>
  </>;
}
