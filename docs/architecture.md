# Derinlik — Mimari Not

## Katmanlar

```
Tarayıcı (React 19, Vite)          — PWA, statik Pages
   │  /api/* fetch
   ▼
Yerel motor (Python stdlib)         — 127.0.0.1:8765 — standalone process
   │  subprocess/HTTP
   ▼
Ollama (metin/görüntü modelleri) + Whisper CLI
```

- **Yalnızca yerel**: yerel motor ve Ollama yalnızca `127.0.0.1` üzerinde; Pages'de statik arayüz çalışır, model çalıştırmak için kullanıcının bilgisayarı gerekir.
- **State**: konuşma geçmişi, son sonuçlar, tahmin geçmişi, kayıtlı öneriler — hepsi `localStorage`. Sunucuya veri/dosya sızdırılmaz. Motor modellerini `~/.derinlik/models` altında JSON olarak yazar (`DERINLIK_MODELS_DIR` ile değişir, izinsiz path traversal'a karşı doğrulanır).

## Uç noktaları (v0.10)

| Uç nokta | Metot | Not |
|---|---|---|
| `/api/health` | GET | Sürüm + Ollama/Whisper kapasitesi |
| `/api/models` | GET | Ollama modeli listesi |
| `/api/models/delete` | POST | Ollama modeli silme |
| `/api/pull` | POST | Ollama indirme — NDJSON akışı |
| `/api/chat` / `/api/chat/stream` | POST | Metin — NDJSON akış ile |
| `/api/vision` / `/api/vision/stream` | POST | Görüntü — NDJSON akış (token/süre) |
| `/api/train` / `/api/train/stream` | POST | Tarayıcı/motor MLP eğitimi — NDJSON epoch akışı |
| `/api/transcribe` | POST | Ses — dosya/mikrofon → Whisper txt/srt/vtt |
| `/api/saved-models` | GET | Saklanan modeller |
| `/api/models/save` | POST | Son eğitimi sakla (doğrulanan model id) |
| `/api/models/remove` | POST | Kayıtlı modeli sil |
| `/api/models/rename` | POST | Kayıtlı modeli yeniden adlandır |
| `/api/predict` / `/api/predict/batch` | POST | Tek/toplu tahmin (CSV) |

## Akış örnekleri

- **Sohbet**: ChatPage → `/api/chat/stream` → NDJSON `{type:"token"|"done"|"error"}` akışı → sonuç `localStorage`.
- **Görüntü**: VisionPage → `/api/vision/stream` → `response` + token/süre bilgisi.
- **Eğitim**: TrainingPage → `/api/train/stream` → `epoch` akışı → zaman/kayıp grafiği → `/api/models/save` → `/api/predict` (tek) ve `/api/predict/batch` (CSV).
- **Kapsam**: veri akışı hiçbir sunucuya/GitHub'a gönderilmez; tarayıcı `/api/*` isteklerini yerel motora proxy eder (`npm run dev`).
