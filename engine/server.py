"""Local API bridge for Derinlik and Ollama. Uses only the Python standard library."""

from __future__ import annotations

import base64
import binascii
import json
import os
import platform
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from typing import Any

from training import train_model, save_model, list_saved_models, predict_saved, predict_batch, delete_saved_model, rename_saved_model
import training as _training
_training.MODEL_DIR = os.environ.get("DERINLIK_MODELS_DIR") or None
from transcribe import transcribe, whisper_info

VERSION = "0.10.0"
HOST = "127.0.0.1"
PORT = int(os.environ.get("DERINLIK_PORT", "8765"))
OLLAMA_BASE_URL = os.environ.get("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
MAX_MESSAGE_LENGTH = 8_000
MAX_HISTORY_MESSAGES = 20
MAX_HISTORY_CHARS = 32_000
MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_REQUEST_BYTES = 15 * 1024 * 1024
SUPPORTED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
OLLAMA_TIMEOUT_SECONDS = 1.0


def _ollama_request(path: str, payload: dict[str, Any] | None = None, timeout: float = OLLAMA_TIMEOUT_SECONDS) -> dict[str, Any]:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    request = urllib.request.Request(
        f"{OLLAMA_BASE_URL}{path}",
        data=data,
        headers={"Content-Type": "application/json"} if data is not None else {},
        method="POST" if data is not None else "GET",
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))


def _ollama_stream_request(path: str, payload: dict[str, Any], timeout: float = 300):
    """Open a streaming Ollama request; caller iterates newline-delimited JSON."""
    data = json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        f"{OLLAMA_BASE_URL}{path}",
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    return urllib.request.urlopen(request, timeout=timeout)


def local_models() -> list[dict[str, Any]]:
    """Return installed Ollama model metadata, or an empty list if it is offline."""
    try:
        result = _ollama_request("/api/tags")
    except (OSError, TimeoutError, urllib.error.URLError, json.JSONDecodeError):
        return []
    models = result.get("models", [])
    return [
        {
            "name": item.get("name", ""),
            "size_bytes": item.get("size", 0),
            "modified_at": item.get("modified_at"),
            "family": (item.get("details") or {}).get("family"),
            "parameter_size": (item.get("details") or {}).get("parameter_size"),
            "quantization": (item.get("details") or {}).get("quantization_level"),
        }
        for item in models
        if item.get("name")
    ]


def health() -> dict[str, Any]:
    models = local_models()
    ollama_available = False
    try:
        _ollama_request("/api/version")
        ollama_available = True
    except (OSError, TimeoutError, urllib.error.URLError, json.JSONDecodeError):
        pass
    return {
        "service": "derinlik-local-engine",
        "version": VERSION,
        "status": "ready",
        "platform": platform.system(),
        "python": platform.python_version(),
        "cpu_threads": os.cpu_count(),
        "ollama": {
            "available": ollama_available,
            "base_url": OLLAMA_BASE_URL,
            "models": models,
        },
        "whisper": whisper_info(),
    }


def _chat_options(options: Any) -> tuple[dict[str, Any], str | None]:
    if options is None:
        return {}, None
    if not isinstance(options, dict):
        raise ValueError("Sohbet ayarları bir nesne olmalı.")
    cleaned: dict[str, Any] = {}
    system = options.get("system")
    if system is not None:
        if not isinstance(system, str) or len(system) > 2_000:
            raise ValueError("Sistem promptu en fazla 2.000 karakter olabilir.")
        system = system.strip() or None
    else:
        system = None
    for key, low, high in (("temperature", 0.0, 2.0), ("top_p", 0.0, 1.0)):
        value = options.get(key)
        if value is not None:
            if not isinstance(value, (int, float)) or not low <= float(value) <= high:
                raise ValueError(f"{key} {low}-{high} arasında olmalı.")
            cleaned[key] = float(value)
    return cleaned, system


def _chat_messages(model: str, message: str, history: Any = None, system: str | None = None) -> list[dict[str, str]]:
    if not isinstance(model, str) or not model.strip():
        raise ValueError("Bir yerel model seçmelisin.")
    if not isinstance(message, str) or not message.strip():
        raise ValueError("Mesaj boş olamaz.")
    if len(message) > MAX_MESSAGE_LENGTH:
        raise ValueError(f"Mesaj en fazla {MAX_MESSAGE_LENGTH} karakter olabilir.")
    messages: list[dict[str, str]] = []
    if history is not None:
        if not isinstance(history, list):
            raise ValueError("Sohbet geçmişi bir liste olmalı.")
        for item in history[-MAX_HISTORY_MESSAGES:]:
            if not isinstance(item, dict) or item.get("role") not in {"user", "assistant"}:
                continue
            content = item.get("content")
            if isinstance(content, str) and content.strip():
                messages.append({"role": item["role"], "content": content[:MAX_MESSAGE_LENGTH]})
    if sum(len(item["content"]) for item in messages) > MAX_HISTORY_CHARS:
        while messages and sum(len(item["content"]) for item in messages) > MAX_HISTORY_CHARS:
            messages.pop(0)
    messages.append({"role": "user", "content": message})
    if system:
        messages.insert(0, {"role": "system", "content": system})
    return messages


