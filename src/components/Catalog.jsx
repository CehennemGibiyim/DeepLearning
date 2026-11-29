import { useMemo } from 'react';
import {
  Activity, ArrowRight, AudioLines, Blocks, BookOpen, Check, CircleHelp, Cpu,
  Database, ExternalLink, FileImage, Layers3, Library, LockKeyhole, MessageSquareText,
  Monitor, MoreHorizontal, Search, ShieldCheck, Sparkles, X, Zap,
} from 'lucide-react';
import { library, catalogReviewed } from '../data/library.js';
import { PageHeading } from './PageHeading.jsx';

const accessNoteFor = (entry) => ({
  transformers: 'Kütüphane kurulumu ücretsiz ve yerel kullanımda anahtarsızdır. Bazı checkpoint indirmeleri Hugging Face hesabı, lisans onayı veya ek koşul gerektirebilir.',
  ollama: 'Ollama motorunu yerel çalıştırmak için API anahtarı gerekmez. Her model deposunun indirme, lisans ve erişim şartı ayrıdır.',
  'hf-datasets': 'Datasets kütüphanesi yerelde anahtarsızdır; bazı veri kümeleri hesap, erişim onayı, kullanım sözleşmesi veya ek lisans isteyebilir.',
  'decoder-llm': 'Modeli yerel indirdikten sonra yerel çıkarım API anahtarı istemez. Hosted API sağlayıcıları, gated indirmeler ve checkpoint koşulları ayrıdır.',
  'deepseek-r1': 'Yerel kullanım anahtarsızdır; seçilen distill/checkpoint kaynağının lisansını ve indirme şartını ayrıca doğrula. Hosted DeepSeek uyumlu API’ler ayrı hizmettir.',
  'qwen-vl': 'Yerel çıkarım anahtarsız olabilir; ağırlık, runtime desteği ve erişim koşulları varyanta göre değişir. Hosted vision servisleri bu yerel kaydın parçası değildir.',
  whisper: 'Yerel kod ve kamuya açık ağırlıklarla kullanımda API anahtarı gerekmez. Ses kaydı için rıza ve kullanım hakları yine geçerlidir.',
  speechbrain: 'Kütüphane yerelde anahtarsızdır; bağlı model deposundaki bazı checkpointler hesap, onay veya ayrı kullanım koşulu isteyebilir.',
  mlflow: 'Yerel tracking ücretsiz ve anahtarsız başlayabilir. Uzak/managed tracking sunucusu kimlik bilgisi veya ücret isteyebilir.',
  dvc: 'Yerel depolama anahtarsızdır. S3, bulut drive veya başka uzak hedef seçilirse sağlayıcı hesabı/ücreti gerekebilir.',
  gradio: 'Yerel demo anahtarsızdır. Public share/tünel veya barındırılan dağıtım farklı ağ, hesap ve gizlilik koşulları taşır.',
  diffusers: 'Kütüphane yerelde anahtarsızdır; indirilen model ağırlığı bazı sağlayıcılarda hesap/onay ve ek lisans gerektirebilir.',
  comfyui: 'Yerel arayüz anahtarsızdır; model dosyaları ve üçüncü taraf düğümler farklı lisans/erişim şartları taşıyabilir.',
}[entry.id] ?? 'Yazılımı yerel kurup çalıştırmak için API anahtarı veya hosted servis hesabı gerekmez. İndirilen checkpoint/veri ve uzak sağlayıcı şartları ayrıca kontrol edilmelidir.');

const iconFor = (category) => ({
  'Temel': Cpu,
  'Metin': MessageSquareText,
  'Çok modlu': Sparkles,
  'Görüntü': FileImage,
  'Ses': AudioLines,
  'Üretken': Sparkles,
  'Eğitim': Zap,
  'Veri ve MLOps': Database,
  'Graf': Blocks,
  'Pekiştirmeli': Activity,
  'Zaman serisi': Activity,
  'Arayüz': Monitor,
}[category] ?? Layers3);

