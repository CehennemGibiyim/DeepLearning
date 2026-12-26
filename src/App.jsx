import { Fragment, Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronRight, CircleHelp, Layers3, MoreHorizontal, ShieldCheck } from 'lucide-react';
import { sections, models } from './data.jsx';
import { getLang, tr } from './i18n.js';
const HomePage = lazy(() => import('./pages/HomePage.jsx').then((m) => ({ default: m.HomePage })));
const LibraryPage = lazy(() => import('./pages/LibraryPage.jsx').then((m) => ({ default: m.LibraryPage })));
const QuickPage = lazy(() => import('./pages/QuickPage.jsx').then((m) => ({ default: m.QuickPage })));
const ChatPage = lazy(() => import('./pages/ChatPage.jsx').then((m) => ({ default: m.ChatPage })));
const VisionPage = lazy(() => import('./pages/VisionPage.jsx').then((m) => ({ default: m.VisionPage })));
const AudioPage = lazy(() => import('./pages/AudioPage.jsx').then((m) => ({ default: m.AudioPage })));
const StudioPage = lazy(() => import('./pages/StudioPage.jsx').then((m) => ({ default: m.StudioPage })));
const LivePage = lazy(() => import('./pages/LivePage.jsx').then((m) => ({ default: m.LivePage })));
const TrainingPage = lazy(() => import('./pages/TrainingPage.jsx').then((m) => ({ default: m.TrainingPage })));
const OutputsPage = lazy(() => import('./pages/OutputsPage.jsx').then((m) => ({ default: m.OutputsPage })));
import { OfflineBanner } from './components/ui.jsx';
import { SettingsPage, applyAppearance } from './pages/SettingsPage.jsx';
const HelpPage = lazy(() => import('./pages/HelpPage.jsx').then((m) => ({ default: m.HelpPage })));