def _require_installed(model: str) -> None:
    installed = {item["name"] for item in local_models()}
    if model not in installed:
        raise LookupError("Bu model Ollama üzerinde yüklü değil. Önce modeli yerel olarak indir.")


def delete_model(name: str) -> dict[str, Any]:
    if not isinstance(name, str) or not name.strip():
        raise ValueError("Silinecek model adını belirt.")
    installed = {item["name"] for item in local_models()}
    if name not in installed:
        raise LookupError("Bu model Ollama üzerinde yüklü değil.")
    data = json.dumps({"name": name}).encode("utf-8")
    request = urllib.request.Request(
        f"{OLLAMA_BASE_URL}/api/delete", data=data,
        headers={"Content-Type": "application/json"}, method="DELETE",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            response.read()
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:500]
        raise RuntimeError(f"Ollama silme isteği başarısız oldu ({exc.code}): {detail}") from exc
    except (OSError, TimeoutError, urllib.error.URLError) as exc:
        raise ConnectionError("Ollama yanıt vermedi. Yerel Ollama servisini kontrol et.") from exc
    return {"deleted": name}


def pull_model_events(name: str):
    """Yield Ollama pull progress events ({status, completed, total, ...})."""
    if not isinstance(name, str) or not name.strip() or len(name) > 200 or any(ch.isspace() for ch in name):
        raise ValueError("Geçerli bir model adı belirt (örn. qwen2.5:0.5b).")
    try:
        response = _ollama_stream_request("/api/pull", {"name": name, "stream": True}, timeout=3600)
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:500]
        raise RuntimeError(f"Ollama indirme isteği başarısız oldu ({exc.code}): {detail}") from exc
    except (OSError, TimeoutError, urllib.error.URLError) as exc:
        raise ConnectionError("Ollama yanıt vermedi. Yerel Ollama servisini kontrol et.") from exc
    with response:
        for raw_line in response:
            line = raw_line.decode("utf-8", errors="replace").strip()
            if not line:
                continue
            try:
                chunk = json.loads(line)
            except json.JSONDecodeError:
                continue
            if chunk.get("error"):
                raise RuntimeError(f"Ollama indirme hatası: {chunk['error']}")
            yield {
                "type": "progress",
                "status": chunk.get("status", ""),
                "completed": chunk.get("completed"),
                "total": chunk.get("total"),
            }
    yield {"type": "done", "model": name}


def run_chat(model: str, message: str, history: Any = None, options: Any = None) -> dict[str, Any]:
    cleaned_options, system = _chat_options(options)
    messages = _chat_messages(model, message, history, system)
    _require_installed(model)

    try:
        result = _ollama_request(
            "/api/chat",
            {"model": model, "messages": messages, "stream": False, **({"options": cleaned_options} if cleaned_options else {})},
            timeout=300,
        )
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:500]
        raise RuntimeError(f"Ollama isteği başarısız oldu ({exc.code}): {detail}") from exc
    except (OSError, TimeoutError, urllib.error.URLError, json.JSONDecodeError) as exc:
        raise ConnectionError("Ollama yanıt vermedi. Yerel Ollama servisini ve modelini kontrol et.") from exc

    message_result = result.get("message") or {}
    content = message_result.get("content")
    if not isinstance(content, str):
        raise RuntimeError("Yerel model geçerli bir yanıt döndürmedi.")
    return {
        "model": result.get("model", model),
        "content": content,
        "done": result.get("done", True),
        "total_duration_ns": result.get("total_duration"),
        "prompt_tokens": result.get("prompt_eval_count"),
        "completion_tokens": result.get("eval_count"),
    }