export function LibraryPage({ query, setQuery, category, setCategory, entries, installedModels, onNavigate, onSelectEntry, onToast }) {
  const categories = useMemo(() => ['Tümü', ...new Set(library.map((entry) => entry.category))], []);
  const counts = useMemo(() => library.reduce((result, entry) => {
    result[entry.category] = (result[entry.category] ?? 0) + 1;
    return result;
  }, {}), []);

  return <>
    <PageHeading eyebrow="AÇIK KAYNAK REHBERİ" title="Model ve araç kütüphanesi" description="Ne işe yaradığını, nasıl çalıştığını, lisansını ve bilgisayarında nasıl kullanacağını öğren." action={<span className="catalog-total"><Library size={15}/>{library.length} açıklamalı kayıt</span>} />
    <div className="catalog-policy"><ShieldCheck size={17}/><div><b>Öncelik: ücretsiz, yerel ve API anahtarsız kullanım</b><span>Yerel yazılım kullanımı ile checkpoint/veri indirme ve hosted servis erişimi farklı konulardır. Hesap, onay, ücret ve kullanım lisansını ilgili kayda göre ayrıca kontrol et; “açık kaynak” her model ağırlığı için aynı anlama gelmez.</span></div><span className="catalog-reviewed">Son kaynak kontrolü<br/><b>{catalogReviewed}</b></span></div>
    <div className="library-toolbar"><label className="search-box"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Görev, model, araç veya lisans ara…"/><kbd>CTRL K</kbd></label><span className="local-only-badge"><LockKeyhole size={13}/> API anahtarı istemeyen yerel seçenekler</span></div>
    <div className="catalog-category-tabs">{categories.map((item) => <button className={category === item ? 'selected' : ''} key={item} onClick={() => setCategory(item)}>{item}<span>{item === 'Tümü' ? library.length : counts[item]}</span></button>)}</div>

    <div className="installed-models"><div className="installed-heading"><div><h2>Bilgisayarında kurulu modeller</h2><p>Gerçekten yüklü modeller, yerel Ollama API’sinden listelenir.</p></div><span className={`runtime-badge ${installedModels.length ? 'runtime-on' : ''}`}><i/>{installedModels.length ? `${installedModels.length} hazır` : 'Model bulunamadı'}</span></div>{installedModels.length ? <div className="installed-list">{installedModels.map((model) => { const isVision = /vision|llava|qwen.*vl|gemma3|minicpm.?v|moondream/i.test(`${model.name} ${model.family ?? ''}`); return <div className="installed-item" key={model.name}><span className="model-icon violet">{isVision ? <FileImage size={17}/> : <MessageSquareText size={17}/>}</span><div><b>{model.name}</b><small>{[model.parameter_size, model.quantization, model.family].filter(Boolean).join(' · ') || 'Yerel Ollama modeli'}</small></div><span className="installed-size">{model.size_bytes ? `${(model.size_bytes / (1024 ** 3)).toFixed(1)} GB` : ''}</span><button className="button button-secondary small-button" onClick={() => onNavigate(isVision ? 'vision' : 'chat')}>{isVision ? 'Görsel dene' : 'Sohbeti aç'}<ArrowRight size={13}/></button></div>; })}</div> : <div className="ollama-empty"><div><Cpu size={16}/></div><p><b>Henüz yerel model görünmüyor.</b> Ollama kurup model indirdiğinde burada listelenir; katalog rehberi indirme gerektirmez.</p><code>ollama pull qwen2.5:0.5b</code></div>}</div>

    <div className="catalog-results-heading"><div><h2>{category === 'Tümü' ? 'Kütüphanedeki araçlar ve modeller' : category}</h2><p>{entries.length} kayıt · her kartta kullanım, avantaj, gereksinim ve lisans özeti</p></div><span><i className="demo-dot"/> Lisans ve erişim şartları kayda göre değişir</span></div>
    {entries.length ? <div className="catalog-grid">{entries.map((entry) => { const Icon = iconFor(entry.category); return <article className="catalog-card" key={entry.id}><div className="catalog-card-top"><span className={`catalog-icon ${entry.category === 'Metin' ? 'violet' : entry.category === 'Görüntü' ? 'blue' : entry.category === 'Ses' ? 'mint' : 'neutral'}`}><Icon size={18}/></span><span className="catalog-kind">{entry.kind}</span><button className="catalog-more" onClick={() => onSelectEntry(entry)} aria-label={`${entry.name} ayrıntıları`}><MoreHorizontal size={17}/></button></div><div className="catalog-tags"><span>{entry.category}</span><span className="no-key-tag"><Check size={10}/> Yerel kurulum · API anahtarsız</span></div><h3>{entry.name}</h3><div className="catalog-task">{entry.task}</div><p>{entry.summary}</p><div className="catalog-card-footer"><span className="license-chip">{entry.license}</span><button onClick={() => onSelectEntry(entry)}>Ne işe yarar? <ArrowRight size={13}/></button></div></article>; })}</div> : <div className="catalog-empty"><Search size={22}/><b>Bu aramayla eşleşen kayıt yok.</b><span>Başka görev adı veya kategori deneyebilirsin.</span></div>}
    <div className="license-note catalog-license-note"><ShieldCheck size={16}/><div><b>Bu katalog “her şey koşulsuz serbest” demek değildir.</b><span>Her kartta kod lisansı ve model/ağırlık notu ayrı gösterilir. AGPL gibi lisanslar, ticari kullanım koşulları veya gated veri/model erişimi varsa bunu açıkça belirtiriz. Son kontrol: {catalogReviewed}.</span></div></div>
  </>;
}

