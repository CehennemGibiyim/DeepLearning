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

## Uç nokta detayları (req/body)

### `/api/health` (GET)
```json
{ "status": "ready", "service": "derinlik-local-engine", "version": "0.10.0",
  "ollama": { "available": true, "models": [...] },
  "whisper": { "available": false } }
```

### `/api/train/stream` (POST) — NDJSON
Req: `{ "rows": [{...}], "target": "sinif", "epochs": 60, "hidden_units": 8, "learning_rate": 0.05, "test_size": 0.2 }`
Akış (her satır bir NDJSON nesnesi):
```json
{"type":"progress","epoch":1,"epochs":60,"loss":0.69,"is_regression":false}
...
{"type":"done","model":"mlp","task_type":"Sınıflandırma","target":"sinif",
 "features":["onemli","gurultu"],"train_rows":48,"test_rows":12,"confusion":{...},
 "cross_validation":{...},"metrics":{...},"baseline":{...},"final_loss":0.32,
 "loss_history":[...],"model_weights":{...},"test_predictions":[...],
 "feature_importance":[...],"epochs":60}
```
İptal: istemci kapatır → sunucu akışı keser (iptal hata sinyali).

### `/api/models/save` → `/api/models/remove` → `/api/models/rename`
Req: `{ "model_id": "sinav-modeli", "weights": { "w1": [[...]], "b1": [...], "w2": [[...]], "b2": [...], "means": [...], "sds": [...], "features": [...], "labels": [...] } }`
Model kimliği `^[A-Za-z0-9_-]{1,64}$` ile doğrulanır; sunucu `~/.derinlik/models/{id}.json` içinde saklar.

### `/api/predict` (POST)
Req: `{ "model_id": "sinav-modeli", "features": { "onemli": 9, "gurultu": 1 } }`
Yanıt: `{ "model_id": "sinav-modeli", "prediction": "evet", "probabilities": { "hayir": 0.21, "evet": 0.79 } }` (regresesyon: doğrusal değer)

### `/api/saved-models` (GET)
`{ "models": [{ "id": "...", "features": [...], "labels": [...], "is_regression": false, "size_bytes": 12345 }], "total_bytes": 12345 }`

## Dış kaynağın sınırı

Bu repo hiçbir dış API'ye bağlı değildir; GitHub Pages yalnızca statik arayüzü sunar. Model yanıtları yalnızca **bilgisayarda kurulu Ollama/Whisper** ile gerçekleşir; Pages'de gerçek sonuç alınamaz.