def stream_chat(model: str, message: str, history: Any = None, options: Any = None):
    """Yield {'type': 'token'|'done', ...} events from a streaming Ollama chat."""
    cleaned_options, system = _chat_options(options)
    messages = _chat_messages(model, message, history, system)
    _require_installed(model)
    try:
        response = _ollama_stream_request(
            "/api/chat",
            {"model": model, "messages": messages, "stream": True, **({"options": cleaned_options} if cleaned_options else {})},
            timeout=300,
        )
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:500]
        raise RuntimeError(f"Ollama isteği başarısız oldu ({exc.code}): {detail}") from exc
    except (OSError, TimeoutError, urllib.error.URLError) as exc:
        raise ConnectionError("Ollama yanıt vermedi. Yerel Ollama servisini ve modelini kontrol et.") from exc

    with response:
        for raw_line in response:
            line = raw_line.decode("utf-8", errors="replace").strip()
            if not line:
                continue
            try:
                chunk = json.loads(line)
            except json.JSONDecodeError:
                continue
            content = (chunk.get("message") or {}).get("content")
            if isinstance(content, str) and content:
                yield {"type": "token", "content": content}
            if chunk.get("done"):
                yield {
                    "type": "done",
                    "model": chunk.get("model", model),
                    "done": True,
                    "total_duration_ns": chunk.get("total_duration"),
                    "prompt_tokens": chunk.get("prompt_eval_count"),
                    "completion_tokens": chunk.get("eval_count"),
                }
                return


def _validate_vision(model: str, prompt: str, image_data: str, mime_type: str) -> None:
    if not isinstance(model, str) or not model.strip():
        raise ValueError("Bir yerel görsel model seçmelisin.")
    if not isinstance(prompt, str) or not prompt.strip():
        raise ValueError("Görüntü için bir soru yaz.")
    if len(prompt) > 4_000:
        raise ValueError("Görüntü sorusu en fazla 4.000 karakter olabilir.")
    if mime_type not in SUPPORTED_IMAGE_TYPES:
        raise ValueError("Yalnızca JPEG, PNG veya WebP görselleri destekleniyor.")
    if not isinstance(image_data, str) or not image_data:
        raise ValueError("İşlenecek görsel verisi bulunamadı.")
    try:
        image_bytes = base64.b64decode(image_data, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError("Görsel verisi geçerli Base64 değil.") from exc
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise ValueError("Görsel boyutu 10 MB sınırını aşıyor.")

    signatures = {
        "image/jpeg": image_bytes.startswith(b"\xff\xd8\xff"),
        "image/png": image_bytes.startswith(b"\x89PNG\r\n\x1a\n"),
        "image/webp": len(image_bytes) >= 12 and image_bytes[:4] == b"RIFF" and image_bytes[8:12] == b"WEBP",
    }
    if not signatures.get(mime_type, False):
        raise ValueError("Dosya içeriği seçilen görsel türüyle uyuşmuyor.")

    installed = {item["name"] for item in local_models()}
    if model not in installed:
        raise LookupError("Bu model Ollama üzerinde yüklü değil. Önce yerel bir görsel model indir.")



def run_vision(model: str, prompt: str, image_data: str, mime_type: str) -> dict[str, Any]:
    _validate_vision(model, prompt, image_data, mime_type)

    try:
        result = _ollama_request(
            "/api/chat",
            {"model": model, "messages": [{"role": "user", "content": prompt, "images": [image_data]}], "stream": False},
            timeout=300,
        )
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:500]
        raise RuntimeError(f"Ollama görsel isteği başarısız oldu ({exc.code}): {detail}") from exc
    except (OSError, TimeoutError, urllib.error.URLError, json.JSONDecodeError) as exc:
        raise ConnectionError("Ollama yanıt vermedi. Yerel servisi ve görsel modelini kontrol et.") from exc

    message_result = result.get("message") or {}
    content = message_result.get("content")
    if not isinstance(content, str):
        raise RuntimeError("Yerel görsel model geçerli bir yanıt döndürmedi.")
    return {
        "model": result.get("model", model),
        "content": content,
        "done": result.get("done", True),
        "total_duration_ns": result.get("total_duration"),
        "prompt_tokens": result.get("prompt_eval_count"),
        "completion_tokens": result.get("eval_count"),
    }



