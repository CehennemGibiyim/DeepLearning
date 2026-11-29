import base64
import unittest
from unittest.mock import patch

import server


class LocalEngineTests(unittest.TestCase):
    def test_chat_rejects_empty_message(self):
        with self.assertRaisesRegex(ValueError, "boş olamaz"):
            server.run_chat("tiny-model", "   ")

    def test_chat_rejects_uninstalled_model_without_inference(self):
        with patch.object(server, "local_models", return_value=[]), patch.object(server, "_ollama_request") as request:
            with self.assertRaisesRegex(LookupError, "yüklü değil"):
                server.run_chat("not-installed", "Merhaba")
            request.assert_not_called()

    def test_chat_calls_local_provider_and_returns_metrics(self):
        with patch.object(server, "local_models", return_value=[{"name": "tiny-model"}]), patch.object(
            server,
            "_ollama_request",
            return_value={
                "model": "tiny-model",
                "message": {"content": "Merhaba!"},
                "done": True,
                "total_duration": 123,
                "prompt_eval_count": 4,
                "eval_count": 2,
            },
        ) as request:
            result = server.run_chat("tiny-model", "Merhaba")
        self.assertEqual(result["content"], "Merhaba!")
        self.assertEqual(result["prompt_tokens"], 4)
        request.assert_called_once()
        self.assertEqual(request.call_args.args[0], "/api/chat")

    def test_health_exposes_local_runtime_state(self):
        with patch.object(server, "local_models", return_value=[]), patch.object(server, "_ollama_request", side_effect=OSError):
            result = server.health()
        self.assertEqual(result["status"], "ready")
        self.assertFalse(result["ollama"]["available"])
        self.assertIn("cpu_threads", result)

    def test_chat_origin_guard_accepts_local_ui_and_rejects_other_sites(self):
        self.assertTrue(server.RequestHandler._origin_is_allowed("http://localhost:5173"))
        self.assertTrue(server.RequestHandler._origin_is_allowed("https://5173-preview.e2b.app"))
        self.assertFalse(server.RequestHandler._origin_is_allowed("https://example.org"))

    def test_vision_sends_valid_image_to_installed_local_model(self):
        image = base64.b64encode(b"\x89PNG\r\n\x1a\nfixture").decode("ascii")
        provider_result = {"model": "qwen2.5vl:3b", "message": {"content": "A red cup."}, "done": True}
        with patch.object(server, "local_models", return_value=[{"name": "qwen2.5vl:3b"}]), patch.object(
            server, "_ollama_request", return_value=provider_result
        ) as request:
            result = server.run_vision("qwen2.5vl:3b", "What is in the picture?", image, "image/png")
        self.assertEqual(result["content"], "A red cup.")
        request.assert_called_once()
        self.assertEqual(request.call_args.args[0], "/api/chat")
        self.assertEqual(request.call_args.args[1]["messages"][0]["images"], [image])

    def test_vision_rejects_fake_image_bytes(self):
        image = base64.b64encode(b"not really a PNG").decode("ascii")
        with self.assertRaisesRegex(ValueError, "uyuşmuyor"):
            server.run_vision("qwen2.5vl:3b", "Describe", image, "image/png")


if __name__ == "__main__":
    unittest.main()
