import { useEffect, useState } from 'react';
import { Check, Copy, Power, Globe } from 'lucide-react';
import { useLang } from '../i18n.js';

export function CopyButton({ text, label = null }) {
  const lang = useLang();
  label = label ?? (lang === 'en' ? 'Copy' : 'Kopyala');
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
  return <button type="button" className="copy-button" onClick={copy} aria-live="polite" title={label}>{copied ? <Check size={13} /> : <Copy size={13} />}{copied ? (lang === 'en' ? 'Copied' : 'Kopyalandı') : label}</button>;
}

export function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function renderInline(text, keyPrefix) {
  const parts = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:[^)\s]+\))/g;
  let last = 0; let match; let i = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith('**')) parts.push(<strong key={`${keyPrefix}-${i}`}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith('`')) parts.push(<code key={`${keyPrefix}-${i}`} className="md-code">{token.slice(1, -1)}</code>);
    else { const m = token.match(/\[([^\]]+)\]\((https?:[^)\s]+)\)/); parts.push(<a key={`${keyPrefix}-${i}`} href={m[2]} target="_blank" rel="noreferrer">{m[1]}</a>); }
    last = match.index + token.length; i += 1;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export function MarkdownText({ text }) {
  const blocks = String(text ?? '').split(/```/);
  return <>{blocks.map((block, bi) => {
    if (bi % 2 === 1) {
      const code = block.replace(/^[a-zA-Z0-9_-]*\n/, '');
      return <pre key={bi} className="md-pre"><code>{code}</code></pre>;
    }
    return block.split('\n').map((line, li) => {
      const key = `${bi}-${li}`;
      const heading = line.match(/^(#{1,3})\s+(.*)$/);
      if (heading) { const Tag = heading[1].length === 1 ? 'h3' : 'h4'; return <Tag key={key} className="md-h">{renderInline(heading[2], key)}</Tag>; }
      if (/^\s*[-*]\s+/.test(line)) return <div key={key} role="listitem" className="md-li">• {renderInline(line.replace(/^\s*[-*]\s+/, ''), key)}</div>;
      if (/^\s*\d+[.)]\s+/.test(line)) return <div key={key} className="md-li">{renderInline(line, key)}</div>;
      if (!line.trim()) return <div key={key} className="md-gap" />;
      return <div key={key} className="md-line">{renderInline(line, key)}</div>;
    });
  })}</>;
}

export function EngineOfflineHint({ engine }) {
  const lang = useLang();
  if (engine) return null;
  const en = lang === 'en';
  return <div className="engine-offline" role="status"><Power size={15} /><div><b>{en ? 'Local engine is off' : 'Yerel motor kapalı'}</b><p>{en ? 'Start it in a terminal inside the project folder, then this screen connects automatically:' : 'Proje klasöründe bir terminalde başlat; bu ekran otomatik bağlanır:'}</p><code>python engine/server.py</code></div><CopyButton text="python engine/server.py" label={en ? 'Copy start command' : 'Başlatma komutunu kopyala'} /></div>;
}

export function OfflineBanner({ lang, engine }) {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' ? !navigator.onLine : false);
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => { window.removeEventListener('online', sync); window.removeEventListener('offline', sync); };
  }, []);
  if (!offline) return null;
  return <div className="offline-banner" role="status" aria-live="polite">
    <Power size={15} />
    <div><b>{lang === 'en' ? 'Offline mode' : 'Çevrimdışı mod'}</b><span>{lang === 'en' ? 'Internet connection is lost. The interface runs from the service worker; real model replies need the local engine — it may still reach 127.0.0.1.' : 'İnternet bağlantısı kesildi. Arayüz servis işçisinden çalışıyor; gerçek model yanıtları için yerel motor gerekiyor — hâlâ 127.0.0.1 üzerinden erişebilir.'}</span></div>
    {!engine ? <CopyButton text="python engine/server.py" label={lang === 'en' ? 'Copy start command' : 'Başlatma komutunu kopyala'} /> : null}
  </div>;
}