export function CatalogDetail({ entry, onClose, onNavigate }) {
  const Icon = iconFor(entry.category);
  const installIsUrl = entry.install.startsWith('http');
  const canTry = entry.category === 'Metin' || entry.category === 'Görüntü' || entry.category === 'Çok modlu';
  const tryTarget = entry.category === 'Görüntü' || entry.category === 'Çok modlu' ? 'vision' : 'chat';
  return <div className="catalog-modal-backdrop" role="presentation" onClick={onClose}><section className="catalog-modal" role="dialog" aria-modal="true" aria-labelledby="catalog-dialog-title" onClick={(event) => event.stopPropagation()}><div className="catalog-modal-header"><span className="catalog-icon violet"><Icon size={20}/></span><div><span className="catalog-modal-kicker">{entry.category} · {entry.kind}</span><h2 id="catalog-dialog-title">{entry.name}</h2><p>{entry.task}</p></div><button className="catalog-modal-close" onClick={onClose} aria-label="Kapat"><X size={18}/></button></div>
    <div className="catalog-modal-content"><section><h3>Ne işe yarar?</h3><p>{entry.summary}</p><h3>Nasıl çalışır?</h3><p>{entry.how}</p><h3>Öne çıkan özellikler</h3><ul>{entry.strengths.map((item) => <li key={item}><Check size={14}/>{item}</li>)}</ul><div className="catalog-caveat"><CircleHelp size={15}/><span>{entry.caveat}</span></div></section>
      <aside className="catalog-facts"><div className="fact-row"><span>Yerel yazılım kullanımı</span><b>API anahtarı gerekmez · donanım/elektrik maliyeti olabilir</b></div><div className="fact-row"><span>İndirme / hesap / onay</span><b>{accessNoteFor(entry)}</b></div><div className="fact-row"><span>Hosted servis / API</span><b>Bu kayıt hosted inference teklifi değildir; üçüncü taraf API’lerde hesap, anahtar ve ücret ayrıca değişir.</b></div><div className="fact-row"><span>Kod lisansı</span><b>{entry.license}</b></div><div className="fact-row"><span>Seviye</span><b>{entry.level}</b></div><div className="fact-row"><span>Gereksinim</span><b>{entry.requirements}</b></div><div className="fact-note"><b>Model / veri notu</b><p>{entry.weightNote}</p></div>{installIsUrl ? <a className="repo-link" href={entry.install} target="_blank" rel="noreferrer">Kurulum rehberi <ExternalLink size={14}/></a> : <div className="install-command"><span>HIZLI BAŞLANGIÇ</span><code>{entry.install}</code></div>}<a className="repo-link" href={entry.repo} target="_blank" rel="noreferrer">Resmî GitHub deposu <ExternalLink size={14}/></a>{canTry && <button className="button button-primary catalog-try" onClick={() => onNavigate(tryTarget)}><Zap size={14}/>{tryTarget === 'vision' ? 'Görüntü analizini aç' : 'Yerel sohbeti aç'}</button>}</aside></div>
    <div className="catalog-modal-foot"><BookOpen size={14}/> Bu kayıt bir rehberdir; kod ve ağırlık dosyalarını ayrıca indirip çalıştırman gerekir.</div></section></div>;
}
