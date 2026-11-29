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

VERSION = "0.2.0"
HOST = "127.0.0.1"
PORT = int(os.environ.get("DERINLIK_PORT", "8765"))
OLLAMA_BASE_URL = os.environ.get("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
MAX_MESSAGE_LENGTH = 8_000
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
    }


def run_chat(model: str, message: str) -> dict[str, Any]:
    if not isinstance(model, str) or not model.strip():
        raise ValueError("Bir yerel model seçmelisin.")
    if not isinstance(message, str) or not message.strip():
        raise ValueError("Mesaj boş olamaz.")
    if len(message) > MAX_MESSAGE_LENGTH:
        raise ValueError(f"Mesaj en fazla {MAX_MESSAGE_LENGTH} karakter olabilir.")

    installed = {item["name"] for item in local_models()}
    if model not in installed:
        raise LookupError("Bu model Ollama üzerinde yüklü değil. Önce modeli yerel olarak indir.")

    try:
        result = _ollama_request(
            "/api/chat",
            {"model": model, "messages": [{"role": "user", "content": message}], "stream": False},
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


def run_vision(model: str, prompt: str, image_data: str, mime_type: str) -> dict[str, Any]:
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

    def do_POST(self) -> None:  # noqa: N802 - BaseHTTPRequestHandler API
        if self.path not in {"/api/chat", "/api/vision"}:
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
            if self.path == "/api/chat":
                result = run_chat(payload.get("model"), payload.get("message"))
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