def stream_vision(model: str, prompt: str, image_data: str, mime_type: str):
    """Yield token/done events for a streaming vision chat."""
    _validate_vision(model, prompt, image_data, mime_type)
    try:
        response = _ollama_stream_request(
            "/api/chat",
            {"model": model, "messages": [{"role": "user", "content": prompt, "images": [image_data]}], "stream": True},
            timeout=300,
        )
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:500]
        raise RuntimeError(f"Ollama görsel isteği başarısız oldu ({exc.code}): {detail}") from exc
    except (OSError, TimeoutError, urllib.error.URLError) as exc:
        raise ConnectionError("Ollama yanıt vermedi. Yerel servisi ve görsel modelini kontrol et.") from exc
    with response:
        for raw_line in response:
            line = raw_line.decode("utf-8", errors="replace").strip()
            if not line:
                continue
            try:
                chunk = json.loads(line)
            except json.JSONDecodeError:
                continue
            content = (chunk.get("message") or {}).get("content")
            if isinstance(content, str) and content:
                yield {"type": "token", "content": content}
            if chunk.get("done"):
                yield {"type": "done", "model": chunk.get("model", model), "done": True, "total_duration_ns": chunk.get("total_duration"), "prompt_tokens": chunk.get("prompt_eval_count"), "completion_tokens": chunk.get("eval_count")}
                return


