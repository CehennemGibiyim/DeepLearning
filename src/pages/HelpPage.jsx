import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CopyButton, PageHeading } from '../components/ui.jsx';
import { useLang } from '../i18n.js';

const GUIDES = [
  { title: 'Başlangıç: yerel motoru çalıştırma', body: 'Proje klasöründe iki terminal aç: (1) python engine/server.py  (2) npm run dev. Arayüz http://localhost:5173 adresinde açılır. Gerçek model yanıtları için Ollama kurulu olmalı ve bir model indirilmelidir: ollama pull qwen2.5:0.5b (metin) ve ollama pull qwen2.5vl:3b (görsel). Ses için: pip install openai-whisper. Motor yalnızca 127.0.0.1 üzerinde dinler.', command: 'python engine/server.py' },
  { title: 'Sohbet: akış, bağlam ve durdurma', body: 'Yerel Sohbet, yanıtı akışlı gösterir; önceki mesajlar bağlam olarak gönderilir (son 20 mesaj). Yanıtı Durdur ile kesebilir, Yeni sohbet ile temizleyebilirsin. Konuşma bu tarayıcıda saklanır; Ayarlar → Gizlilikten kapatabilir veya silebilirsin. ⌘K/Ctrl+K kütüphane aramasını açar, Esc menüyü kapatır.' },
  { title: 'Görüntü ve canlı kare analizi', body: 'Görüntü Analizi: dosya seç, sürükle-bırak veya Ctrl+V ile yapıştır (JPEG/PNG/WebP, 10 MB). Canlı Medya: kamera izniyle tek kare yakalayıp aynı görsel modele sorarsın; kare diske yazılmaz. İki ekran da Ollama görsel modeli (örn. qwen2.5vl:3b) ister.' },
  { title: 'Eğitim: CSV, kNN ve yerel MLP', body: 'Eğitimler ekranında CSV yükle (5 MB / 5.000 satır) veya örnek veriyi dene. Hedef sütunu seç: görev türü otomatik algılanır. Tarayıcı modu kNN (k=5), Yerel motor modu saf Python MLP eğitimi çalıştırır (epoch/gizli birim/öğrenme oranı ayarlanır, kayıp eğrisi çizilir). Ayrıca kümeleme ve zaman serisi araçları da aynı ekrandadır.' },
  { title: 'Ses: deşifre ve seslendirme', body: 'Ses İşleme ekranı Whisper CLI kuruluysa dosya veya mikrofon kaydını metne çevirir; kurulu değilse motor bunu açıkça bildirir. Metni seslendirme, tarayıcının yerleşik seslendirmesini kullanır ve ek kurulum istemez.' },
  { title: 'Sonuçlar, gizlilik ve sorun giderme', body: 'Tamamlanan işler Sonuçlar ekranında saklanır (filtre, kopyala, sil, JSON dışa aktar). "Motor çalışmıyor" görürsen Ayarlar → Bağlantıyı test et; motor terminalde açık olmalı. "Model yok" görürsen ilgili ollama pull komutunu çalıştırıp sayfayı yenile. Tüm yerel verileri Ayarlar → Gizlilikten silebilirsin.' },
];

export function HelpPage() {
  const lang = useLang();
  const [open, setOpen] = useState(0);
  return <><PageHeading eyebrow={lang === 'en' ? 'SUPPORT' : "DESTEK"} title={lang === 'en' ? 'Help and guides' : "Yardım ve rehberler"} description={lang === 'en' ? 'Setup, usage and troubleshooting guides. Everything runs locally.' : "Kurulum, kullanım ve sorun giderme rehberleri. Her şey yerel çalışır; verin bilgisayarında kalır."} />
    <div className="help-list">{GUIDES.map((guide, i) => <article className="result-card" key={guide.title}><button type="button" className="help-toggle" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}><b>{guide.title}</b><ChevronDown size={16} className={open === i ? 'rotated' : ''} /></button>{open === i && <><p className="result-content">{guide.body}</p>{guide.command && <span className="registry-install"><code>{guide.command}</code><CopyButton text={guide.command} label="Kopyala" /></span>}</>}</article>)}</div>
  </>;
}
