import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, BarChart3, Blocks, Database, FileImage, MessageSquareText, Plus, Sparkles, Trash2, Video, Zap } from 'lucide-react';
import { PageHeading } from '../components/ui.jsx';
import { useLang } from '../i18n.js';
import { pluginCatalog } from '../data.jsx';

const PLUGIN_EN = {
  dataset: { label: 'Data source', description: 'CSV dataset import and statistics' },
  'chat-model': { label: 'Text model', description: 'Streaming local chat (Ollama)' },
  'vision-model': { label: 'Vision model', description: 'Image analysis (local multimodal model)' },
  'live-capture': { label: 'Live frame', description: 'Webcam frame capture and analysis' },
  'audio-transcribe': { label: 'Audio → Text', description: 'Local transcription via Whisper' },
  'training-run': { label: 'Training run', description: 'Browser kNN or local-engine MLP training' },
  evaluation: { label: 'Evaluation', description: 'Result history, metrics and export' },
};
const pluginLabel = (plugin, lang) => lang === 'en' ? PLUGIN_EN[plugin.id].label : plugin.label;
const pluginDesc = (plugin, lang) => lang === 'en' ? PLUGIN_EN[plugin.id].description : plugin.description;
import { readResults } from '../lib/results.js';

const WORKFLOW_KEY = 'derinlik-workflow-v1';
const PLUGINS_KEY = 'derinlik-plugins-v1';

