# Derinlik

Derinlik, açık kaynak derin öğrenme araçlarını açıklamalı kütüphanede toplayan ve yerel model çalıştırma/eğitim akışlarını tek panelde sunmayı hedefleyen bir web çalışma alanıdır.

## Şu anki aşama: Yerel motor, metin ve görsel çıkarımı

Arayüzde Genel Bakış, Model Kütüphanesi, Hızlı İşlem sihirbazı, AI Stüdyosu, Görüntü Analizi, Canlı Medya, Eğitimler, Sonuçlar, Yerel Sohbet ve Ayarlar ekranları bulunur. Kütüphane; PyTorch/Transformers/Ollama, görüntü-ses-graf-zaman serisi araçları ve CNN/Transformer/U-Net/LLM gibi model ailelerini açıklayan 44 küratörlü kayıt içerir. Eğitim alanında 22 öğrenme yolu, 88 ders adımı ve yol başına çevrimdışı öz kontrol vardır; ders/checkpoint ilerlemesi tarayıcıda saklanır. Öz kontroller öğrenmeyi destekler, resmî sınav veya sertifika değildir. Kullanıcı seçerse en fazla 10 MB CSV tarayıcı içinde incelenebilir; dosya gönderilmez/kaydedilmez. CSV özeti henüz model eğitimi başlatmaz. Bu sayılar “tüm açık kaynakların eksiksiz listesi” iddiası değildir: her kayıt görev, lisans, bakım durumu ve yerel kullanım şartları kontrol edilerek genişletilir. Yerel yazılımı anahtarsız çalıştırma; ağırlık/veri indirme erişimi ve hosted API kullanımı ayrı gösterilir. Bazı checkpoint ve veri kümeleri hesap/onay isteyebilir; hosted servisler ayrıca ücretli olabilir. Gerçekten kurulu modeller ayrı olarak Ollama'dan sorgulanır.

Python yerel motoru standart kütüphane ile `/api/health`, `/api/models`, `/api/chat` ve `/api/vision` uç noktalarını sunar. Metin ve görsel istekleri yalnızca bilgisayarda kurulu Ollama modeline iletilir. Görsel analizi JPEG, PNG ve WebP dosyalarını destekler, dosya başına 10 MB sınırı uygular ve görselleri diske yazmaz. Ollama ya da uygun model kurulu değilse arayüz bunu bildirir; sahte yanıt üretmez. Servis varsayılan olarak yalnızca `127.0.0.1:8765` üzerinde dinler. Model ağırlıkları ve kullanıcı dosyaları Git'e eklenmez.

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
python -m unittest discover -s engine -p 'test_*.py' -v
npm run test:frontend
npm run build
```

## Geliştirme sırası

1. Birleşik arayüz ve gezinme yapısı. **Tamamlandı.**
2. Yerel çalışma motoru, API sağlık kontrolü ve Ollama model keşfi. **Tamamlandı.**
3. Ollama üzerinden gerçek yerel metin çıkarımı için sohbet arayüzü. **Bağlantı hazır; bu çalışma ortamında Ollama/model yüklü değilse gerçek çıkarım kullanıcı bilgisayarında çalıştırılır.**
4. Ollama görsel modeline yerel görsel gönderme ve analiz sonucu alma. **Arayüz/API hazır; gerçek çalışma için `qwen2.5vl:3b` gibi uyumlu bir model kurulu olmalı.**
5. Veri seti içe aktarma, eğitim deneyi, ilerleme ve sonuç saklama.
6. Canlı medya iş akışları, model kayıt defteri ve eklenti sistemi.

## Tasarım ilkeleri

- Öncelik bilgisayarda yerel çalıştırma ve kullanıcı onayıdır.
- Büyük model ağırlıkları ve veri setleri Git'e eklenmez.
- Her entegrasyonun kod lisansı ile model/ağırlık lisansı ayrı ayrı kontrol edilir.
- Model çalıştırılmadan önce donanım ve depolama gereksinimleri gösterilir.
- Dış kaynak projeler doğrudan kopyalanmak yerine belgelenmiş entegrasyonlarla eklenir.
