import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, AudioLines, BarChart3, Blocks, Check, ChevronDown,
  ChevronRight, CircleHelp, Clock3, Cpu, Database, FileImage, Film, FolderOpen, Gauge,
  HardDrive, Layers3, LayoutDashboard, Library, ListFilter, LockKeyhole,
  MessageSquareText, Monitor, MoreHorizontal, Plus, Search, Settings2, ShieldCheck,
  Sparkles, Video, WandSparkles, X, Zap, Copy, Square, Trash2,
} from 'lucide-react';

function CopyButton({ text, label = 'Kopyala' }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };
  return <button type="button" className="copy-button" onClick={copy} aria-live="polite" title={label}>{copied ? <Check size={13} /> : <Copy size={13} />}{copied ? 'Kopyalandı' : label}</button>;
}

const RESULTS_KEY = 'derinlik-results-v1';
function readResults() {
  try {
    const raw = JSON.parse(localStorage.getItem(RESULTS_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((r) => r && ['chat', 'vision', 'training'].includes(r.type) && typeof r.content === 'string') : [];
  } catch { return []; }
}
function addResult(entry) {
  try {
    const items = [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, createdAt: new Date().toISOString(), ...entry }, ...readResults()].slice(0, 100);
    localStorage.setItem(RESULTS_KEY, JSON.stringify(items));
  } catch { /* depolama dolu/kapali olabilir */ }
}
function formatDate(iso) {
  try { return new Date(iso).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; }
}

const sections = [
  { id: 'home', label: 'Genel Bakış', icon: LayoutDashboard, group: 'ÇALIŞMA ALANI' },
  { id: 'library', label: 'Model Kütüphanesi', icon: Library },
  { id: 'quick', label: 'Hızlı İşlem', icon: WandSparkles },
  { id: 'chat', label: 'Yerel Sohbet', icon: MessageSquareText },
  { id: 'studio', label: 'AI Stüdyosu', icon: Blocks },
  { id: 'vision', label: 'Görüntü Analizi', icon: FileImage, group: 'ÜRETİM' },
  { id: 'live', label: 'Canlı Medya', icon: Video },
  { id: 'training', label: 'Eğitimler', icon: BarChart3 },
  { id: 'outputs', label: 'Sonuçlar', icon: FolderOpen },
  { id: 'settings', label: 'Ayarlar', icon: Settings2, group: 'SİSTEM' },
];

const models = [
  { name: 'DeepSeek R1', task: 'Akıl yürütme · Sohbet', category: 'Metin', badge: 'Dil modeli', color: 'violet', icon: MessageSquareText, size: 'Boyuta göre değişir', provider: 'DeepSeek', license: 'MIT (model ağırlıkları)', licenseUrl: 'https://github.com/deepseek-ai/DeepSeek-R1/blob/main/LICENSE', source: 'https://github.com/deepseek-ai/DeepSeek-R1', sourceLabel: 'github.com/deepseek-ai/DeepSeek-R1', hardware: 'Distile küçük sürümler Ollama ile yerelde çalışabilir; tam 671B modeli sunucu sınıfı donanım ister.', install: 'ollama pull deepseek-r1' },
  { name: 'ResNet-50', task: 'Görüntü sınıflandırma', category: 'Görüntü', badge: 'Görsel', color: 'blue', icon: FileImage, size: '~100 MB (ağırlıklar)', provider: 'TorchVision', license: 'Kod: BSD-3-Clause; ağırlık koşullarını ayrıca kontrol et', licenseUrl: 'https://github.com/pytorch/pytorch/blob/main/LICENSE', source: 'https://pytorch.org/vision/stable/models/resnet.html', sourceLabel: 'pytorch.org/vision · ResNet', hardware: 'CPU ile çalışır; GPU çıkarımı hızlandırır. ImageNet sınıf listesiyle kullanılır.', install: '' },
  { name: 'Qwen2.5-VL 3B', task: 'Görsel anlama · Soru-cevap', category: 'Görüntü', badge: 'Çok modlu', color: 'violet', icon: FileImage, size: '~3,2 GB (Ollama Q4)', provider: 'Ollama · Qwen', license: 'Apache-2.0', licenseUrl: 'https://github.com/QwenLM/Qwen2.5-VL/blob/main/LICENSE', source: 'https://github.com/QwenLM/Qwen2.5-VL', sourceLabel: 'github.com/QwenLM/Qwen2.5-VL', hardware: 'Yerelde bu uygulamanın Görüntü Analizi ve Canlı Medya ekranlarında kullanılır; ~8 GB RAM önerilir.', install: 'ollama pull qwen2.5vl:3b' },
  { name: 'Whisper', task: 'Ses → Metin', category: 'Ses', badge: 'Ses', color: 'mint', icon: AudioLines, size: 'tiny ~75 MB · large ~3 GB', provider: 'OpenAI · açık ağırlıklar', license: 'MIT', licenseUrl: 'https://github.com/openai/whisper/blob/main/LICENSE', source: 'https://github.com/openai/whisper', sourceLabel: 'github.com/openai/whisper', hardware: 'Küçük sürümler CPU ile çalışır; büyük sürümlerde GPU ciddi hız sağlar. Henüz bu uygulamada ses hattı bağlı değil.', install: '' },
  { name: 'Video akış şablonu', task: 'Canlı medya işlem hattı', category: 'Video', badge: 'Akış', color: 'orange', icon: Film, size: 'Boru hattına bağlı', provider: 'Topluluk eklentisi', license: 'Şablon — lisans, kullanılan bileşenlere göre değişir', licenseUrl: '', source: '', sourceLabel: 'Bu uygulama · Canlı Medya', hardware: 'Canlı önizleme tarayıcıda çalışır; kare analizi yerel görsel model kullanır. GPU önerilir.', install: '' },
  { name: 'YOLO', task: 'Nesne tespiti', category: 'Görüntü', badge: 'Görsel', color: 'blue', icon: FileImage, size: 'Boyuta göre değişir', provider: 'Ultralytics', license: 'AGPL-3.0 (ticari kullanım için kurumsal lisans gerekebilir)', licenseUrl: 'https://github.com/ultralytics/ultralytics/blob/main/LICENSE', source: 'https://github.com/ultralytics/ultralytics', sourceLabel: 'github.com/ultralytics/ultralytics', hardware: 'Gerçek zamanlı tespit için GPU önerilir. Henüz bu uygulamada tespit hattı bağlı değil; AGPL koşullarını kullanımından önce incele.', install: '' },
  { name: 'Zaman serisi başlangıç modeli', task: 'Tahmin ve anomali', category: 'Veri', badge: 'Tahmin', color: 'mint', icon: Activity, size: 'Veri setine bağlı', provider: 'Örnek şablon', license: 'Şablon — bu uygulamadaki Eğitim modülü (kNN) ile başlar', licenseUrl: '', source: '', sourceLabel: 'Bu uygulama · Eğitimler', hardware: 'Eğitim modülündeki tarayıcı deneyi CPU ile anında çalışır; büyük veride yerel motor gerekir.', install: '' },
];

const taskTiles = [
  { title: 'Metinle çalış', detail: 'Sohbet, özetleme, soru-cevap', icon: MessageSquareText, category: 'Metin', tone: 'violet' },
  { title: 'Görüntüyü analiz et', detail: 'Sınıflandırma, nesne tespiti', icon: FileImage, category: 'Görüntü', tone: 'blue' },
  { title: 'Ses işle', detail: 'Yazıya çevir, sınıflandır', icon: AudioLines, category: 'Ses', tone: 'mint' },
  { title: 'Video akışı kur', detail: 'Canlı veya kayıtlı medya', icon: Video, category: 'Video', tone: 'orange' },
  { title: 'Kendi modelini eğit', detail: 'Veri setinden deney oluştur', icon: BarChart3, category: 'Eğitim', tone: 'pink' },
];

function App() {
  const [page, setPage] = useState('home');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tümü');
  const [quickTask, setQuickTask] = useState('');
  const [quickStep, setQuickStep] = useState(1);
  const [notice, setNotice] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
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

  const current = sections.find((item) => item.id === page) ?? sections[0];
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
        <button className="brand" onClick={() => { setPage('home'); setMenuOpen(false); }} aria-label="Ana sayfa">
          <span className="brand-mark"><span /><span /><span /><span /></span>
          <span className="brand-copy"><b>derinlik</b><small>AI çalışma alanı</small></span>
        </button>
        <div className="workspace-switcher">
          <div className="workspace-avatar">D</div>
          <div className="workspace-copy"><b>Kişisel çalışma alanı</b><span>Yerel profil</span></div>
          <ChevronDown size={15} />
        </div>
        <nav className="side-nav" aria-label="Ana menü">
          {sections.map((item) => {
            const Icon = item.icon;
            return <Fragment key={item.id}>
              {item.group && <div className="nav-group-label">{item.group}</div>}
              <button className={`nav-item ${page === item.id ? 'active' : ''}`} aria-current={page === item.id ? 'page' : undefined} onClick={() => { setPage(item.id); setMenuOpen(false); }}>
                <Icon size={17} strokeWidth={1.8} /><span>{item.label}</span>
                {item.id === 'training' && <span className="nav-count">0</span>}
              </button>
            </Fragment>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="local-card">
            <div className="local-card-top"><span className={`status-dot ${engine ? 'online' : ''}`} /><span>Yerel motor</span><span className={`offline-pill ${engine ? 'online-pill' : ''}`}>{engine ? 'Servis hazır' : 'Bağlı değil'}</span></div>
            <p>{engine ? (engine.ollama?.available ? `${engine.ollama.models.length} yerel model bulundu.` : 'API hazır; Ollama modeli bekleniyor.') : 'Yerel API kapalı. Kurulum için ayarları aç.'}</p>
            <button onClick={() => setPage('settings')}>Kurulumu görüntüle <ArrowRight size={13} /></button>
          </div>
          <button className="help-link" onClick={() => toast('Yardım merkezi sonraki geliştirme adımında eklenecek.')}><CircleHelp size={16} /> Yardım ve rehberler</button>
          <div className="profile-row"><div className="profile-avatar">K</div><div><b>Kullanıcı</b><span>Yerel hesap</span></div><MoreHorizontal size={18} className="muted-icon" /></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menüyü aç"><Layers3 size={19} /></button>
          <div className="breadcrumbs"><span>Çalışma alanı</span><ChevronRight size={14} /><b>{current.label}</b></div>
          <div className="topbar-actions">
            <div className="connection-chip"><span className={`status-dot ${engine ? 'online' : ''}`} /> Yerel servis <b className={engine ? 'online-label' : ''}>{engine ? (engine.ollama?.available ? 'Model hazır' : 'API hazır') : 'Çevrimdışı'}</b></div>
            <button className="icon-button" title="Yerel API bağlantı durumu" onClick={() => setPage('settings')}><ShieldCheck size={17} /></button>
            <button className="avatar-small" onClick={() => setPage('settings')}>K</button>
          </div>
        </header>

        <div className="page-wrap">
          {page === 'home' && <HomePage engine={engine} onNavigate={setPage} onQuick={openQuick} onToast={toast} />}
          {page === 'library' && <LibraryPage query={query} setQuery={setQuery} category={category} setCategory={setCategory} models={filteredModels} installedModels={engine?.ollama?.models ?? []} onNavigate={setPage} onToast={toast} />}
          {page === 'quick' && <QuickPage task={quickTask} setTask={setQuickTask} step={quickStep} setStep={setQuickStep} onToast={toast} engine={engine} onNavigate={setPage} />}
          {page === 'chat' && <ChatPage engine={engine} onToast={toast} />}
          {page === 'studio' && <StudioPage onToast={toast} />}
          {page === 'vision' && <VisionPage engine={engine} />}
          {page === 'live' && <LivePage onToast={toast} />}
          {page === 'training' && <TrainingPage onQuick={openQuick} />}
          {page === 'outputs' && <OutputsPage onNavigate={setPage} />}
          {page === 'settings' && <SettingsPage engine={engine} onToast={toast} />}
        </div>
      </main>
      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Menüyü kapat" />}
      {notice && <div className="toast" role="status" aria-live="polite"><Check size={16} />{notice}<button onClick={() => setNotice('')} aria-label="Kapat"><X size={15} /></button></div>}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function HomePage({ engine, onNavigate, onQuick, onToast }) {
  return <>
    <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13} /> YEREL AI ÇALIŞMA ALANIN</div><h1>Merhaba, hoş geldin.</h1><p>Bugün hangi fikri denemek istersin?</p></div><button className="button button-secondary" onClick={() => onNavigate('library')}><Library size={16} /> Kütüphaneyi keşfet</button></div>
    <section className="hero-card">
      <div className="hero-glow" /><div className="hero-content"><div className="hero-tag"><span className="pulse-dot" /> YENİ BAŞLAYANLAR İÇİN</div><h2>Yapay zekâ ile çalışmaya<br /><span>küçük bir adımla başla.</span></h2><p>Görevini seç; sana uygun modeli ve sonraki adımları birlikte bulalım.</p><button className="button button-primary" onClick={() => onQuick()}><WandSparkles size={16} /> İşlem oluştur <ArrowRight size={15} /></button></div>
      <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" /><div className="core-glyph"><span /><span /><span /><span /></div><div className="float-chip chip-top"><Sparkles size={14} /> Model seçimi</div><div className="float-chip chip-bottom"><Zap size={14} /> Yerel öncelikli</div></div>
      <div className="hero-foot"><span><LockKeyhole size={13} /> Verin bilgisayarında kalacak şekilde tasarlanıyor</span><span>Önizleme sürümü <span className="tiny-dot" /></span></div>
    </section>
    <div className="section-heading"><div><h2>Ne yapmak istiyorsun?</h2><p>Bir görev seç, uygun araçlarla başlayalım.</p></div><button className="text-button" onClick={() => onNavigate('quick')}>Tüm işlemler <ArrowRight size={14} /></button></div>
    <div className="task-grid">{taskTiles.map((tile) => { const Icon = tile.icon; return <button className="task-card" key={tile.title} onClick={() => tile.category === 'Eğitim' ? onNavigate('training') : tile.category === 'Metin' ? onNavigate('chat') : tile.category === 'Görüntü' ? onNavigate('vision') : onQuick(tile.category)}><span className={`task-icon ${tile.tone}`}><Icon size={19} /></span><span className="task-card-copy"><b>{tile.title}</b><small>{tile.detail}</small></span><ArrowRight size={15} className="task-arrow" /></button>; })}</div>
    <div className="section-heading section-heading-spaced"><div><h2>Çalışma alanın</h2><p>Başlamak için yerel motoru bağlaman gerekecek.</p></div></div>
    <div className="status-grid">
      <div className="status-card"><div className="status-card-heading"><span className="status-icon lavender"><Cpu size={17} /></span><span className={`status-live ${engine ? 'is-ready' : ''}`}><i /> {engine ? 'HAZIR' : 'MOTOR'}</span></div><h3>Yerel çalıştırıcı</h3><p>{engine ? (engine.ollama?.available ? `${engine.ollama.models.length} model bulundu · ${engine.platform}` : `Servis bağlı · Ollama bekleniyor · ${engine.platform}`) : 'Yerel API kapalı · bilgisayarına bağlanmadı'}</p><button className="inline-link" onClick={() => onNavigate('settings')}>Bağlantı ayrıntılarını gör <ArrowRight size={13} /></button></div>
      <div className="status-card"><div className="status-card-heading"><span className="status-icon teal"><Database size={17} /></span><span className="subtle-label">HAZIR</span></div><h3>Veri setleri</h3><p>İlk veri setini eklediğinde burada görünecek</p><button className="inline-link" onClick={() => onToast('Veri seti içe aktarma, yerel motor bağlantısından sonra eklenecek.')}>Nasıl çalışır? <ArrowRight size={13} /></button></div>
      <div className="status-card"><div className="status-card-heading"><span className="status-icon amber"><Activity size={17} /></span><span className="subtle-label">GEÇMİŞ</span></div><h3>Son deneyler</h3><p>Henüz tamamlanmış deney yok</p><button className="inline-link" onClick={() => onNavigate('training')}>Eğitim alanına git <ArrowRight size={13} /></button></div>
    </div>
    <div className="bottom-note"><ShieldCheck size={15} /><span><b>Yerel öncelikli.</b> Panel yerel motorun durumunu kontrol eder. Bir model yanıtı için ayrıca Ollama kurulu olmalı ve model bilgisayara indirilmelidir.</span><button onClick={() => onNavigate('settings')}>Teknik notlar</button></div>
  </>;
}

function LibraryPage({ query, setQuery, category, setCategory, models: visibleModels, installedModels, onNavigate, onToast }) {
  const [expandedModel, setExpandedModel] = useState('');
  const categories = ['Tümü', 'Metin', 'Görüntü', 'Ses', 'Video', 'Veri'];
  return <><PageHeading eyebrow="KEŞFET" title="Model kütüphanesi" description="Görevine uygun açık kaynak modelleri ve işlem şablonlarını bul." action={<button className="button button-primary" onClick={() => onToast('Model ekleme; lisans ve kaynak doğrulama adımıyla birlikte sonraki aşamada yapılacak.')}><Plus size={16} /> Model öner</button>} />
    <div className="library-toolbar"><label className="search-box"><Search size={16} /><input id="library-search" type="search" aria-label="Model ara" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Model, görev veya sağlayıcı ara... (⌘K)" /><kbd aria-hidden="true">⌘ K</kbd></label><button className="button button-secondary filter-button"><ListFilter size={15} /> Filtreler</button></div>
    <div className="filter-tabs">{categories.map((item) => <button className={category === item ? 'selected' : ''} key={item} onClick={() => setCategory(item)}>{item}{item === 'Tümü' && <span>{models.length}</span>}</button>)}</div>
    <div className="installed-models"><div className="installed-heading"><div><h2>Bilgisayarında kurulu modeller</h2><p>Bu liste yerel Ollama kurulumundan canlı alınır.</p></div><span className={`runtime-badge ${installedModels.length ? 'runtime-on' : ''}`}><i />{installedModels.length ? `${installedModels.length} hazır` : 'Model bulunamadı'}</span></div>{installedModels.length ? <div className="installed-list">{installedModels.map((model) => <div className="installed-item" key={model.name}><span className="model-icon violet"><MessageSquareText size={17}/></span><div><b>{model.name}</b><small>{[model.parameter_size, model.quantization, model.family].filter(Boolean).join(' · ') || 'Yerel Ollama modeli'}</small></div><span className="installed-size">{model.size_bytes ? `${(model.size_bytes / (1024 ** 3)).toFixed(1)} GB` : ''}</span><button className="button button-secondary small-button" onClick={() => onNavigate('chat')}>Sohbeti aç <ArrowRight size={13}/></button></div>)}</div> : <div className="ollama-empty"><div><Cpu size={16}/></div><p><b>Henüz yerel model görünmüyor.</b> Ollama'yı kurup bir model indirdikten sonra burada listelenecek.</p><code>ollama pull qwen2.5:0.5b</code></div>}</div>
    <div className="catalog-info"><span>{visibleModels.length} katalog örneği</span><span><i className="demo-dot" /> Katalog örnek veriler içeriyor</span></div>
    <div className="model-grid">{visibleModels.map((model) => { const Icon = model.icon; return <article className="model-card" key={model.name}><div className="model-card-top"><span className={`model-icon ${model.color}`}><Icon size={18} /></span><button className="more-button" onClick={() => setExpandedModel(expandedModel === model.name ? '' : model.name)} aria-label="Model ayrıntıları" aria-expanded={expandedModel === model.name}><MoreHorizontal size={19} /></button></div><div className="model-badge">{model.badge}</div><h3>{model.name}</h3><p>{model.task}</p><div className="model-meta"><span>{model.provider}</span><span>{model.size}</span></div><span className="model-actions"><button className="model-open" onClick={() => model.category === 'Metin' ? onNavigate('chat') : model.name === 'Qwen2.5-VL 3B' ? onNavigate('vision') : model.category === 'Veri' ? onNavigate('training') : model.category === 'Video' ? onNavigate('live') : setExpandedModel(expandedModel === model.name ? '' : model.name)}>{model.category === 'Metin' ? 'Yerel sohbeti aç' : model.name === 'Qwen2.5-VL 3B' ? 'Görüntü analizini aç' : model.category === 'Veri' ? 'Eğitim alanını aç' : model.category === 'Video' ? 'Canlı medyayı aç' : 'Ayrıntıları gör'} <ArrowRight size={14} /></button><button className="model-open model-open-ghost" onClick={() => setExpandedModel(expandedModel === model.name ? '' : model.name)} aria-expanded={expandedModel === model.name}>{expandedModel === model.name ? 'Kaydı gizle' : 'Kayıt defteri'}</button></span>{expandedModel === model.name && <div className="model-registry"><div><span>LİSANS</span>{model.licenseUrl ? <a href={model.licenseUrl} target="_blank" rel="noreferrer">{model.license} ↗</a> : <b>{model.license}</b>}</div><div><span>KAYNAK</span>{model.source ? <a href={model.source} target="_blank" rel="noreferrer">{model.sourceLabel} ↗</a> : <b>{model.sourceLabel}</b>}</div><div><span>DONANIM / NOT</span><p>{model.hardware}</p></div>{model.install && <div><span>KURULUM</span><span className="registry-install"><code>{model.install}</code><CopyButton text={model.install} label="Kopyala" /></span></div>}<small>Kod lisansı ile model ağırlıklarının lisansı farklı olabilir; ticari kullanım öncesi kaynağından doğrula.</small></div>}</article>; })}</div>
    <div className="license-note"><ShieldCheck size={16} /><div><b>Her modelin lisansını ayrı kontrol et.</b><span>Kod lisansı, model ağırlıklarının lisansıyla aynı olmayabilir. Kataloğa kaynak ve kullanım koşullarını ekleyeceğiz.</span></div></div>
  </>;
}

function QuickPage({ task, setTask, step, setStep, onToast, engine, onNavigate }) {
  const steps = ['Görev', 'Veri', 'Model', 'Kontrol'];
  const installed = engine?.ollama?.models ?? [];
  const visionModels = installed.filter((model) => /vision|llava|qwen.*vl|gemma3|minicpm.?v|moondream/i.test(`${model.name} ${model.family ?? ''}`));
  const route = task === 'Metin' ? 'chat' : task === 'Görüntü' ? 'vision' : task === 'Eğitim' ? 'training' : '';
  const routeLabel = task === 'Metin' ? 'Yerel Sohbeti aç' : task === 'Görüntü' ? 'Görüntü Analizini aç' : task === 'Eğitim' ? 'Eğitim alanını aç' : '';
  const relevantModels = task === 'Görüntü' ? visionModels : installed;
  const dataHint = task === 'Metin' ? 'Metin görevinde veri, sohbet ekranında yazacağın mesajdır; ayrı dosya gerekmez.'
    : task === 'Görüntü' ? 'Görüntü görevinde veriyi analiz ekranında seçecek, sürükleyip bırakacak veya yapıştıracaksın (en fazla 10 MB).'
    : task === 'Eğitim' ? 'Eğitim görevinde veri seti içe aktarma sonraki modülde açılacak; şimdilik eğitim alanını inceleyebilirsin.'
    : task === 'Ses' || task === 'Video' ? 'Bu görev türü için yerel araç henüz hazır değil; hazır olduğunda buradan yönlendirileceksin.'
    : 'Önce bir görev seç.';
  const goRoute = () => { if (route) onNavigate(route); else onToast('Bu görev türü için yerel araç henüz hazır değil.'); };
  return <><PageHeading eyebrow="HIZLI İŞLEM" title="Yeni bir çalışma oluştur" description="Görevini seç; sihirbaz seni doğru yerel araca ve kurulu modellerine götürür." />
    <div className="wizard-card"><div className="wizard-progress">{steps.map((label, index) => <div className={`wizard-step ${step === index + 1 ? 'current' : ''} ${step > index + 1 ? 'done' : ''}`} key={label}><span>{step > index + 1 ? <Check size={14} /> : index + 1}</span><small>{label}</small>{index < steps.length - 1 && <i />}</div>)}</div>
      {step === 1 && <div className="wizard-body"><div className="wizard-title"><div className="eyebrow">ADIM 1 / 4</div><h2>Hangi görev üzerinde çalışacağız?</h2><p>Seçimine göre sonraki adımları sana göre düzenleyeceğiz.</p></div><div className="wizard-options">{taskTiles.map((tile) => { const Icon = tile.icon; return <button key={tile.category} className={`wizard-option ${task === tile.category ? 'chosen' : ''}`} onClick={() => setTask(tile.category)}><span className={`task-icon ${tile.tone}`}><Icon size={19} /></span><span><b>{tile.title}</b><small>{tile.detail}</small></span><span className="radio-dot" /></button>; })}</div></div>}
      {step === 2 && <div className="wizard-body"><div className="wizard-title"><div className="eyebrow">ADIM 2 / 4</div><h2>Verini nasıl ekleyeceksin?</h2><p>{dataHint}</p></div><div className="dropzone"><span className="drop-icon"><HardDrive size={21} /></span><b>{task || 'Görev'} için veri</b><span>{dataHint}</span>{route ? <button className="button button-secondary" onClick={goRoute}><FolderOpen size={15} /> Veriyi ilgili araçta ekle</button> : <button className="button button-secondary" onClick={() => onToast('Bu görev türü için veri aracı henüz hazır değil; hiçbir dosyan okunmaz.')}><FolderOpen size={15} /> Henüz hazır değil</button>}</div></div>}
      {step === 3 && <div className="wizard-body"><div className="wizard-title"><div className="eyebrow">ADIM 3 / 4</div><h2>Başlangıç modeli</h2><p>{task || 'Seçtiğin'} görevi için bilgisayarında kurulu modeller:</p></div>{relevantModels.length ? <div className="installed-list">{relevantModels.map((model) => <div className="installed-item" key={model.name}><span className="model-icon violet"><Sparkles size={17}/></span><div><b>{model.name}</b><small>{[model.parameter_size, model.quantization, model.family].filter(Boolean).join(' · ') || 'Yerel Ollama modeli'}</small></div>{route && <button className="button button-secondary small-button" onClick={goRoute}>{routeLabel} <ArrowRight size={13}/></button>}</div>)}</div> : <div className="recommended-model"><span className="model-icon violet"><Sparkles size={18} /></span><div><b>{engine ? 'Kurulu uygun model bulunamadı' : 'Yerel motor bağlı değil'}</b><span>{task === 'Görüntü' ? 'Görsel model için: ollama pull qwen2.5vl:3b' : 'Küçük bir model için: ollama pull qwen2.5:0.5b'}</span></div>{task === 'Görüntü' ? <CopyButton text="ollama pull qwen2.5vl:3b" label="Komutu kopyala" /> : <CopyButton text="ollama pull qwen2.5:0.5b" label="Komutu kopyala" />}</div>}<div className="empty-hint"><Cpu size={16} /> {engine ? (engine.ollama?.available ? `${installed.length} yerel model bulundu.` : 'API hazır; Ollama modeli bekleniyor.') : 'Yerel çalıştırıcı şu anda bağlı değil.'}</div></div>}
      {step === 4 && <div className="wizard-body"><div className="wizard-title"><div className="eyebrow">ADIM 4 / 4</div><h2>Çalışma özeti</h2><p>Başlatınca ilgili yerel araca geçeceksin; model orada, onayından sonra çalışır.</p></div><div className="summary-list"><div><span>Görev</span><b>{task || 'Seçilmedi'}</b></div><div><span>Veri</span><b>{task === 'Metin' ? 'Sohbet mesajı' : task === 'Görüntü' ? 'İlgili araçta görsel' : task === 'Eğitim' ? 'Veri seti (sonraki modül)' : 'Henüz yok'}</b></div><div><span>Model</span><b>{relevantModels[0]?.name || 'Kurulu model yok'}</b></div><div><span>Çalıştırma</span><b>{engine ? (engine.ollama?.available ? 'Yerel (Ollama hazır)' : 'Yerel API hazır, Ollama bekleniyor') : 'Yerel motor bekleniyor'}</b></div></div><div className="empty-hint"><ShieldCheck size={16} /> Onayın olmadan dosya işlenmez veya model başlatılmaz.</div></div>}
      <div className="wizard-footer"><button className="button button-secondary" disabled={step === 1} onClick={() => setStep(Math.max(step - 1, 1))}><ArrowLeft size={15} /> Geri</button><span>Adım {step} / 4</span>{step < 4 ? <button className="button button-primary" onClick={() => { if (step === 1 && !task) { onToast('Lütfen önce bir görev seç.'); return; } setStep(step + 1); }}>Devam et <ArrowRight size={15} /></button> : <button className="button button-primary" onClick={goRoute} disabled={!route}><Zap size={15} /> {route ? routeLabel : 'Araç henüz hazır değil'}</button>}</div>
    </div>
  </>;
}

function ChatPage({ engine }) {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(() => { try { return localStorage.getItem('derinlik-chat-model') || ''; } catch { return ''; } });
  const [messages, setMessages] = useState(() => { try { const raw = JSON.parse(localStorage.getItem('derinlik-chat-v1') || '[]'); return Array.isArray(raw) ? raw.filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content) : []; } catch { return []; } });
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const abortControllerRef = useRef(null);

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

  useEffect(() => { try { localStorage.setItem('derinlik-chat-v1', JSON.stringify(messages.filter((m) => m.content && !m.streaming).slice(-50))); } catch { /* depolama dolu/kapali olabilir */ } }, [messages]);
  useEffect(() => { try { if (selectedModel) localStorage.setItem('derinlik-chat-model', selectedModel); } catch { /* yoksay */ } }, [selectedModel]);

  const stop = () => { abortControllerRef.current?.abort(); };
  const newChat = () => { stop(); setMessages([]); setError(''); try { localStorage.removeItem('derinlik-chat-v1'); } catch { /* yoksay */ } };

  const send = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    if (!selectedModel) {
      setError('Henüz yerel model yok. Ayarlardaki kurulum adımlarını takip edip modeli indirdikten sonra yeniden dene.');
      return;
    }
    const history = messages.filter((m) => m.content).map((m) => ({ role: m.role, content: m.content }));
    setError('');
    setDraft('');
    setMessages((items) => [...items, { role: 'user', content }, { role: 'assistant', content: '', model: selectedModel, streaming: true }]);
    setBusy(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;
    let received = '';
    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: selectedModel, message: content, history }),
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
      <div className="chat-messages">{messages.length === 0 ? <div className="chat-empty"><div className="empty-illustration"><MessageSquareText size={24}/></div><h2>Yerel modelinle konuş</h2><p>Mesajların bu uygulamadaki yerel motor üzerinden Ollama'ya iletilir. Konuşma bağlamı için önceki mesajlar da birlikte gönderilir.</p>{!models.length && <div className="chat-setup"><b>{engine?.ollama?.available ? 'Ollama çalışıyor ancak yüklü model bulunamadı.' : 'Ollama veya model henüz hazır değil.'}</b><span>Bilgisayarında Ollama kurduktan sonra terminalde çalıştır:</span><code>ollama pull qwen2.5:0.5b</code><small>Model indirildikten sonra bu ekranı yenile.</small></div>}<div className="prompt-suggestions">{['Kendini kısaca tanıt.', 'Derin öğrenme nedir?', 'Bir öğrenme planı öner.'].map((prompt) => <button key={prompt} onClick={() => setDraft(prompt)}>{prompt}<ArrowRight size={13}/></button>)}</div></div> : <div className="message-list" aria-live="polite">{messages.map((item, index) => <div className={`chat-message ${item.role}`} key={`${index}-${item.role}`}><span className="message-avatar">{item.role === 'user' ? 'K' : <Sparkles size={14}/>}</span><div className="message-body"><div className="message-label">{item.role === 'user' ? 'Sen' : item.model || selectedModel}{item.role === 'assistant' && item.content && <CopyButton text={item.content} />}</div><p>{item.content}{item.streaming && !item.content ? <span className="thinking"><i/><i/><i/> Model yanıt hazırlıyor…</span> : null}{item.streaming && item.content ? <span className="stream-caret" aria-hidden="true">▍</span> : null}</p>{(item.tokens || item.durationNs || item.stopped) ? <small>{[item.tokens ? `${item.tokens} çıktı tokenı` : '', item.durationNs ? `${(item.durationNs / 1e9).toFixed(1)} sn` : '', item.stopped ? 'durduruldu' : ''].filter(Boolean).join(' · ')}</small> : null}</div></div>)}</div>}</div>
      <form className="chat-composer" onSubmit={send}><textarea aria-label="Mesajın" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form.requestSubmit(); } }} placeholder={models.length ? 'Mesajını yaz… (Enter ile gönder, Shift + Enter ile alt satır)' : 'Önce bir yerel model yükle…'} rows={2} maxLength={8000} /><div className="composer-footer"><span><LockKeyhole size={13}/> Yerel motor · geçmiş bu tarayıcıda saklanır</span>{busy ? <button type="button" className="button button-secondary" onClick={stop}><Square size={13}/> Durdur</button> : <button className="button button-primary" disabled={!draft.trim()}><span>Gönder</span><ArrowRight size={14}/></button>}</div></form>
      {error && <div className="chat-error"><CircleHelp size={15}/><span>{error}</span><button onClick={() => setError('')} aria-label="Uyarıyı kapat"><X size={14}/></button></div>}
      <div className="chat-disclaimer"><ShieldCheck size={14}/> Model yanıtları yerel modelin çıktısıdır; doğruluğunu kontrol et. Kullandığın modelin lisansını ayrıca incele.</div>
    </div>
  </>;
}

function VisionPage({ engine }) {
  const [installedModels, setInstalledModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [imageData, setImageData] = useState('');
  const [prompt, setPrompt] = useState('Bu görüntüde neler var? Önemli ayrıntıları açıkla.');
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
      if (!response.ok) throw new Error(data.error || 'Model listesi alınamadı.');
      const allModels = data.models ?? [];
      setInstalledModels(allModels);
      const visionModels = allModels.filter((model) => /vision|llava|qwen.*vl|gemma3|minicpm.?v|moondream/i.test(`${model.name} ${model.family ?? ''}`));
      setSelectedModel((current) => visionModels.some((model) => model.name === current) ? current : visionModels[0]?.name ?? '');
    } catch (requestError) {
      setError(requestError.message || 'Yerel model listesine ulaşılamadı.');
    } finally {
      setLoadingModels(false);
    }
  };

  useEffect(() => { refreshModels(); }, []);

  const handleFile = (selected) => {
    if (!selected) return;
    setAnswer(''); setMeta(null); setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setFile(null); setPreview(''); setImageData('');
      setError('JPEG, PNG veya WebP türünde bir görsel seç.');
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setFile(null); setPreview(''); setImageData('');
      setError('Görsel boyutu 10 MB sınırını aşıyor.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      setFile(selected);
      setPreview(dataUrl);
      setImageData(dataUrl.split(',')[1] ?? '');
    };
    reader.onerror = () => setError('Görsel okunamadı. Başka bir dosya dene.');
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
    if (!imageData || !file) { setError('Önce analiz etmek istediğin görseli seç.'); return; }
    if (!selectedModel) { setError('Kurulu bir görsel modeli bulunamadı. Kurulum komutunu çalıştırıp listeyi yenile.'); return; }
    if (!prompt.trim()) { setError('Görsel hakkında bir soru yaz.'); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: selectedModel, prompt: prompt.trim(), image: imageData, mime_type: file.type }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Görsel analizi tamamlanamadı.');
      setAnswer(data.content); setMeta({ model: data.model, tokens: data.completion_tokens, promptTokens: data.prompt_tokens, durationNs: data.total_duration_ns });
      addResult({ type: 'vision', prompt: prompt.trim(), content: data.content, model: data.model, tokens: data.completion_tokens, durationNs: data.total_duration_ns, fileName: file.name });
    } catch (requestError) {
      setError(requestError.message || 'Yerel görsel model yanıt vermedi.');
    } finally {
      setBusy(false);
    }
  };

  const visionModels = installedModels.filter((model) => /vision|llava|qwen.*vl|gemma3|minicpm.?v|moondream/i.test(`${model.name} ${model.family ?? ''}`));
  return <><PageHeading eyebrow="YEREL GÖRÜNTÜ İŞLEME" title="Görüntü analizi" description="Bir görsel seç, yerel çok modlu modeline soru sor. Dosya internete yüklenmez." action={<span className={`runtime-badge ${visionModels.length ? 'runtime-on' : ''}`}><i />{visionModels.length ? `${visionModels.length} görsel model` : 'Görsel model bekleniyor'}</span>} />
    <div className="vision-layout" onPaste={onPaste}><form className="vision-input-panel" onSubmit={analyze}><div className="vision-panel-heading"><div><b>Girdi</b><small>Görsel ve talimat</small></div><span className="privacy-mini"><LockKeyhole size={12}/> Yerel</span></div>
      <label className={`image-drop ${preview ? 'has-image' : ''} ${dragging ? 'dragging' : ''}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseFile} />
        {preview ? <><img src={preview} alt="Analiz için seçilen görsel"/><span className="image-overlay"><FileImage size={14}/> Görseli değiştir</span></> : <span className="drop-content"><span className="drop-icon"><FileImage size={22}/></span><b>{dragging ? 'Görseli buraya bırak' : 'Görsel seç, sürükle-bırak veya yapıştır (Ctrl+V)'}</b><small>JPEG · PNG · WebP · en fazla 10 MB</small><span className="button button-secondary small-button"><FolderOpen size={14}/> Bilgisayardan seç</span></span>}
      </label>
      {file && <div className="selected-file"><FileImage size={14}/><span>{file.name}</span><small>{(file.size / (1024 * 1024)).toFixed(2)} MB</small></div>}
      <label className="vision-label" htmlFor="vision-prompt">NE ÖĞRENMEK İSTİYORSUN?</label><textarea id="vision-prompt" className="vision-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={4} maxLength={4000} placeholder="Örneğin: Görseldeki nesneleri say ve renklerini belirt." /><div className="prompt-chips" role="group" aria-label="Hazır sorular">{['Bu görüntüde neler var? Önemli ayrıntıları açıkla.', 'Görseldeki nesneleri say ve renklerini belirt.', 'Görseldeki yazıları aynen aktar.', 'Bu görseli erişilebilirlik için kısa ve net betimle.', 'Görselde dikkat çeken bir sorun veya anormallik var mı?'].map((sample) => <button type="button" key={sample} className={prompt === sample ? 'selected' : ''} onClick={() => setPrompt(sample)}>{sample}</button>)}</div>
      <div className="vision-model-row"><label htmlFor="vision-model">YEREL MODEL</label><button type="button" className="refresh-models" onClick={refreshModels} disabled={loadingModels}><Activity size={13}/>{loadingModels ? 'Yenileniyor' : 'Yenile'}</button></div>
      <select id="vision-model" className="vision-model-select" value={selectedModel} onChange={(event) => setSelectedModel(event.target.value)} disabled={!visionModels.length}><option value="">Görsel model seç</option>{visionModels.map((model) => <option key={model.name} value={model.name}>{model.name}{model.parameter_size ? ` · ${model.parameter_size}` : ''}</option>)}</select>
      <button className="button button-primary vision-submit" disabled={busy || !file || !selectedModel}><Sparkles size={15}/>{busy ? 'Görsel inceleniyor…' : 'Yerel analiz başlat'}<ArrowRight size={14}/></button>
      <div className="vision-local-note"><ShieldCheck size={14}/><span>Görsel, tarayıcı belleğinden yerel API'ye gönderilir. Sunucuya veya GitHub'a kaydedilmez.</span></div>
    </form>
    <section className="vision-result-panel"><div className="vision-panel-heading"><div><b>Analiz sonucu</b><small>Model yanıtı ve işlem durumu</small></div>{answer && <span className="runtime-badge runtime-on"><i/>Tamamlandı</span>}</div>
      {answer ? <div className="vision-answer"><div className="answer-model"><span className="model-icon violet"><Sparkles size={16}/></span><span><b>{selectedModel}</b><small>Yerel model yanıtı</small></span><span className="answer-copy"><CopyButton text={answer} label="Yanıtı kopyala" /></span></div><p>{answer}</p>{meta && <div className="vision-meta">{[meta.tokens ? `${meta.tokens} çıktı tokenı` : '', meta.promptTokens ? `${meta.promptTokens} girdi tokenı` : '', meta.durationNs ? `${(meta.durationNs / 1e9).toFixed(1)} sn` : '', file ? `${file.name} · ${(file.size / (1024 * 1024)).toFixed(2)} MB` : ''].filter(Boolean).join(' · ')}</div>}</div> : <div className="vision-result-empty"><div className="empty-illustration"><FileImage size={24}/></div><h2>Analiz sonucu burada</h2><p>Görseli seçip bir soru yaz. Sonuç, yerel görsel modeli çalıştırıldığında burada görünecek.</p>{!visionModels.length && <div className="vision-setup"><b>Ollama'da kurulu görsel modeli bulunamadı.</b><span>Ollama çalışırken terminalde şu komutu çalıştır:</span><code>ollama pull qwen2.5vl:3b</code><small>İndirme tamamlanınca <button type="button" onClick={refreshModels}>model listesini yenile</button>.</small></div>}</div>}
      {busy && <div className="vision-loading"><span className="loading-orb"><Sparkles size={17}/></span><b>Model görseli inceliyor…</b><small>İlk çalıştırma model boyutuna ve donanıma göre zaman alabilir.</small></div>}
      {error && <div className="chat-error"><CircleHelp size={15}/><span>{error}</span><button onClick={() => setError('')} aria-label="Uyarıyı kapat"><X size={14}/></button></div>}
      <div className="vision-safety"><ShieldCheck size={14}/><span>Sonuçlar model tahminidir. Kritik kararlar için çıktıyı ayrıca doğrula.</span></div>
    </section></div>
  </>;
}

function StudioPage({ onToast }) {
  return <><PageHeading eyebrow="GELİŞMİŞ ÇALIŞMA ALANI" title="AI Stüdyosu" description="Veri, model ve değerlendirme adımlarını bir iş akışına dönüştür." action={<button className="button button-primary" onClick={() => onToast('İş akışı kaydetme, yerel motor bağlantısından sonra eklenecek.')}><Plus size={16} /> Yeni akış</button>} />
    <div className="studio-layout"><aside className="node-palette"><div className="panel-label">BİLEŞENLER</div><p>Akışa eklemek için bir blok seç</p>{[{ icon: Database, label: 'Veri kaynağı' }, { icon: Layers3, label: 'Ön işleme' }, { icon: Sparkles, label: 'Model' }, { icon: BarChart3, label: 'Değerlendirme' }, { icon: FileImage, label: 'Çıktı' }].map(({ icon: Icon, label }) => <button key={label} onClick={() => onToast(`${label} bloğu; iş akışı editörü tamamlandığında eklenebilir.`)}><Icon size={16} />{label}<Plus size={14} /></button>)}</aside><div className="canvas"><div className="canvas-toolbar"><span><span className="tiny-dot" /> Taslak akış</span><button onClick={() => onToast('Akış çalıştırmak için önce yerel motoru bağlamalısın.')}><Zap size={14} /> Çalıştır</button></div><div className="canvas-grid"><div className="flow-node"><span className="node-icon teal"><Database size={16} /></span><div><b>Veri kaynağı</b><small>Veri seti seçilmedi</small></div><span className="node-port" /></div><div className="flow-wire" /><div className="flow-node"><span className="node-icon violet"><Sparkles size={16} /></span><div><b>Model</b><small>Bir model seç</small></div><span className="node-port" /></div><div className="flow-wire" /><div className="flow-node"><span className="node-icon amber"><BarChart3 size={16} /></span><div><b>Değerlendirme</b><small>Metrik belirlenmedi</small></div></div><button className="canvas-add" onClick={() => onToast('Yeni blok ekleme yakında kullanılabilir.')}><Plus size={17} /></button></div><div className="canvas-empty"><Blocks size={18} /> Burası deney akışının görsel taslağıdır. Henüz çalıştırılabilir değildir.</div></div></div>
  </>;
}

function LivePage({ onToast }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [prompt, setPrompt] = useState('Bu karede neler var? Önemli ayrıntıları açıkla.');
  const [captured, setCaptured] = useState('');
  const [answer, setAnswer] = useState('');
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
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

  const startCamera = async () => {
    setError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Bu tarayıcı kamera erişimini desteklemiyor.');
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setCameraOn(true);
    } catch (err) {
      setError(err.name === 'NotAllowedError' ? 'Kamera izni verilmedi. Tarayıcı adres çubuğundaki kamera simgesinden izin verip tekrar dene.' : (err.message || 'Kamera açılamadı.'));
    }
  };
  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  };

  const captureAndAnalyze = async () => {
    setError(''); setAnswer(''); setMeta(null);
    const video = videoRef.current;
    if (!cameraOn || !video?.videoWidth) { setError('Önce kamerayı başlat.'); return; }
    if (!selectedModel) { setError('Kurulu bir görsel modeli bulunamadı (ör. ollama pull qwen2.5vl:3b).'); return; }
    if (!prompt.trim()) { setError('Kare hakkında bir soru yaz.'); return; }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCaptured(dataUrl);
    setBusy(true);
    try {
      const response = await fetch('/api/vision', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: selectedModel, prompt: prompt.trim(), image: dataUrl.split(',')[1] ?? '', mime_type: 'image/jpeg' }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Görsel analizi tamamlanamadı.');
      setAnswer(data.content);
      setMeta({ tokens: data.completion_tokens, durationNs: data.total_duration_ns });
      addResult({ type: 'vision', prompt: prompt.trim(), content: data.content, model: data.model, tokens: data.completion_tokens, durationNs: data.total_duration_ns, fileName: 'canli-kare.jpg' });
    } catch (err) { setError(err.message || 'Yerel görsel model yanıt vermedi.'); }
    finally { setBusy(false); }
  };

  return <><PageHeading eyebrow="CANLI MEDYA" title="Video ve kamera stüdyosu" description="Kamerandan tek kare yakala, yerel görsel modeline sor. Kareler diske yazılmaz; yalnızca analiz için yerel motora gönderilir." action={<span className={`runtime-badge ${cameraOn ? 'runtime-on' : ''}`}><i />{cameraOn ? 'Kamera açık' : 'Kamera kapalı'}</span>} />
    <div className="live-layout"><div className="video-preview"><div className="preview-top"><span><span className={`status-dot ${cameraOn ? 'online' : ''}`} /> {cameraOn ? 'CANLI' : 'ÖNİZLEME'}</span><span className="preview-actions">{cameraOn ? <button className="button button-secondary small-button" onClick={stopCamera}>Kamerayı kapat</button> : <button className="button button-primary small-button" onClick={startCamera}><Video size={14}/> Kamerayı başlat</button>}</span></div>
      <div className="live-stage">{cameraOn ? <video ref={videoRef} autoPlay playsInline muted className="live-video" aria-label="Kamera önizlemesi" /> : <div className="preview-center"><div className="video-placeholder-icon"><Video size={26} /></div><h3>Kamera kapalı</h3><p>Başlattığında tarayıcı senden açık kamera izni ister. Görüntü yalnızca bu cihazda önizlenir.</p><button className="button button-secondary" onClick={startCamera}><Plus size={15} /> Kamerayı başlat</button></div>}</div>
      <div className="preview-bottom"><span><Monitor size={14} /> {captured ? 'Son kare yakalandı · JPEG' : 'Çıkış: kamera karesi'}</span>{captured && <img src={captured} alt="Yakalanan kare" className="captured-thumb" />}</div></div>
      <div className="pipeline-panel"><div className="panel-title"><div><b>Canlı analiz</b><small>Kare yakala ve modele sor</small></div><span className={`runtime-badge ${visionModels.length ? 'runtime-on' : ''}`}><i />{visionModels.length ? `${visionModels.length} görsel model` : 'Model yok'}</span></div>
        <label className="vision-label" htmlFor="live-prompt">KARE HAKKINDA SORU</label><textarea id="live-prompt" className="vision-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} maxLength={4000} />
        <label className="vision-label" htmlFor="live-model">YEREL GÖRSEL MODEL</label><select id="live-model" className="vision-model-select" value={selectedModel} onChange={(e) => setSelectedModel(e.target.value)} disabled={!visionModels.length}><option value="">Görsel model seç</option>{visionModels.map((model) => <option key={model.name} value={model.name}>{model.name}</option>)}</select>
        {!visionModels.length && <div className="vision-setup live-setup"><b>Ollama'da kurulu görsel modeli bulunamadı.</b><code>ollama pull qwen2.5vl:3b</code><CopyButton text="ollama pull qwen2.5vl:3b" label="Komutu kopyala" /></div>}
        <button className="button button-primary vision-submit" onClick={captureAndAnalyze} disabled={busy || !cameraOn || !selectedModel}><Sparkles size={15}/>{busy ? 'Kare inceleniyor…' : 'Kareyi yakala ve analiz et'}</button>
        {busy && <div className="vision-loading live-loading"><span className="loading-orb"><Sparkles size={17}/></span><b>Model kareyi inceliyor…</b></div>}
        {answer && <div className="vision-answer live-answer"><div className="answer-model"><span className="model-icon violet"><Sparkles size={16}/></span><span><b>{selectedModel}</b><small>Canlı kare yanıtı{meta?.tokens ? ` · ${meta.tokens} token` : ''}{meta?.durationNs ? ` · ${(meta.durationNs / 1e9).toFixed(1)} sn` : ''}</small></span><span className="answer-copy"><CopyButton text={answer} /></span></div><p>{answer}</p></div>}
        {error && <div className="chat-error"><CircleHelp size={15}/><span>{error}</span><button onClick={() => setError('')} aria-label="Uyarıyı kapat"><X size={14}/></button></div>}
        <div className="privacy-callout"><ShieldCheck size={15}/><span>Kamera yalnızca izninle açılır, sekmeden ayrıldığında kapatılır. Yakalanan kare diske yazılmaz; analiz sonucu Sonuçlar'a kaydedilir.</span></div>
      </div></div>
  </>;
}

function ScanIcon({ size = 16 }) { return <span className="scan-glyph" style={{ width: size, height: size }} />; }

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell); cell = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  if (rows.length < 2) throw new Error('CSV en az bir başlık ve bir veri satırı içermeli.');
  const headers = rows[0].map((h, i) => h.trim() || `sutun_${i + 1}`);
  return rows.slice(1).map((cells) => Object.fromEntries(headers.map((h, i) => [h, (cells[i] ?? '').trim()])));
}

const SAMPLE_CSV = `calisma_saati,devamsizlik,onceki_not,sinav_notu,gecti
2,4,55,48,0
5,1,72,78,1
8,0,85,92,1
3,3,60,57,0
7,1,78,84,1
4,2,66,63,0
9,0,90,96,1
1,5,45,38,0
6,1,74,81,1
5,2,69,71,1
3,4,58,52,0
8,1,83,89,1
4,3,64,60,0
7,0,80,87,1
2,5,50,44,0
6,2,71,76,1
9,1,88,93,1
3,2,62,59,0
5,1,70,74,1
4,4,61,55,0
7,2,77,82,1
8,0,86,90,1
2,3,54,47,0
6,1,75,80,1
5,3,67,66,0
9,0,91,97,1
1,4,48,41,0
7,1,79,85,1
4,2,65,62,0
8,1,84,88,1`;

function TrainingPage({ onQuick }) {
  const [fileName, setFileName] = useState('');
  const [data, setData] = useState([]);
  const [target, setTarget] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const columns = data.length ? Object.keys(data[0]) : [];
  const numericColumns = columns.filter((col) => data.some((r) => r[col] !== '' && !Number.isNaN(Number(r[col]))) && data.filter((r) => r[col] !== '').every((r) => !Number.isNaN(Number(r[col]))));
  const targetNumeric = target && numericColumns.includes(target);
  const targetValues = target ? data.map((r) => r[target]).filter((v) => v !== '') : [];
  const uniqueTargets = [...new Set(targetValues)];
  const taskType = !target ? '' : (targetNumeric && uniqueTargets.length > 10 ? 'Regresyon' : 'Sınıflandırma');

  const loadText = (text, name) => {
    try {
      const parsed = parseCsv(text);
      if (parsed.length > 5000) throw new Error('Tarayıcı deneyi için en fazla 5.000 satır destekleniyor.');
      setData(parsed); setFileName(name); setResult(null); setError('');
      const cols = Object.keys(parsed[0]);
      setTarget(cols[cols.length - 1] || '');
    } catch (err) { setError(err.message || 'CSV okunamadı.'); setData([]); setFileName(''); }
  };
  const chooseFile = (event) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    if (!/\.csv$/i.test(selected.name) && selected.type !== 'text/csv') { setError('Lütfen bir .csv dosyası seç.'); return; }
    if (selected.size > 5 * 1024 * 1024) { setError('CSV boyutu 5 MB sınırını aşıyor.'); return; }
    const reader = new FileReader();
    reader.onload = () => loadText(String(reader.result ?? ''), selected.name);
    reader.onerror = () => setError('Dosya okunamadı.');
    reader.readAsText(selected);
  };

  const columnStats = (col) => {
    const values = data.map((r) => r[col]).filter((v) => v !== '');
    const missing = data.length - values.length;
    if (numericColumns.includes(col)) {
      const nums = values.map(Number);
      const mean = nums.reduce((a, b) => a + b, 0) / (nums.length || 1);
      return { missing, text: `min ${Math.min(...nums).toFixed(2)} · maks ${Math.max(...nums).toFixed(2)} · ort ${mean.toFixed(2)}` };
    }
    return { missing, text: `${new Set(values).size} farklı değer` };
  };

  const runExperiment = () => {
    setError(''); setResult(null);
    if (!data.length) { setError('Önce bir veri seti yükle.'); return; }
    if (!target) { setError(' bir hedef sütun seç.'); return; }
    const features = numericColumns.filter((c) => c !== target);
    if (!features.length) { setError('Hedef dışında en az bir sayısal özellik sütunu gerekli.'); return; }
    const usable = data.filter((r) => r[target] !== '' && features.every((f) => r[f] !== '' && !Number.isNaN(Number(r[f]))));
    if (usable.length < 10) { setError('Deney için en az 10 eksiksiz satır gerekli.'); return; }
    setRunning(true);
    window.setTimeout(() => {
      try {
        // Deterministic shuffle (seeded) + 80/20 split
        let seed = 42;
        const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        const shuffled = [...usable];
        for (let i = shuffled.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
        const split = Math.max(1, Math.floor(shuffled.length * 0.8));
        const train = shuffled.slice(0, split); const test = shuffled.slice(split);
        const stats = features.map((f) => { const vs = train.map((r) => Number(r[f])); const mean = vs.reduce((a, b) => a + b, 0) / vs.length; const sd = Math.sqrt(vs.reduce((a, b) => a + (b - mean) ** 2, 0) / vs.length) || 1; return { mean, sd }; });
        const vec = (r) => features.map((f, i) => (Number(r[f]) - stats[i].mean) / stats[i].sd);
        const isRegression = taskType === 'Regresyon';
        const k = Math.min(5, train.length);
        const knnPredict = (r) => {
          const v = vec(r);
          const neighbors = train.map((tr) => ({ d: Math.sqrt(vec(tr).reduce((s, x, i) => s + (x - v[i]) ** 2, 0)), y: tr[target] })).sort((a, b) => a.d - b.d).slice(0, k);
          if (isRegression) return neighbors.reduce((s, n) => s + Number(n.y), 0) / neighbors.length;
          const counts = {};
          neighbors.forEach((n) => { counts[n.y] = (counts[n.y] || 0) + 1; });
          return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        };
        const baselinePredict = () => {
          if (isRegression) return train.reduce((s, r) => s + Number(r[target]), 0) / train.length;
          const counts = {};
          train.forEach((r) => { counts[r[target]] = (counts[r[target]] || 0) + 1; });
          return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        };
        const evaluate = (predict) => {
          const preds = test.map(predict); const actual = test.map((r) => r[target]);
          if (isRegression) {
            const errs = actual.map((y, i) => Number(y) - preds[i]);
            const rmse = Math.sqrt(errs.reduce((s, e) => s + e * e, 0) / errs.length);
            const mae = errs.reduce((s, e) => s + Math.abs(e), 0) / errs.length;
            const mean = actual.reduce((s, y) => s + Number(y), 0) / actual.length;
            const ssTot = actual.reduce((s, y) => s + (Number(y) - mean) ** 2, 0) || 1;
            const r2 = 1 - errs.reduce((s, e) => s + e * e, 0) / ssTot;
            return { primary: `RMSE ${rmse.toFixed(3)}`, detail: `MAE ${mae.toFixed(3)} · R² ${r2.toFixed(3)}` };
          }
          const correct = actual.filter((y, i) => String(y) === String(preds[i])).length;
          return { primary: `Doğruluk ${(100 * correct / actual.length).toFixed(1)}%`, detail: `${correct}/${actual.length} test örneği doğru` };
        };
        const knn = evaluate(knnPredict); const base = evaluate(baselinePredict);
        const summary = { taskType, target, features, train: train.length, test: test.length, knn, base, fileName: fileName || 'örnek veri' };
        setResult(summary);
        addResult({ type: 'training', model: `kNN (k=${k}) · ${taskType}`, prompt: `${summary.fileName} · hedef: ${target} · özellikler: ${features.join(', ')}`, content: `kNN: ${knn.primary} (${knn.detail})\nBaz model: ${base.primary} (${base.detail})\nEğitim: ${train.length} satır · Test: ${test.length} satır · Bölünme: %80/%20 (sabit tohum 42)`, fileName: summary.fileName });
      } catch (err) { setError(err.message || 'Deney çalıştırılamadı.'); }
      finally { setRunning(false); }
    }, 30);
  };

  return <><PageHeading eyebrow="EĞİTİM VE DENEYLER" title="Eğitim alanı" description="CSV veri setini tarayıcında aç, istatistikleri gör ve basit bir kNN deneyi çalıştır. Veri tarayıcıdan çıkmaz." action={<button className="button button-primary" onClick={() => onQuick('Eğitim')}><Plus size={16} /> Eğitim tasarla</button>} />
    <div className="training-layout"><section className="vision-input-panel"><div className="vision-panel-heading"><div><b>Veri seti</b><small>CSV içe aktarma (en fazla 5 MB / 5.000 satır)</small></div><span className="privacy-mini"><LockKeyhole size={12}/> Yerel</span></div>
      <label className="image-drop"><input type="file" accept=".csv,text/csv" onChange={chooseFile} /><span className="drop-content"><span className="drop-icon"><Database size={22}/></span><b>{fileName || 'CSV dosyası seç'}</b><small>Başlık satırı içeren .csv</small><span className="button button-secondary small-button"><FolderOpen size={14}/> Bilgisayardan seç</span></span></label>
      <button type="button" className="button button-secondary vision-submit" onClick={() => loadText(SAMPLE_CSV, 'ornek-sinav.csv')}><Sparkles size={15}/> Örnek veri setiyle dene (30 satır)</button>
      {data.length > 0 && <><div className="summary-list training-summary"><div><span>Satır</span><b>{data.length}</b></div><div><span>Sütun</span><b>{columns.length}</b></div><div><span>Sayısal sütun</span><b>{numericColumns.length}</b></div></div>
      <label className="vision-label" htmlFor="target-col">HEDEF SÜTUN (TAHMİN EDİLECEK)</label><select id="target-col" className="vision-model-select" value={target} onChange={(event) => { setTarget(event.target.value); setResult(null); }}>{columns.map((c) => <option key={c} value={c}>{c}</option>)}</select>
      {taskType && <div className="empty-hint"><BarChart3 size={16}/> Görev türü: <b>{taskType}</b> · {uniqueTargets.length} farklı hedef değer · Özellikler: {numericColumns.filter((c) => c !== target).join(', ') || 'yok'}</div>}
      <button type="button" className="button button-primary vision-submit" onClick={runExperiment} disabled={running || !target}><Zap size={15}/>{running ? 'Deney çalışıyor…' : 'kNN deneyini çalıştır'}</button>
      <div className="vision-local-note"><ShieldCheck size={14}/><span>Deney tamamen tarayıcıda çalışır: %80 eğitim / %20 test, standartlaştırılmış özelliklerle k=5 kNN ve baz model karşılaştırması. Sonuç Sonuçlar ekranına kaydedilir.</span></div></>}
      {error && <div className="chat-error"><CircleHelp size={15}/><span>{error}</span><button onClick={() => setError('')} aria-label="Uyarıyı kapat"><X size={14}/></button></div>}
    </section>
    <section className="vision-result-panel"><div className="vision-panel-heading"><div><b>Veri önizleme ve sonuç</b><small>İstatistikler, ilk satırlar ve metrikler</small></div>{result && <span className="runtime-badge runtime-on"><i/>Tamamlandı</span>}</div>
      {!data.length ? <div className="vision-result-empty"><div className="empty-illustration"><BarChart3 size={24}/></div><h2>Henüz veri seti yok</h2><p>Bir CSV seç veya örnek veri setiyle hemen dene. Eğitim ilerlemesi ve metrikler burada görünecek.</p></div> : <>
      <div className="table-wrap"><table className="data-table"><thead><tr>{columns.map((c) => <th key={c}>{c}{c === target ? ' 🎯' : ''}</th>)}</tr></thead><tbody>{data.slice(0, 8).map((r, i) => <tr key={i}>{columns.map((c) => <td key={c}>{r[c]}</td>)}</tr>)}</tbody></table></div>
      <div className="col-stats">{columns.map((c) => { const s = columnStats(c); return <div key={c} className="col-stat"><b>{c}</b><small>{s.text} · eksik {s.missing}</small></div>; })}</div>
      {result && <div className="vision-answer training-result"><div className="answer-model"><span className="model-icon violet"><BarChart3 size={16}/></span><span><b>{result.taskType} · kNN (k=5)</b><small>{result.fileName} · hedef: {result.target}</small></span><span className="answer-copy"><CopyButton text={`kNN: ${result.knn.primary} (${result.knn.detail}) | Baz: ${result.base.primary} (${result.base.detail})`} /></span></div><div className="metric-grid"><div><span>kNN</span><b>{result.knn.primary}</b><small>{result.knn.detail}</small></div><div><span>Baz model</span><b>{result.base.primary}</b><small>{result.base.detail}</small></div><div><span>Bölünme</span><b>{result.train} / {result.test}</b><small>eğitim / test satırı</small></div></div><p className="result-note">Sonuç Sonuçlar ekranına kaydedildi. Bu basit bir tarayıcı deneyidir; derin öğrenme eğitimi için yerel motor modülü sonraki adımda eklenecek.</p></div>}
      </>}
    </section></div>
    <div className="info-strip"><div><Gauge size={17}/><span><b>Kaynak farkındalığı</b><small>Deney tarayıcıda çalışır; büyük verilerde (5.000+ satır) yerel motor gerekir.</small></span></div><div><Clock3 size={17}/><span><b>Tekrarlanabilir deneyler</b><small>Sabit tohum (42) ve aynı bölünme ile sonuçlar tekrar üretilebilir; deney Sonuçlar'a kaydedilir.</small></span></div></div>
  </>;
}

function OutputsPage({ onNavigate }) {
  const [items, setItems] = useState(readResults);
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState('');
  const visible = items.filter((item) => filter === 'all' || item.type === filter);
  const remove = (id) => { const next = items.filter((item) => item.id !== id); setItems(next); try { localStorage.setItem(RESULTS_KEY, JSON.stringify(next)); } catch { /* yoksay */ } };
  const clearAll = () => { setItems([]); try { localStorage.removeItem(RESULTS_KEY); } catch { /* yoksay */ } };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'derinlik-sonuclar.json'; link.click();
    URL.revokeObjectURL(url);
  };
  return <><PageHeading eyebrow="ÇIKTILAR" title="Sonuçların" description="Tamamlanan sohbet ve görsel analiz sonuçları yalnızca bu tarayıcıda saklanır." action={items.length ? <span className="button-row"><button className="button button-secondary" onClick={exportJson}><FolderOpen size={15}/> JSON dışa aktar</button><button className="button button-secondary" onClick={clearAll}><Trash2 size={15}/> Tümünü temizle</button></span> : undefined} />
    {!items.length ? <><div className="empty-state-card output-empty"><div className="empty-illustration"><FolderOpen size={25}/></div><h2>Henüz kaydedilmiş sonuç yok</h2><p>Bir sohbet yanıtı veya görsel analiz tamamlandığında sonuçlar burada listelenecek.</p><span className="button-row"><button className="button button-primary" onClick={() => onNavigate('chat')}><MessageSquareText size={15}/> Sohbeti aç</button><button className="button button-secondary" onClick={() => onNavigate('vision')}><FileImage size={15}/> Görüntü analizi aç</button></span></div><div className="output-footnote"><LockKeyhole size={14}/> Çıktılar varsayılan olarak bilgisayarında (tarayıcı deposunda) saklanır; sunucuya gönderilmez.</div></> : <>
    <div className="filter-tabs" role="group" aria-label="Sonuç türü">{[['all', 'Tümü'], ['chat', 'Sohbet'], ['vision', 'Görsel'], ['training', 'Eğitim']].map(([id, label]) => <button key={id} className={filter === id ? 'selected' : ''} onClick={() => setFilter(id)}>{label}{id === 'all' && <span>{items.length}</span>}</button>)}</div>
    <div className="results-list">{visible.map((item) => <article className="result-card" key={item.id}><div className="result-card-head"><span className={`task-icon ${item.type === 'chat' ? 'violet' : 'blue'}`}>{item.type === 'chat' ? <MessageSquareText size={17}/> : item.type === 'training' ? <BarChart3 size={17}/> : <FileImage size={17}/>}</span><div className="result-card-title"><b>{item.type === 'chat' ? 'Sohbet yanıtı' : item.type === 'training' ? 'Eğitim deneyi' : 'Görsel analiz'}{item.fileName ? ` · ${item.fileName}` : ''}</b><small>{[item.model, formatDate(item.createdAt), item.tokens ? `${item.tokens} token` : '', item.durationNs ? `${(item.durationNs / 1e9).toFixed(1)} sn` : ''].filter(Boolean).join(' · ')}</small></div><span className="result-actions"><CopyButton text={item.content} /><button type="button" className="copy-button" onClick={() => setExpanded(expanded === item.id ? '' : item.id)} aria-expanded={expanded === item.id}>{expanded === item.id ? 'Gizle' : 'Aç'}</button><button type="button" className="copy-button danger" onClick={() => remove(item.id)} aria-label="Sonucu sil"><Trash2 size={13}/> Sil</button></span></div>{item.prompt && <p className="result-prompt"><b>İstek:</b> {item.prompt}</p>}<p className="result-content">{expanded === item.id ? item.content : item.content.length > 280 ? `${item.content.slice(0, 280)}…` : item.content}</p></article>)}</div>
    {!visible.length && <div className="empty-state-card"><h2>Bu türde sonuç yok</h2><p>Farklı bir filtre seç veya yeni bir işlem çalıştır.</p></div>}
    </>}
  </>;
}

function SettingsPage({ engine, onToast }) {
  return <><PageHeading eyebrow="TERCİHLER" title="Ayarlar" description="Yerel çalışma motoru, gizlilik ve uygulama tercihleri." />
    <div className="settings-layout"><div className="settings-nav"><button className="selected"><Cpu size={16}/> Yerel motor</button><button onClick={() => onToast('Gizlilik tercihleri sonraki adımda yapılandırılacak.')}><ShieldCheck size={16}/> Gizlilik</button><button onClick={() => onToast('Görünüm tercihleri sonraki adımda yapılandırılacak.')}><Monitor size={16}/> Görünüm</button></div><section className="settings-content"><div className="settings-title"><span className="status-icon lavender"><Cpu size={17}/></span><div><h2>Yerel çalışma motoru</h2><p>Modellerin bilgisayarında çalışmasını sağlayan servis.</p></div><span className={`offline-pill ${engine ? 'online-pill' : ''}`}>{engine ? 'Bağlı' : 'Bağlı değil'}</span></div><div className={`settings-alert ${engine ? 'settings-success' : ''}`}><CircleHelp size={17}/><div><b>{engine ? `Derinlik motoru ${engine.version} çalışıyor` : 'Derinlik motoru çalışmıyor'}</b><p>{engine ? `Python ${engine.python} · ${engine.platform} · ${engine.cpu_threads ?? '—'} mantıksal CPU iş parçacığı. Ollama ${engine.ollama?.available ? 'bağlı' : 'henüz bağlı değil'}.` : 'Aşağıdaki komutla yerel API servisini başlat. Servis yalnızca bu bilgisayardaki 127.0.0.1 adresinde dinler.'}</p></div></div>{!engine && <div className="engine-command"><span>Terminal · proje klasöründe</span><code>python engine/server.py</code><CopyButton text="python engine/server.py" label="Komutu kopyala" /></div>}<div className="setting-row"><div><b>API adresi</b><span>Arayüz bu servise aynı bilgisayardan bağlanır.</span></div><span className={engine ? 'local-mode' : 'disabled-value'}>{engine ? '127.0.0.1:8765' : 'Yanıt yok'}</span></div><div className="setting-row"><div><b>Yerel model sağlayıcısı</b><span>Ollama üzerinden kurduğun modelleri listeler ve çalıştırır.</span></div><span className={engine?.ollama?.available ? 'local-mode' : 'disabled-value'}>{engine?.ollama?.available ? `${engine.ollama.models.length} model` : 'Ollama bağlı değil'}</span></div><div className="setting-row"><div><b>Örnek küçük model</b><span>İndirme, Ollama tarafından bilgisayarında yapılır.</span></div><span className="setting-command"><code className="inline-code">ollama pull qwen2.5:0.5b</code><CopyButton text="ollama pull qwen2.5:0.5b" label="Komutu kopyala" /></span></div><div className="setting-row"><div><b>Çalıştırma modu</b><span>İstekler yerel motor ve yerel Ollama servisi üzerinden gider.</span></div><span className="local-mode"><LockKeyhole size={13}/> Yerel öncelikli</span></div><button className="button button-secondary" onClick={() => { fetch('/api/health').then((response) => { if (!response.ok) throw new Error(); return response.json(); }).then(() => onToast('Yerel motor yanıt veriyor.')).catch(() => onToast('Yerel motor yanıt vermiyor. Terminalden python engine/server.py çalıştır.')); }}><Activity size={15}/> Bağlantıyı test et</button></section></div>
  </>;
}

export default App;
