"""Optional Whisper transcription via a locally installed whisper CLI.

Uses only the standard library. If no whisper command is available the
engine reports the capability as unavailable instead of faking a result.
Set DERINLIK_WHISPER_CMD to override the executable name/path and
DERINLIK_WHISPER_MODEL to choose the model (default: tiny).
"""

from __future__ import annotations

import base64
import binascii
import os
import shutil
import subprocess
import tempfile
from typing import Any

MAX_AUDIO_BYTES = 10 * 1024 * 1024
SUPPORTED_AUDIO_TYPES = {
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/webm": ".webm",
    "audio/ogg": ".ogg",
    "audio/mp4": ".m4a",
    "audio/x-m4a": ".m4a",
}


def whisper_command() -> str | None:
    configured = os.environ.get("DERINLIK_WHISPER_CMD", "").strip()
    if configured:
        return configured if shutil.which(configured) or os.path.exists(configured) else None
    for candidate in ("whisper", "whisper-cpp", "faster-whisper"):
        found = shutil.which(candidate)
        if found:
            return found
    return None


def whisper_info() -> dict[str, Any]:
    command = whisper_command()
    return {
        "available": command is not None,
        "command": command,
        "model": os.environ.get("DERINLIK_WHISPER_MODEL", "tiny"),
    }


def transcribe(payload: dict[str, Any]) -> dict[str, Any]:
    command = whisper_command()
    if command is None:
        raise LookupError(
            "Whisper bu bilgisayarda kurulu değil. 'pip install openai-whisper' ile kurabilir "
            "veya DERINLIK_WHISPER_CMD ile mevcut bir whisper komutunu gösterebilirsin."
        )
    mime_type = payload.get("mime_type")
    if mime_type not in SUPPORTED_AUDIO_TYPES:
        raise ValueError("Yalnızca WAV, MP3, WebM, OGG veya M4A ses dosyaları destekleniyor.")
    audio_data = payload.get("audio")
    if not isinstance(audio_data, str) or not audio_data:
        raise ValueError("İşlenecek ses verisi bulunamadı.")
    try:
        audio_bytes = base64.b64decode(audio_data, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError("Ses verisi geçerli Base64 değil.") from exc
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        raise ValueError("Ses boyutu 10 MB sınırını aşıyor.")
    language = payload.get("language")
    if language is not None and (not isinstance(language, str) or len(language) > 10):
        raise ValueError("Dil kodu geçersiz.")

    output_format = payload.get("format", "txt")
    if output_format not in {"txt", "srt", "vtt"}:
        raise ValueError("Çıktı biçimi txt, srt veya vtt olmalı.")
    model = os.environ.get("DERINLIK_WHISPER_MODEL", "tiny")
    suffix = SUPPORTED_AUDIO_TYPES[mime_type]
    with tempfile.TemporaryDirectory(prefix="derinlik-whisper-") as tmp:
        audio_path = os.path.join(tmp, f"input{suffix}")
        with open(audio_path, "wb") as handle:
            handle.write(audio_bytes)
        args = [command, audio_path, "--model", model, "--output_format", output_format, "--output_dir", tmp]
        if language:
            args += ["--language", language]
        try:
            completed = subprocess.run(args, capture_output=True, text=True, timeout=600)
        except subprocess.TimeoutExpired as exc:
            raise RuntimeError("Whisper zaman aşımına uğradı (600 sn). Daha kısa bir ses veya küçük model dene.") from exc
        except OSError as exc:
            raise RuntimeError(f"Whisper çalıştırılamadı: {exc}") from exc
        if completed.returncode != 0:
            detail = (completed.stderr or completed.stdout or "")[:500]
            raise RuntimeError(f"Whisper başarısız oldu: {detail}")
        txt_path = os.path.join(tmp, f"input.{output_format}")
        if not os.path.exists(txt_path):
            raise RuntimeError("Whisper bir metin çıktısı üretmedi.")
        with open(txt_path, encoding="utf-8", errors="replace") as handle:
            text = handle.read().strip()
    return {"text": text, "format": output_format, "model": f"whisper-{model}", "language": language}
