import { useState } from 'react';
import {  BarChart3, FileImage, FolderOpen, LockKeyhole, MessageSquareText, Trash2, AudioLines, Search } from 'lucide-react';
import { CopyButton, PageHeading } from '../components/ui.jsx';
import { useLang } from '../i18n.js';
import { RESULTS_KEY, readResults, formatDate } from '../lib/results.js';

export function OutputsPage({ onNavigate }) {
  const lang = useLang();
  const [items, setItems] = useState(readResults);
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState('');
  const [search, setSearch] = useState('');
  const [favs, setFavs] = useState(() => { try { return JSON.parse(localStorage.getItem('derinlik-result-favs') || '[]'); } catch { return []; } });
  const toggleFav = (id) => { const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id]; setFavs(next); try { localStorage.setItem('derinlik-result-favs', JSON.stringify(next)); } catch { /* yoksay */ } };
  const visible = items.filter((item) => (filter === 'all' || item.type === filter) && (!search.trim() || `${item.content} ${item.prompt ?? ''} ${item.model ?? ''}`.toLowerCase().includes(search.toLowerCase()))).sort((a, b) => (favs.includes(b.id) ? 1 : 0) - (favs.includes(a.id) ? 1 : 0));
  const remove = (id) => { const next = items.filter((item) => item.id !== id); setItems(next); try { localStorage.setItem(RESULTS_KEY, JSON.stringify(next)); } catch { /* yoksay */ } };
  const clearAll = () => { setItems([]); try { localStorage.removeItem(RESULTS_KEY); } catch { /* yoksay */ } };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'derinlik-sonuclar.json'; link.click();
    URL.revokeObjectURL(url);
  };
  return <><PageHeading eyebrow={lang === 'en' ? 'OUTPUTS' : "ÇIKTILAR"} title={lang === 'en' ? 'Your results' : "Sonuçların"} description={lang === 'en' ? 'Completed chat, vision, training and audio results stored only in this browser.' : "Tamamlanan sohbet ve görsel analiz sonuçları yalnızca bu tarayıcıda saklanır."} action={items.length ? <span className="button-row"><button className="button button-secondary" onClick={exportJson}><FolderOpen size={15}/>{lang === 'en' ? 'Export JSON' : 'JSON dışa aktar'}</button><button className="button button-secondary" onClick={clearAll}><Trash2 size={15}/>{lang === 'en' ? 'Clear all' : 'Tümünü temizle'}</button></span> : undefined} />
    {!items.length ? <><div className="empty-state-card output-empty"><div className="empty-illustration"><FolderOpen size={25}/></div><h2>{lang === 'en' ? 'No saved results yet' : 'Henüz kaydedilmiş sonuç yok'}</h2><p>{lang === 'en' ? 'When a chat reply or image analysis completes, results will be listed here.' : 'Bir sohbet yanıtı veya görsel analiz tamamlandığında sonuçlar burada listelenecek.'}</p><span className="button-row"><button className="button button-primary" onClick={() => onNavigate('chat')}><MessageSquareText size={15}/>{lang === 'en' ? 'Open chat' : 'Sohbeti aç'}</button><button className="button button-secondary" onClick={() => onNavigate('vision')}><FileImage size={15}/>{lang === 'en' ? 'Open image analysis' : 'Görüntü analizi aç'}</button></span></div><div className="output-footnote"><LockKeyhole size={14}/> Çıktılar varsayılan olarak bilgisayarında (tarayıcı deposunda) saklanır; sunucuya gönderilmez.</div></> : <>
    <label className="search-box results-search"><Search size={16} /><input type="search" aria-label="Sonuçlarda ara" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Sonuçlarda ara..." /></label>
    <div className="filter-tabs" role="group" aria-label="Sonuç türü">{[['all', 'Tümü'], ['chat', 'Sohbet'], ['vision', 'Görsel'], ['training', 'Eğitim'], ['audio', 'Ses']].map(([id, label]) => <button key={id} className={filter === id ? 'selected' : ''} onClick={() => setFilter(id)}>{label}{id === 'all' && <span>{items.length}</span>}</button>)}</div>
    <div className="results-list">{visible.map((item) => <article className="result-card" key={item.id}><div className="result-card-head"><span className={`task-icon ${item.type === 'chat' ? 'violet' : 'blue'}`}>{item.type === 'chat' ? <MessageSquareText size={17}/> : item.type === 'training' ? <BarChart3 size={17}/> : item.type === 'audio' ? <AudioLines size={17}/> : <FileImage size={17}/>}</span><div className="result-card-title"><b>{item.type === 'chat' ? 'Sohbet yanıtı' : item.type === 'training' ? 'Eğitim deneyi' : item.type === 'audio' ? 'Ses deşifresi' : 'Görsel analiz'}{item.fileName ? ` · ${item.fileName}` : ''}</b><small>{[item.model, formatDate(item.createdAt), item.tokens ? `${item.tokens} token` : '', item.durationNs ? `${(item.durationNs / 1e9).toFixed(1)} sn` : ''].filter(Boolean).join(' · ')}</small></div><span className="result-actions"><button type="button" className="copy-button" aria-pressed={favs.includes(item.id)} onClick={() => toggleFav(item.id)}>{favs.includes(item.id) ? '★ Favori' : '☆ Favori'}</button><CopyButton text={item.content} /><button type="button" className="copy-button" onClick={() => setExpanded(expanded === item.id ? '' : item.id)} aria-expanded={expanded === item.id}>{expanded === item.id ? 'Gizle' : 'Aç'}</button><button type="button" className="copy-button danger" onClick={() => remove(item.id)} aria-label="Sonucu sil"><Trash2 size={13}/> Sil</button></span></div>{item.prompt && <p className="result-prompt"><b>{lang === 'en' ? 'Request:' : 'İstek:'}</b> {item.prompt}</p>}<p className="result-content">{expanded === item.id ? item.content : item.content.length > 280 ? `${item.content.slice(0, 280)}…` : item.content}</p></article>)}</div>
    {!visible.length && <div className="empty-state-card"><h2>{lang === 'en' ? 'No results of this type' : 'Bu türde sonuç yok'}</h2><p>{lang === 'en' ? 'Pick a different filter or run a new operation.' : 'Farklı bir filtre seç veya yeni bir işlem çalıştır.'}</p></div>}
    </>}
  </>;
}
