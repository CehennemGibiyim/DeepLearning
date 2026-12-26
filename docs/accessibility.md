# Erişilebilirlik Denetimi

Bu belge, uygulamanın erişilebilirlik durumu için 2026-11-30 taramasını ve henüz eksik olan noktaları özetler. Uygulama iki tema (koyu/açık) ve biri beta olan açık temaya sahiptir (`Ayarlar → Görünüm`).

## Gözden geçirme sonuçları

### Kontrast (WCAG AA, normal metin ≥ 4.5:1)
Denetim `scripts/contrast.mjs` ile yapılmıştır (CI'ye bağlı değil; manuel çalıştırılır: `node scripts/contrast.mjs`).

| Çift | Değer | AA |
|---|---|---|
| Ana gövde metni (koyu) | 16.1:1 | ✓ |
| Başlıklar (h1, koyu/açık) | 17.2 / 14.7:1 | ✓ |
| Paragraflar / muted (koyu) | 5.1–6.8:1 | ✓ |
| Nav pasif / aktif (koyu) | 6.4 / 7.7:1 | ✓ |
| Nav pasif / aktif (açık) | 7.3 / 5.1:1 | ✓ |
| Nav grup etiketi | 6.1:1 | ✓ |
| Birincil buton (beyaz) | 5.1:1 (mor) · 6.0:1 (mavi) · 5.3:1 (yeşil) | ✓ |
| İkincil buton (koyu/açık) | 10.4 / 8.1:1 | ✓ |
| Eyebrow (koyu/açık) | 6.4 / 5.5:1 | ✓ |
| Toast (koyu/açık) | 12.4 / 15.5:1 | ✓ |
| Offline banner (açık) | 8.7 / 6.6:1 | ✓ |
| Düşük güven (açık) | 6.6:1 | ✓ |

Önceki düzeltmeler: `button-primary` arka planı `#8667f3 → #7254e8`, mavi vurgu `#4f7de0 → #3a5cc4`, yeşil vurgu `#2e9e77 → #1d7a5c`, grup etiketi `#656d7b → #8a93a5`, açık tema eyebrow `#9b85ed → #5b3df0`. Bu değişiklikler önceden 2.7–4.0:1 olan değerleri AA'ya taşır.

### Hareket (reduce-motion)
`html.reduce-motion` sınıfı ve `prefers-reduced-motion: reduce` media query ile animasyonlar kapatılır (`/styles.css` — `.reduce-motion *` / `body *` iptali uygulanmış).

### Odak ve klavye
- Skip link: `<a href="#page-content">` ana içeriği atlar; hedef `#page-content` tabIndex={-1} ile odaklanabilir (iframeless skip-link deseni).
- `button:focus-visible` / `input:focus-visible` — `outline: 2px solid #9d83ff; outline-offset: 2px`.
- `aria-current="page"` aktif gezinme öğesi (App sidebar).
- Escape butonu: mobile menüyü kapatır, toast'ı temizler (App keydown).
- Güçlü başlık hiyerarşisi: `h1` sayfa başlığı (PageHeading), `h2` bölümler.
- İkonlu butonlar: `aria-label` veya `title` taşır (örn. topbar, mobile menu, modal scrim).
- Modallar yoktur: kompakt açık/menü yoktur, focus-trap uygulanmasına gerek yoktur. Toast `role="status"` + `aria-live="polite"`.

### Sınırlamalar (açık tema)
- **Açık tema beta'dır**: bazı grafik alanları (çizimler, `.canvas`, video önizleme) bilinçli olarak koyu kalabilir; tema çoğunlukla düzeltilmiştir ancak tam denetim yapılmamıştır.
- Bağımsız kısayollar ve klavye odak verileri e2e ile doğrulanmaya başlamıştır (`test/e2e/` — e2e'ler tarayıcı yüklenemediği için **bu ortamda koşturulmamış**; CI'da `.github/workflows/ci.yml` yüklenir).

### Eksikler / sıradaki adımlar
- E2E testleriyle odak adımlarını ve skip-link davranışını tarayıcıda doğrulamak (CI).
- Açık temada tüm grafik/canvas alanlarını denetlemek.
- Kontrast otomatik kontrol aracı (`scripts/contrast.mjs`) CI'ye bağlanabilir.
