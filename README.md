# Derinlik

Derinlik, farklı derin öğrenme görevlerini tek bir yerel çalışma alanında toplamayı hedefleyen web arayüzü prototipidir.

## Şu anki aşama: Yerel motor, akışlı sohbet, görsel/canlı analiz, eğitim deneyi ve sonuç geçmişi

Arayüzde Genel Bakış, Model Kütüphanesi, Hızlı İşlem sihirbazı, AI Stüdyosu, Görüntü Analizi, Canlı Medya, Eğitimler, Sonuçlar, Yerel Sohbet ve Ayarlar ekranları bulunur. Katalog kartlarında lisans/kaynak/donanım bilgisini gösteren kayıt defteri paneli vardır; bilgisayarda gerçekten kurulu modeller ayrı bir listede Ollama'dan sorgulanır.

Özellikler:
- **Yerel Sohbet:** Akışlı yanıt, çok turlu bağlam, durdurma, sistem promptu + temperature ayarları, metin araçları (özet/çeviri/duygu/anahtar bilgi/kod/plan) ve belgeyle sohbet (.txt/.md, parça eşleştirmeli bağlam).
- **Görüntü Analizi:** Dosya seçimi, sürükle-bırak ve Ctrl+V yapıştırma; hazır sorular; token/süre bilgisi.
- **Canlı Medya:** İzinli webcam veya video dosyasından kare yakalama ve yerel görsel modelle analiz (kare diske yazılmaz).
- **Ses İşleme (TTS dahil):** Tarayıcı seslendirmesiyle metin → ses.
- **Ses İşleme:** Whisper CLI kuruluysa dosya/mikrofon kaydından yerel deşifre (`/api/transcribe`); kurulu değilse motor kapasiteyi sağlık yanıtında açıkça bildirir, sahte metin üretmez.
- **Eğitimler:** CSV içe aktarma, istatistikler, kNN ve yerel MLP deneyi (kayıp eğrisi, epoch/gizli birim/öğrenme oranı ayarları, 5 katlı çapraz doğrulama, permütasyon özellik önemi, test tahminleri CSV/JSON dışa aktarma), karmaşıklık matrisi; ayrıca k-means kümeleme, z-skoru anomali tespiti ve zaman serisi tahmini (trend + hareketli ortalama). Akışlı (NDJSON) eğitim ilerleme çubuğu ve iptal desteği.
- **Sonuçlar:** Sohbet, görsel ve eğitim sonuçları tarayıcıda saklanır; filtreleme, kopyalama, silme ve JSON dışa aktarma.
- **Kanıt kayıtları:** Eğitim sonuçları (ve ardından kayıtlı model tahminleri) `derinlik/evidence/v1` şemasıyla bir kanıt kayıt dosyasına dönüştürülür; tarayıcıda saklanır ve hem JSON hem Markdown olarak indirilebilir. Sonuçlar ekranında listelenir; ayıklama/boş durumlarda görünen kanıtlar silinebilir/indirilebilir.
- **Kayıtlı modeller:** Son eğitimi `~/.derinlik/models` altında saklama, tek tahmin (olasılık/güven uyarısı dahil), CSV toplu tahminler, yeniden adlandırma/silme ve zaman serisi tahmin geçmişi (nokta grafiği + etiket dağılımı).
- **Kısayollar:** ⌘K/Ctrl+K arama, Esc kapatma; CI her push/PR'da motor testleri ve web derlemesini çalıştırır.

Python yerel motoru (v0.10) standart kütüphane ile `/api/health`, `/api/models`, `/api/models/delete`, `/api/pull` (akışlı indirme), `/api/chat`, `/api/chat/stream`, `/api/vision`, `/api/vision/stream`, `/api/train`, `/api/train/stream` (epoch bazında NDJSON ilerleme), `/api/transcribe`, `/api/saved-models`, `/api/models/save`, `/api/models/remove`, `/api/models/rename`, `/api/predict`, `/api/predict/batch` ve `/api/transcribe` uç noktalarını sunar. Uygulama PWA olarak kurulabilir ve çevrimdışı açılabilir (model çalışması için yerel motor gerekir). Sohbet akışlı (NDJSON) çalışır, önceki mesajları bağlam olarak gönderir; konuşma geçmişi yalnızca tarayıcının yerel depolamasında saklanır. Metin ve görsel istekleri yalnızca bilgisayarda kurulu Ollama modeline iletilir. Görsel analizi JPEG, PNG ve WebP dosyalarını destekler, dosya başına 10 MB sınırı uygular ve görselleri diske yazmaz. Ollama ya da uygun model kurulu değilse arayüz bunu bildirir; sahte yanıt üretmez. Servis varsayılan olarak yalnızca `127.0.0.1:8765` üzerinde dinler. Model ağırlıkları ve kullanıcı dosyaları Git'e eklenmez.

## Mimari

`docs/architecture.md` — katmanlar, uç nokta yüzeyi (v0.10) ve veri akışlarının açıklaması.

## Geliştirme ortamında çalıştırma

Gereksinimler: Node.js 20+ ve Python 3.10+. Gerçek yerel sohbet için ayrıca Ollama ve Ollama'da yüklü bir model gerekir.

İki terminal açın; proje klasöründe:

```bash
# Terminal 1 — yerel API
python engine/server.py

# Terminal 2 — web arayüzü
npm install
npm run dev
```