function App() {
  const [page, setPage] = useState('home');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tümü');
  const [quickTask, setQuickTask] = useState('');
  const [quickStep, setQuickStep] = useState(1);
  const [notice, setNotice] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [lang, setLang] = useState(getLang);
  useEffect(() => { const onLang = () => setLang(getLang()); window.addEventListener('derinlik-lang', onLang); return () => window.removeEventListener('derinlik-lang', onLang); }, []);
  const [engine, setEngine] = useState(null);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch('/api/health');
        if (!response.ok) throw new Error('Yerel servis yanıt vermedi.');
        const data = await response.json();
        if (active) setEngine(data);
      } catch {
        if (active) setEngine(null);
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 8000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => { applyAppearance(); }, []);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPage('library');
        setMenuOpen(false);
        window.setTimeout(() => document.getElementById('library-search')?.focus(), 60);
      }
      if (event.key === 'Escape') { setMenuOpen(false); setNotice(''); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const currentSection = sections.find((item) => item.id === page) ?? sections[0];
  const current = page === 'help' ? { label: tr('help', lang) } : { ...currentSection, label: lang === 'en' ? (currentSection.labelEn ?? currentSection.label) : currentSection.label };
  const filteredModels = useMemo(() => models.filter((model) => {
    const matchesQuery = `${model.name} ${model.task} ${model.category} ${model.provider}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === 'Tümü' || model.category === category;
    return matchesQuery && matchesCategory;
  }), [query, category]);

  const openQuick = (task = '') => {
    setQuickTask(task);
    setQuickStep(1);
    setPage('quick');
  };

  const toast = (text) => {
    setNotice(text);
    window.setTimeout(() => setNotice(''), 3000);
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <button className="brand" onClick={() => { setPage('home'); setMenuOpen(false); }} aria-label={lang === 'en' ? 'Home' : 'Ana sayfa'}>
          <span className="brand-mark"><span /><span /><span /><span /></span>
          <span className="brand-copy"><b>derinlik</b><small>{lang === 'en' ? 'AI workspace' : 'AI çalışma alanı'}</small></span>
        </button>
        <div className="workspace-switcher">
          <div className="workspace-avatar">D</div>
          <div className="workspace-copy"><b>{tr('personal', lang)}</b><span>{tr('localProfile', lang)}</span></div>
          <ChevronDown size={15} />
        </div>
        <nav className="side-nav" aria-label={lang === 'en' ? 'Main menu' : 'Ana menü'}>
          {sections.map((item) => {
            const Icon = item.icon;
            return <Fragment key={item.id}>
              {item.group && <div className="nav-group-label">{item.group}</div>}
              <button className={`nav-item ${page === item.id ? 'active' : ''}`} aria-current={page === item.id ? 'page' : undefined} onClick={() => { setPage(item.id); setMenuOpen(false); }}>
                <Icon size={17} strokeWidth={1.8} /><span>{lang === 'en' ? (item.labelEn ?? item.label) : item.label}</span>
                {item.id === 'training' && <span className="nav-count">0</span>}
              </button>
            </Fragment>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="local-card">
            <div className="local-card-top"><span className={`status-dot ${engine ? 'online' : ''}`} /><span>{tr('localEngine', lang)}</span><span className={`offline-pill ${engine ? 'online-pill' : ''}`}>{engine ? tr('ready', lang) : tr('offline', lang)}</span></div>
            <p>{engine ? (lang === 'en' ? (engine.ollama?.available ? `${engine.ollama.models.length} local models found.` : 'API ready; waiting for an Ollama model.') : (engine.ollama?.available ? `${engine.ollama.models.length} yerel model bulundu.` : 'API hazır; Ollama modeli bekleniyor.')) : (lang === 'en' ? 'Local API is off. Open settings for setup.' : 'Yerel API kapalı. Kurulum için ayarları aç.')}</p>
            <button onClick={() => setPage('settings')}>{lang === 'en' ? 'Open setup' : 'Kurulumu görüntüle'} <ArrowRight size={13} /></button>
          </div>
          <button className="help-link" onClick={() => { setPage('help'); setMenuOpen(false); }}><CircleHelp size={16} /> {tr('help', lang)}</button>
          <div className="profile-row"><div className="profile-avatar">K</div><div><b>{tr('user', lang)}</b><span>{tr('localAccount', lang)}</span></div><MoreHorizontal size={18} className="muted-icon" /></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={lang === 'en' ? 'Open menu' : 'Menüyü aç'}><Layers3 size={19} /></button>
          <div className="breadcrumbs"><span>{tr('workspace', lang)}</span><ChevronRight size={14} /><b>{current.label}</b></div>
          <div className="topbar-actions">
            <div className="connection-chip"><span className={`status-dot ${engine ? 'online' : ''}`} /> {lang === 'en' ? 'Local service' : 'Yerel servis'} <b className={engine ? 'online-label' : ''}>{engine ? (engine.ollama?.available ? (lang === 'en' ? 'Model ready' : 'Model hazır') : (lang === 'en' ? 'API ready' : 'API hazır')) : (lang === 'en' ? 'Offline' : 'Çevrimdışı')}</b></div>
            <button className="icon-button" title="Yerel API bağlantı durumu" onClick={() => setPage('settings')}><ShieldCheck size={17} /></button>
            <button className="avatar-small" onClick={() => setPage('settings')}>K</button>
          </div>
        </header>

        <OfflineBanner lang={lang} engine={engine} />
        <a className="skip-link" href="#page-content">{lang === 'en' ? 'Skip to content' : 'İçeriğe atla'}</a>
        <div className="page-wrap" id="page-content" tabIndex={-1}>
          <Suspense fallback={<div className="empty-state-card" role="status">{lang === 'en' ? 'Loading…' : 'Yükleniyor…'}</div>}>{page === 'home' && <HomePage engine={engine} onNavigate={setPage} onQuick={openQuick} onToast={toast} lang={lang} />}
          {page === 'library' && <LibraryPage query={query} setQuery={setQuery} category={category} setCategory={setCategory} models={filteredModels} installedModels={engine?.ollama?.models ?? []} onNavigate={setPage} onToast={toast} />}
          {page === 'quick' && <QuickPage task={quickTask} setTask={setQuickTask} step={quickStep} setStep={setQuickStep} onToast={toast} engine={engine} onNavigate={setPage} />}
          {page === 'chat' && <ChatPage engine={engine} onToast={toast} />}
          {page === 'studio' && <StudioPage onToast={toast} onNavigate={setPage} />}
          {page === 'vision' && <VisionPage engine={engine} />}
          {page === 'audio' && <AudioPage engine={engine} />}
          {page === 'live' && <LivePage onToast={toast} engine={engine} />}
          {page === 'training' && <TrainingPage onQuick={openQuick} />}
          {page === 'outputs' && <OutputsPage onNavigate={setPage} />}
          {page === 'settings' && <SettingsPage engine={engine} onToast={toast} />}
          {page === 'help' && <HelpPage />}</Suspense>
        </div>
      </main>
      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label={lang === 'en' ? 'Close menu' : 'Menüyü kapat'} />}
      {notice && <div className="toast" role="status" aria-live="polite"><Check size={16} />{notice}<button onClick={() => setNotice('')} aria-label={lang === 'en' ? 'Close' : 'Kapat'}><X size={15} /></button></div>}
    </div>
  );
}

export default App;