function loadWorkflow() {
  try {
    const raw = JSON.parse(localStorage.getItem(WORKFLOW_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((id) => pluginCatalog.some((p) => p.id === id)) : [];
  } catch { return []; }
}
function loadDisabled() {
  try { const raw = JSON.parse(localStorage.getItem(PLUGINS_KEY) || '[]'); return Array.isArray(raw) ? raw : []; } catch { return []; }
}

export function StudioPage({ onToast, onNavigate }) {
  const lang = useLang();
  const [flow, setFlow] = useState(loadWorkflow);
  const [disabled, setDisabled] = useState(loadDisabled);
  const [doneSteps, setDoneSteps] = useState(() => { try { return JSON.parse(localStorage.getItem('derinlik-workflow-done') || '[]'); } catch { return []; } });
  useEffect(() => { try { localStorage.setItem('derinlik-workflow-done', JSON.stringify(doneSteps)); } catch { /* yoksay */ } }, [doneSteps]);

  useEffect(() => { try { localStorage.setItem(WORKFLOW_KEY, JSON.stringify(flow)); } catch { /* yoksay */ } }, [flow]);
  useEffect(() => { try { localStorage.setItem(PLUGINS_KEY, JSON.stringify(disabled)); } catch { /* yoksay */ } }, [disabled]);

  const enabledPlugins = pluginCatalog.filter((p) => !disabled.includes(p.id));
  const togglePlugin = (id) => {
    setDisabled((items) => items.includes(id) ? items.filter((x) => x !== id) : [...items, id]);
    setFlow((items) => items.filter((x) => x !== id));
  };
  const addBlock = (id) => setFlow((items) => [...items, id]);
  const move = (index, dir) => setFlow((items) => {
    const next = [...items];
    const target = index + dir;
    if (target < 0 || target >= next.length) return items;
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  });
  const runFlow = () => {
    const nextIndex = flow.findIndex((id, i) => !doneSteps.includes(i) && pluginCatalog.find((p) => p.id === id)?.route);
    const target = nextIndex >= 0 ? pluginCatalog.find((p) => p.id === flow[nextIndex]) : flow.map((id) => pluginCatalog.find((p) => p.id === id)).find((p) => p?.route);
    if (target) {
      const last = readResults()[0];
      if (last?.content) { try { localStorage.setItem('derinlik-studio-context', JSON.stringify({ from: last.type, content: last.content.slice(0, 2000), at: Date.now() })); } catch { /* yoksay */ } }
      onToast(nextIndex >= 0 ? (lang === 'en' ? `Flow step ${nextIndex + 1}: ${target.label}${last ? ' · previous result carried as context' : ''}` : `Akış adım ${nextIndex + 1}: ${target.label}${last ? ' · önceki sonuç bağlam olarak taşındı' : ''}`) : (lang === 'en' ? 'Flow complete; starting again from the first tool.' : 'Akış tamamlandı; ilk araçtan yeniden başlanıyor.'));
      onNavigate(target.route);
    }
    else onToast(lang === 'en' ? 'No openable tool block in the flow. Add a block first.' : 'Akışta açılabilir bir araç bloğu yok. Önce bir blok ekle.');
  };

  return <><PageHeading eyebrow={lang === 'en' ? 'ADVANCED WORKSPACE' : "GELİŞMİŞ ÇALIŞMA ALANI"} title={lang === 'en' ? 'AI Studio' : "AI Stüdyosu"} description={lang === 'en' ? 'Build a workflow from plugin blocks; blocks open the real tools. Flow and plugin choices persist in this browser.' : "Eklenti bloklarından bir iş akışı kur; bloklar gerçek araçları açar. Akışın ve eklenti seçimlerin bu tarayıcıda saklanır."} action={<button className="button button-primary" onClick={runFlow}><Zap size={16} /> {lang === 'en' ? 'Run flow' : 'Akışı çalıştır'}</button>} />
    <div className="studio-layout"><aside className="node-palette"><div className="panel-label">{lang === 'en' ? 'PLUGIN BLOCKS' : 'EKLENTİ BLOKLARI'}</div><p>{lang === 'en' ? 'Add blocks from active plugins' : 'Aktif eklentilerden akışa blok ekle'}</p>
      {enabledPlugins.map((plugin) => { const Icon = plugin.icon; return <button key={plugin.id} onClick={() => addBlock(plugin.id)}><Icon size={16} />{pluginLabel(plugin, lang)}<Plus size={14} /></button>; })}
      <div className="panel-label plugin-heading">{lang === 'en' ? 'PLUGINS' : 'EKLENTİLER'}</div>
      <div className="plugin-list">{pluginCatalog.map((plugin) => <div className="plugin-row" key={plugin.id}><div><b>{pluginLabel(plugin, lang)}</b><small>{pluginDesc(plugin, lang)}</small></div><button type="button" className={`plugin-toggle ${disabled.includes(plugin.id) ? '' : 'on'}`} role="switch" aria-checked={!disabled.includes(plugin.id)} aria-label={lang === 'en' ? `${plugin.label} plugin` : `${plugin.label} eklentisi`} onClick={() => togglePlugin(plugin.id)}><i /></button></div>)}</div>
    </aside>
    <div className="canvas">{flow.length > 0 && <div className="flow-progress"><span>İlerleme: {doneSteps.filter((i) => i < flow.length).length}/{flow.length} adım</span><div className="pull-bar"><i style={{ width: `${(doneSteps.filter((i) => i < flow.length).length / flow.length) * 100}%` }} /></div>{doneSteps.length > 0 && <button type="button" className="copy-button" onClick={() => setDoneSteps([])}>İlerlemeyi sıfırla</button>}</div>}<div className="canvas-toolbar"><span><span className="tiny-dot" /> {flow.length ? `${flow.length} blokluk akış` : 'Taslak akış'}</span><button onClick={runFlow}><Zap size={14} /> {lang === 'en' ? 'Run' : 'Çalıştır'}</button></div>
      {flow.length ? <div className="flow-list">{flow.map((id, index) => { const plugin = pluginCatalog.find((p) => p.id === id); if (!plugin) return null; const Icon = plugin.icon; return <div className="flow-block" key={`${id}-${index}`}><span className="pipeline-number">{String(index + 1).padStart(2, '0')}</span><span className={`pipeline-icon ${index % 2 ? 'violet' : ''}`}><Icon size={15} /></span><div className="flow-block-copy"><b>{pluginLabel(plugin, lang)}</b><small>{pluginDesc(plugin, lang)}</small></div><span className="flow-block-actions"><button type="button" className="copy-button" aria-pressed={doneSteps.includes(index)} onClick={() => setDoneSteps((items) => items.includes(index) ? items.filter((x) => x !== index) : [...items, index])}>{doneSteps.includes(index) ? (lang === 'en' ? '✓ Done' : '✓ Tamamlandı') : (lang === 'en' ? 'Mark done' : 'Tamamla')}</button>{plugin.route && <button type="button" className="copy-button" onClick={() => { const last = readResults()[0]; if (last?.content) { try { localStorage.setItem('derinlik-studio-context', JSON.stringify({ from: last.type, content: last.content.slice(0, 2000), at: Date.now() })); } catch { /* yoksay */ } } onNavigate(plugin.route); }}>{lang === 'en' ? 'Open tool' : 'Aracı aç'}</button>}<button type="button" className="copy-button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={lang === 'en' ? 'Move up' : 'Yukarı taşı'}><ArrowUp size={13} /></button><button type="button" className="copy-button" onClick={() => move(index, 1)} disabled={index === flow.length - 1} aria-label={lang === 'en' ? 'Move down' : 'Aşağı taşı'}><ArrowDown size={13} /></button><button type="button" className="copy-button danger" onClick={() => setFlow((items) => items.filter((_, i) => i !== index))} aria-label={lang === 'en' ? 'Remove block' : 'Bloğu kaldır'}><Trash2 size={13} /></button></span></div>; })}</div>
      : <div className="canvas-grid"><div className="flow-node"><span className="node-icon teal"><Database size={16} /></span><div><b>Veri kaynağı</b><small>{lang === 'en' ? 'No blocks yet' : 'Henüz blok eklenmedi'}</small></div><span className="node-port" /></div><div className="flow-wire" /><div className="flow-node"><span className="node-icon violet"><Sparkles size={16} /></span><div><b>{lang === 'en' ? 'Model' : 'Model'}</b><small>{lang === 'en' ? 'Add a plugin block from the left' : 'Soldan bir eklenti bloğu ekle'}</small></div><span className="node-port" /></div><div className="flow-wire" /><div className="flow-node"><span className="node-icon amber"><BarChart3 size={16} /></span><div><b>{lang === 'en' ? 'Evaluation' : 'Değerlendirme'}</b><small>{lang === 'en' ? 'Connects to the Outputs screen' : 'Sonuçlar ekranına bağlanır'}</small></div></div></div>}
      <div className="canvas-empty"><Blocks size={18} /> {lang === 'en' ? 'Click <b>Open tool</b> on blocks to go to the relevant screen; finished jobs are saved to Outputs. If you close a plugin, it is removed from the palette and the flow.' : 'Bloklardaki <b>Aracı aç</b> ile ilgili ekrana gidersin; tamamlanan işler Sonuçlar&apos;a kaydedilir. Bir eklentiyi kapatırsan paletten ve akıştan kaldırılır.'}</div>
    </div></div>
  </>;
}

// Referenced only for icon set completeness in some catalogs
export const studioIcons = { MessageSquareText, FileImage, Video };