class RequestHandler(BaseHTTPRequestHandler):
    server_version = "DerinlikLocalEngine/" + VERSION

    def log_message(self, fmt: str, *args: Any) -> None:
        print(f"[{self.log_date_time_string()}] {self.address_string()} {fmt % args}")

    def _send_json(self, status: int, body: dict[str, Any]) -> None:
        encoded = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(encoded)

    def do_GET(self) -> None:  # noqa: N802 - BaseHTTPRequestHandler API
        if self.path == "/api/health":
            self._send_json(200, health())
            return
        if self.path == "/api/saved-models":
            models = list_saved_models()
            self._send_json(200, {"models": models, "total_bytes": sum(m.get("size_bytes", 0) for m in models)})
            return
        if self.path == "/api/models":
            models = local_models()
            self._send_json(200, {"models": models, "provider_available": bool(models) or self._ollama_is_available()})
            return
        self._send_json(404, {"error": "Bu API yolu bulunamadı."})

    @staticmethod
    def _ollama_is_available() -> bool:
        try:
            _ollama_request("/api/version")
            return True
        except (OSError, TimeoutError, urllib.error.URLError, json.JSONDecodeError):
            return False

    @staticmethod
    def _origin_is_allowed(origin: str | None) -> bool:
        if not origin:
            return True  # CLI/local scripts are useful for diagnostics.
        parsed = urlsplit(origin)
        local_origin = parsed.scheme == "http" and parsed.hostname in {"localhost", "127.0.0.1"} and parsed.port == 5173
        preview_origin = parsed.scheme == "https" and bool(parsed.hostname) and parsed.hostname.endswith(".e2b.app")
        configured = {item.strip().rstrip("/") for item in os.environ.get("DERINLIK_ALLOWED_ORIGINS", "").split(",") if item.strip()}
        return local_origin or preview_origin or origin.rstrip("/") in configured

    def _stream_chat(self, payload: dict[str, Any]) -> None:
        try:
            events = stream_chat(payload.get("model"), payload.get("message"), payload.get("history"), payload.get("options"))
            first = next(events, None)
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)}); return
        except LookupError as exc:
            self._send_json(404, {"error": str(exc)}); return
        except ConnectionError as exc:
            self._send_json(503, {"error": str(exc)}); return
        except RuntimeError as exc:
            self._send_json(502, {"error": str(exc)}); return
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        try:
            for event in ([first] if first else []) :
                self.wfile.write((json.dumps(event, ensure_ascii=False) + "\n").encode("utf-8")); self.wfile.flush()
            for event in events:
                self.wfile.write((json.dumps(event, ensure_ascii=False) + "\n").encode("utf-8")); self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            return
        except (ConnectionError, RuntimeError) as exc:
            try:
                self.wfile.write((json.dumps({"type": "error", "error": str(exc)}, ensure_ascii=False) + "\n").encode("utf-8")); self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError):
                return

    def _stream_train(self, payload: dict[str, Any]) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        def emit(event) -> None:
            self.wfile.write((json.dumps(event, ensure_ascii=False) + "\n").encode("utf-8"))
            self.wfile.flush()
        try:
            result = train_model(payload, progress=lambda e: emit({"type": "progress", **e}))
            emit({"type": "done", **result})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except (ValueError, LookupError) as exc:
            try:
                emit({"type": "error", "error": str(exc)})
            except Exception:
                pass

    def _stream_vision(self, payload: dict[str, Any]) -> None:
        try:
            events = stream_vision(payload.get("model"), payload.get("prompt"), payload.get("image"), payload.get("mime_type"))
            first = next(events, None)
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)}); return
        except LookupError as exc:
            self._send_json(404, {"error": str(exc)}); return
        except ConnectionError as exc:
            self._send_json(503, {"error": str(exc)}); return
        except RuntimeError as exc:
            self._send_json(502, {"error": str(exc)}); return
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        try:
            for event in ([first] if first else []):
                self.wfile.write((json.dumps(event, ensure_ascii=False) + "\n").encode("utf-8")); self.wfile.flush()
            for event in events:
                self.wfile.write((json.dumps(event, ensure_ascii=False) + "\n").encode("utf-8")); self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            return

    def _stream_pull(self, payload: dict[str, Any]) -> None:
        try:
            events = pull_model_events(payload.get("name"))
            first = next(events, None)
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)}); return
        except ConnectionError as exc:
            self._send_json(503, {"error": str(exc)}); return
        except RuntimeError as exc:
            self._send_json(502, {"error": str(exc)}); return
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        try:
            for event in ([first] if first else []):
                self.wfile.write((json.dumps(event, ensure_ascii=False) + "\n").encode("utf-8")); self.wfile.flush()
            for event in events:
                self.wfile.write((json.dumps(event, ensure_ascii=False) + "\n").encode("utf-8")); self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            return
        except RuntimeError as exc:
            try:
                self.wfile.write((json.dumps({"type": "error", "error": str(exc)}, ensure_ascii=False) + "\n").encode("utf-8")); self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError):
                return

    def do_POST(self) -> None:  # noqa: N802 - BaseHTTPRequestHandler API
        if self.path not in {"/api/chat", "/api/chat/stream", "/api/vision", "/api/train", "/api/transcribe", "/api/pull", "/api/models/delete", "/api/vision/stream", "/api/models/save", "/api/predict", "/api/predict/batch", "/api/train/stream", "/api/models/remove", "/api/models/rename"}:
            self._send_json(404, {"error": "Bu API yolu bulunamadı."})
            return
        if not self._origin_is_allowed(self.headers.get("Origin")):
            self._send_json(403, {"error": "Bu yerel motor isteği güvenlik nedeniyle reddedildi."})
            return
        if self.headers.get_content_type() != "application/json":
            self._send_json(415, {"error": "İstek application/json biçiminde olmalı."})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0:
                self._send_json(400, {"error": "İstek gövdesi boş."})
                return
            if length > MAX_REQUEST_BYTES:
                self._send_json(413, {"error": "İstek gövdesi çok büyük. Görsel sınırı 10 MB."})
                return
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
            if not isinstance(payload, dict):
                self._send_json(400, {"error": "JSON isteği bir nesne olmalı."})
                return
            if self.path == "/api/models/save":
                result = save_model(payload.get("model_id"), payload.get("weights"), evidence=payload.get("evidence"))
            elif self.path == "/api/models/remove":
                result = delete_saved_model(payload.get("model_id"))
            elif self.path == "/api/models/rename":
                result = rename_saved_model(payload.get("model_id"), payload.get("new_id"))
            elif self.path == "/api/train/stream":
                self._stream_train(payload)
                return
            elif self.path == "/api/predict/batch":
                result = predict_batch(payload.get("model_id"), payload.get("rows"))
            elif self.path == "/api/predict":
                result = predict_saved(payload.get("model_id"), payload.get("features") or {})
            elif self.path == "/api/vision/stream":
                self._stream_vision(payload)
                return
            elif self.path == "/api/pull":
                self._stream_pull(payload)
                return
            elif self.path == "/api/models/delete":
                result = delete_model(payload.get("name"))
            elif self.path == "/api/transcribe":
                result = transcribe(payload)
            elif self.path == "/api/train":
                result = train_model(payload)
            elif self.path == "/api/chat/stream":
                self._stream_chat(payload)
                return
            elif self.path == "/api/chat":
                result = run_chat(payload.get("model"), payload.get("message"), payload.get("history"), payload.get("options"))
            else:
                result = run_vision(payload.get("model"), payload.get("prompt"), payload.get("image"), payload.get("mime_type"))
            self._send_json(200, result)
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Geçerli bir JSON isteği gönder."})
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
        except LookupError as exc:
            self._send_json(404, {"error": str(exc)})
        except ConnectionError as exc:
            self._send_json(503, {"error": str(exc)})
        except RuntimeError as exc:
            self._send_json(502, {"error": str(exc)})


def main() -> None:
    server = ThreadingHTTPServer((HOST, PORT), RequestHandler)
    server.daemon_threads = True
    print(f"Derinlik yerel motoru {HOST}:{PORT} adresinde çalışıyor.")
    print("Model çıkarımı için yerel Ollama kurulumu bekleniyor.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nYerel motor kapatılıyor...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
