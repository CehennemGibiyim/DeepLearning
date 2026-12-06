import { useRef, useState } from 'react';
import { ArrowRight, Cpu, ListFilter, MessageSquareText, MoreHorizontal, Plus, Search, ShieldCheck, Video } from 'lucide-react';
import { CopyButton, PageHeading } from '../components/ui.jsx';
import { useLang } from '../i18n.js';

export function LibraryPage({ query, setQuery, category, setCategory, models: visibleModels, installedModels, onNavigate, onToast }) {
  const lang = useLang();
  const [expandedModel, setExpandedModel] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState('name');
  const [licenseFilter, setLicenseFilter] = useState('all');
  const [showSuggest, setShowSuggest] = useState(false);
  const [suggestion, setSuggestion] = useState({ name: '', task: '', license: '' });
  const [suggestions, setSuggestions] = useState(() => { try { return JSON.parse(localStorage.getItem('derinlik-model-suggestions') || '[]'); } catch { return []; } });
  const [pullName, setPullName] = useState('qwen2.5:0.5b');
  const [pullProgress, setPullProgress] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState('');
  const pullAbortRef = useRef(null);
  const pullModel = async () => {
    const name = pullName.trim();
    if (!name) { onToast('İndirilecek model adını yaz (örn. qwen2.5:0.5b).'); return; }
    const controller = new AbortController(); pullAbortRef.current = controller;
    setPullProgress({ status: 'Başlatılıyor…', percent: null });
    try {
      const response = await fetch('/api/pull', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }), signal: controller.signal });
      if (!response.ok) { let msg = 'İndirme başlatılamadı.'; try { msg = (await response.json()).error || msg; } catch { /* yoksay */ } throw new Error(msg); }
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = '';
      const handle = (line) => { if (!line.trim()) return; let ev; try { ev = JSON.parse(line); } catch { return; } if (ev.type === 'progress') setPullProgress({ status: ev.status || 'İndiriliyor…', percent: ev.total ? Math.round((ev.completed / ev.total) * 100) : null }); if (ev.type === 'error') throw new Error(ev.error); };
      for (;;) { const { done, value } = await reader.read(); if (done) break; buffer += decoder.decode(value, { stream: true }); const lines = buffer.split('\n'); buffer = lines.pop() ?? ''; lines.forEach(handle); }
      setPullProgress({ status: 'Tamamlandı', percent: 100 });
      onToast(`${name} indirildi. Kurulu modeller listesi yenilenince görünecek.`);
    } catch (err) { setPullProgress(null); onToast(err.name === 'AbortError' ? 'İndirme iptal edildi (inen kısım Ollama önbelleğinde kalabilir).' : (err.message || 'İndirme başarısız.')); } finally { pullAbortRef.current = null; }
  };
  const deleteInstalled = async (name) => {
    if (confirmDelete !== name) { setConfirmDelete(name); onToast(`Silmek için tekrar tıkla: ${name}`); return; }
    setConfirmDelete('');
    try {
      const response = await fetch('/api/models/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Model silinemedi.');
      onToast(`${name} silindi. Liste birazdan yenilenecek.`);
    } catch (err) { onToast(err.message || 'Model silinemedi.'); }
  };
  const isPermissive = (m) => /MIT|Apache|BSD/.test(m.license) && !/AGPL/.test(m.license);
  const displayModels = [...visibleModels]
    .filter((m) => licenseFilter === 'all' || (licenseFilter === 'permissive' ? isPermissive(m) : licenseFilter === 'copyleft' ? /AGPL/.test(m.license) : /Şablon/.test(m.license)))
    .sort((a, b) => sortBy === 'category' ? a.category.localeCompare(b.category, 'tr') || a.name.localeCompare(b.name, 'tr') : a.name.localeCompare(b.name, 'tr'));
  const saveSuggestion = () => {
    if (!suggestion.name.trim()) { onToast('Öneri için en az model adı yaz.'); return; }
    const next = [{ ...suggestion, at: new Date().toISOString() }, ...suggestions].slice(0, 20);
    setSuggestions(next);
    try { localStorage.setItem('derinlik-model-suggestions', JSON.stringify(next)); } catch { /* yoksay */ }
    setSuggestion({ name: '', task: '', license: '' }); setShowSuggest(false);
    onToast('Model önerin bu tarayıcıya kaydedildi.');
  };
  const categories = ['Tümü', 'Metin', 'Görüntü', 'Ses', 'Video', 'Veri'];
  return <><PageHeading eyebrow={lang === 'en' ? 'MODEL LIBRARY' : "KEŞFET"} title={lang === 'en' ? 'Model library' : "Model kütüphanesi"} description={lang === 'en' ? 'Find open models and task templates for your work.' : "Görevine uygun açık kaynak modelleri ve işlem şablonlarını bul."} action={<button className="button button-primary" onClick={() => setShowSuggest(!showSuggest)}><Plus size={16} /> Model öner</button>} />
    <div className="library-toolbar"><label className="search-box"><Search size={16} /><input id="library-search" type="search" aria-label="Model ara" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Model, görev veya sağlayıcı ara... (⌘K)" /><kbd aria-hidden="true">⌘ K</kbd></label><button className="button button-secondary filter-button" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}><ListFilter size={15} /> Filtreler</button></div>
    {showSuggest && <div className="suggest-panel"><b>Model önerisi</b><span>Önerin yalnızca bu tarayıcıya kaydedilir; kataloga eklenmeden önce lisans ve kaynak doğrulaması gerekir.</span><div className="suggest-grid"><input aria-label="Model adı" placeholder="Model adı (örn. Llama 3.2)" value={suggestion.name} onChange={(e) => setSuggestion({ ...suggestion, name: e.target.value })} /><input aria-label="Görev" placeholder="Görev (örn. Sohbet)" value={suggestion.task} onChange={(e) => setSuggestion({ ...suggestion, task: e.target.value })} /><input aria-label="Lisans" placeholder="Lisans (örn. Apache-2.0)" value={suggestion.license} onChange={(e) => setSuggestion({ ...suggestion, license: e.target.value })} /><button className="button button-primary" onClick={saveSuggestion}>Öneriyi kaydet</button></div>{suggestions.length > 0 && <small>Kaydedilen öneriler: {suggestions.map((s) => s.name).join(', ')}</small>}</div>}
    {showFilters && <div className="suggest-panel"><b>Filtrele ve sırala</b><div className="suggest-grid"><label><span>SIRALAMA</span><select className="vision-model-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}><option value="name">Ada göre (A-Z)</option><option value="category">Kategoriye göre</option></select></label><label><span>LİSANS</span><select className="vision-model-select" value={licenseFilter} onChange={(e) => setLicenseFilter(e.target.value)}><option value="all">Tümü</option><option value="permissive">İzin verici (MIT/Apache/BSD)</option><option value="copyleft">Copyleft (AGPL)</option><option value="template">Şablonlar</option></select></label></div></div>}
    <div className="filter-tabs">{categories.map((item) => <button className={category === item ? 'selected' : ''} key={item} onClick={() => setCategory(item)}>{item}{item === 'Tümü' && <span>{models.length}</span>}</button>)}</div>
    <div className="installed-models"><div className="pull-row"><div><b>Model indir (Ollama)</b><small>İndirme yerel Ollama üzerinden yapılır; ilerleme canlı gösterilir.</small></div><span className="pull-controls"><input aria-label="İndirilecek model adı" value={pullName} onChange={(e) => setPullName(e.target.value)} placeholder="örn. qwen2.5vl:3b" /><button type="button" className="button button-primary small-button" onClick={pullModel} disabled={Boolean(pullProgress && pullProgress.percent !== 100)}>{pullProgress ? 'İndiriliyor…' : 'İndir'}</button>{pullProgress && pullProgress.percent !== 100 && <button type="button" className="button button-secondary small-button danger-button" onClick={() => pullAbortRef.current?.abort()}>İptal et</button>}</span></div>{pullProgress && <div className="pull-progress"><span>{pullProgress.status}{pullProgress.percent !== null && pullProgress.percent !== undefined ? ` · %${pullProgress.percent}` : ''}</span><div className="pull-bar"><i style={{ width: `${pullProgress.percent ?? 8}%` }} /></div></div>}<div className="installed-heading"><div><h2>Bilgisayarında kurulu modeller</h2><p>Bu liste yerel Ollama kurulumundan canlı alınır.</p></div><span className={`runtime-badge ${installedModels.length ? 'runtime-on' : ''}`}><i />{installedModels.length ? `${installedModels.length} hazır` : 'Model bulunamadı'}</span></div>{installedModels.length ? <div className="installed-list">{installedModels.map((model) => <div className="installed-item" key={model.name}><span className="model-icon violet"><MessageSquareText size={17}/></span><div><b>{model.name}</b><small>{[model.parameter_size, model.quantization, model.family].filter(Boolean).join(' · ') || 'Yerel Ollama modeli'}</small></div><span className="installed-size">{model.size_bytes ? `${(model.size_bytes / (1024 ** 3)).toFixed(1)} GB` : ''}</span><span className="button-row"><button className="button button-secondary small-button" onClick={() => onNavigate('chat')}>Sohbeti aç <ArrowRight size={13}/></button><button className="button button-secondary small-button danger-button" onClick={() => deleteInstalled(model.name)}>{confirmDelete === model.name ? 'Emin misin? Tekrar tıkla' : 'Sil'}</button></span></div>)}</div> : <div className="ollama-empty"><div><Cpu size={16}/></div><p><b>Henüz yerel model görünmüyor.</b> Ollama'yı kurup bir model indirdikten sonra burada listelenecek.</p><code>ollama pull qwen2.5:0.5b</code></div>}</div>
    <div className="catalog-info"><span>{displayModels.length} katalog kaydı gösteriliyor</span><span><i className="demo-dot" /> Katalog örnek veriler içeriyor</span></div>
    <div className="model-grid">{displayModels.map((model) => { const Icon = model.icon; return <article className="model-card" key={model.name}><div className="model-card-top"><span className={`model-icon ${model.color}`}><Icon size={18} /></span><button className="more-button" onClick={() => setExpandedModel(expandedModel === model.name ? '' : model.name)} aria-label="Model ayrıntıları" aria-expanded={expandedModel === model.name}><MoreHorizontal size={19} /></button></div><div className="model-badge">{model.badge}</div><h3>{model.name}</h3><p>{model.task}</p><div className="model-meta"><span>{model.provider}</span><span>{model.size}</span></div><span className="model-actions"><button className="model-open" onClick={() => model.category === 'Metin' ? onNavigate('chat') : model.category === 'Görüntü' ? onNavigate('vision') : model.category === 'Ses' ? onNavigate('audio') : model.category === 'Veri' ? onNavigate('training') : model.category === 'Video' ? onNavigate('live') : setExpandedModel(expandedModel === model.name ? '' : model.name)}>{model.category === 'Metin' ? 'Yerel sohbeti aç' : model.category === 'Görüntü' ? 'Görüntü analizini aç' : model.category === 'Ses' ? 'Ses işlemeyi aç' : model.category === 'Veri' ? 'Eğitim alanını aç' : model.category === 'Video' ? 'Canlı medyayı aç' : 'Ayrıntıları gör'} <ArrowRight size={14} /></button><button className="model-open model-open-ghost" onClick={() => setExpandedModel(expandedModel === model.name ? '' : model.name)} aria-expanded={expandedModel === model.name}>{expandedModel === model.name ? 'Kaydı gizle' : 'Kayıt defteri'}</button></span>{expandedModel === model.name && <div className="model-registry"><div><span>LİSANS</span>{model.licenseUrl ? <a href={model.licenseUrl} target="_blank" rel="noreferrer">{model.license} ↗</a> : <b>{model.license}</b>}</div><div><span>KAYNAK</span>{model.source ? <a href={model.source} target="_blank" rel="noreferrer">{model.sourceLabel} ↗</a> : <b>{model.sourceLabel}</b>}</div><div><span>DONANIM / NOT</span><p>{model.hardware}</p></div>{model.install && <div><span>KURULUM</span><span className="registry-install"><code>{model.install}</code><CopyButton text={model.install} label="Kopyala" /></span></div>}<small>Kod lisansı ile model ağırlıklarının lisansı farklı olabilir; ticari kullanım öncesi kaynağından doğrula.</small></div>}</article>; })}</div>
    <div className="license-note"><ShieldCheck size={16} /><div><b>Her modelin lisansını ayrı kontrol et.</b><span>Kod lisansı, model ağırlıklarının lisansıyla aynı olmayabilir. Kataloğa kaynak ve kullanım koşullarını ekleyeceğiz.</span></div></div>
  </>;
}