Arayüz `http://localhost:5173` adresinde açılır ve `/api` çağrılarını yerel motora proxy eder. GitHub Pages yalnızca web arayüzünü sunar; statik Pages sunucusu Python/Ollama çalıştırmaz. Sohbet ve görsel işleme için uygulama ile yerel motoru kullanıcının bilgisayarında çalıştırmak gerekir. Pages derlemesi proje alt yolu `/DeepLearning/` için Actions iş akışında yapılandırılmıştır; depo politikası dağıtımı yalnızca `main` dalına izin verdiğinden bu daldaki değişiklikler `main` ile birleştirildiğinde site derlenip yayımlanır. Küçük bir Ollama modeli için, Ollama kurulu/çalışıyor durumdayken:

```bash
ollama pull qwen2.5:0.5b
```

Görsel analiz için Ollama'da görsel anlama destekli bir model gerekir. Örneğin:

```bash
ollama pull qwen2.5vl:3b
```

Sonra **Yerel Sohbet** veya **Görüntü Analizi** bölümünü açıp indirilen modeli seçin; görsel analizinde görsel model desteği olan bir model kullanın. Model lisansını ve donanım gereksinimlerini kontrol edin.

Kontroller:

```bash
python -m unittest discover -s engine -p 'test_*.py' -v   # Python motor testleri
npm test                                                   # Node + bileşen (vitest) testleri
node scripts/contrast.mjs                                   # WCAG AA kontrast denetimi (fail-on-error)
npm run build                                               # derleme
npm run test:e2e                                            # Playwright e2e (npx playwright install chromium)
```

E2E: `test/e2e/` altında tarayıcı senaryoları vardır; yerelde çalıştırmak için tarayıcı indirme gerekir (`npx playwright install chromium`). CI'da `Tarayıcı e2e (Playwright)` job'ı çalışır (`continue-on-error` ile non-blocking); sandbox tarayıcı indirme engeliyle bu ilgilenmez — PR'larda e2e'nin gerçek geçip geçmediğini tarayıcı indirme yetkisi olan runner'da doğrulayın.

Bağımlılık güvenliği: `npm audit` 0 açık raporlar (vitest 5.1.2 ve happy-dom 21.0.4 — geliştirme ortamı; üretim paketine dahil olmaz).

## Geliştirme sırası

1. Birleşik arayüz ve gezinme yapısı. **Tamamlandı.**
2. Yerel çalışma motoru, API sağlık kontrolü ve Ollama model keşfi. **Tamamlandı.**
3. Ollama üzerinden gerçek yerel metin çıkarımı için sohbet arayüzü. **Akışlı yanıt, çok turlu bağlam, durdurma ve tarayıcıda geçmiş saklama tamamlandı; bu çalışma ortamında Ollama/model yüklü değilse gerçek çıkarım kullanıcı bilgisayarında çalıştırılır.**
4. Ollama görsel modeline yerel görsel gönderme ve analiz sonucu alma. **Arayüz/API hazır; gerçek çalışma için `qwen2.5vl:3b` gibi uyumlu bir model kurulu olmalı.**
5. Veri seti içe aktarma, eğitim deneyi, ilerleme ve sonuç saklama. **Tamamlandı: tarayıcı kNN deneyi + yerel motorda saf Python MLP eğitimi (`POST /api/train`, kayıp eğrisi, epoch/gizli birim/öğrenme oranı ayarları).**
6. Canlı medya iş akışları, model kayıt defteri ve eklenti sistemi. **Tamamlandı: canlı kamera karesi analizi, model kayıt defteri (lisans/kaynak/donanım) ve AI Stüdyosu eklenti sistemi (aç/kapat, akış oluşturma, tarayıcıda saklama).**

## Proje yapısı

```text
engine/          Python yerel motoru (yalnızca standart kütüphane; server.py + training.py MLP) ve testleri
src/App.jsx      Uygulama kabuğu: gezinme, motor durumu, kısayollar
src/pages/       Ekranlar (Home, Library, Quick, Chat, Vision, Studio, Live, Training, Outputs, Settings)
src/components/  Paylaşılan bileşenler (kopyala butonu, sayfa başlığı)
src/lib/         Sonuç geçmişi ve kanıt kayıtları yardımcıları (results.js, evidence.js)
src/data.jsx     Model kataloğu (kayıt defteri bilgileriyle) ve gezinme verisi
.github/workflows/  CI (test + kontrast + build; e2e non-blocking) ve GitHub Pages dağıtımı
test/e2e/         Playwright e2e senaryoları (tarayıcı yüklü ortamda)
scripts/          Manuel WCAG kontrast denetleyicisi (contrast.mjs)
docs/architecture.md  Katmanlar, uç nokta yüzeyi, veri akışı ve veri yönetimi (localStorage anahtarları)
docs/accessibility.md  Erişilebilirlik denetimi (kontrast, focus, kilitsiz aramalar)
```

## Tasarım ilkeleri

- Öncelik bilgisayarda yerel çalıştırma ve kullanıcı onayıdır.
- Büyük model ağırlıkları ve veri setleri Git'e eklenmez.
- Her entegrasyonun kod lisansı ile model/ağırlık lisansı ayrı ayrı kontrol edilir.
- Model çalıştırılmadan önce donanım ve depolama gereksinimleri gösterilir.
- Dış kaynak projeler doğrudan kopyalanmak yerine belgelenmiş entegrasyonlarla eklenir.
