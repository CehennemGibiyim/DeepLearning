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


class StreamingChatTests(unittest.TestCase):
    def test_history_is_sent_and_sanitized(self):
        captured = {}
        def fake_request(path, payload=None, timeout=None):
            captured.update(payload)
            return {"model": "tiny-model", "message": {"content": "ok"}, "done": True}
        history = [
            {"role": "user", "content": "onceki soru"},
            {"role": "assistant", "content": "onceki yanit"},
            {"role": "system", "content": "yoksayilmali"},
            {"role": "user", "content": ""},
        ]
        with patch.object(server, "local_models", return_value=[{"name": "tiny-model"}]), patch.object(server, "_ollama_request", side_effect=fake_request):
            result = server.run_chat("tiny-model", "yeni soru", history)
        self.assertEqual(result["content"], "ok")
        self.assertEqual(captured["messages"], [
            {"role": "user", "content": "onceki soru"},
            {"role": "assistant", "content": "onceki yanit"},
            {"role": "user", "content": "yeni soru"},
        ])

    def test_stream_chat_yields_tokens_then_done(self):
        lines = [
            b'{"model":"tiny-model","message":{"role":"assistant","content":"Mer"},"done":false}\n',
            b'{"model":"tiny-model","message":{"role":"assistant","content":"haba"},"done":false}\n',
            b'{"model":"tiny-model","message":{"role":"assistant","content":""},"done":true,"total_duration":9,"prompt_eval_count":3,"eval_count":2}\n',
        ]
        class FakeResponse:
            def __enter__(self): return self
            def __exit__(self, *a): return False
            def __iter__(self): return iter(lines)
        with patch.object(server, "local_models", return_value=[{"name": "tiny-model"}]), patch.object(server, "_ollama_stream_request", return_value=FakeResponse()) as req:
            events = list(server.stream_chat("tiny-model", "selam"))
        self.assertEqual([e["type"] for e in events], ["token", "token", "done"])
        self.assertEqual("".join(e.get("content", "") for e in events), "Merhaba")
        self.assertEqual(events[-1]["completion_tokens"], 2)
        self.assertTrue(req.call_args.args[1]["stream"])

    def test_stream_chat_rejects_uninstalled_model(self):
        with patch.object(server, "local_models", return_value=[]), patch.object(server, "_ollama_stream_request") as req:
            with self.assertRaisesRegex(LookupError, "yüklü değil"):
                list(server.stream_chat("yok", "selam"))
            req.assert_not_called()


class ChatOptionsTests(unittest.TestCase):
    def test_system_and_temperature_are_forwarded(self):
        captured = {}
        def fake(path, payload=None, timeout=None):
            captured.update(payload)
            return {"model": "tiny-model", "message": {"content": "ok"}, "done": True}
        with patch.object(server, "local_models", return_value=[{"name": "tiny-model"}]), patch.object(server, "_ollama_request", side_effect=fake):
            server.run_chat("tiny-model", "selam", None, {"system": "Kısa cevap ver.", "temperature": 0.3})
        self.assertEqual(captured["messages"][0], {"role": "system", "content": "Kısa cevap ver."})
        self.assertEqual(captured["options"], {"temperature": 0.3})

    def test_invalid_temperature_rejected(self):
        with self.assertRaisesRegex(ValueError, "temperature"):
            server.run_chat("tiny-model", "selam", None, {"temperature": 9})


class ModelManagementTests(unittest.TestCase):
    def test_delete_rejects_uninstalled(self):
        with patch.object(server, "local_models", return_value=[]), patch.object(server.urllib.request, "urlopen") as opener:
            with self.assertRaisesRegex(LookupError, "yüklü değil"):
                server.delete_model("yok-model")
            opener.assert_not_called()

    def test_pull_rejects_bad_name(self):
        with self.assertRaisesRegex(ValueError, "model adı"):
            list(server.pull_model_events("kotu isim"))

    def test_train_includes_cross_validation_and_weights(self):
        import training as tr
        rows = []
        for i in range(20):
            rows.append({"a": 7 + (i % 3), "b": i % 2, "sinif": "evet"})
            rows.append({"a": 1 + (i % 2), "b": 4, "sinif": "hayir"})
        result = tr.train_model({"rows": rows, "target": "sinif", "epochs": 5, "hidden_units": 4})
        self.assertIn("cross_validation", result)
        self.assertEqual(len(result["cross_validation"]["folds"]), 5)
        self.assertIn("w1", result["model_weights"])


class VisionStreamTests(unittest.TestCase):
    def test_stream_vision_tokens(self):
        import base64 as b64
        image = b64.b64encode(b"\x89PNG\r\n\x1a\nfixture").decode()
        lines = [b'{"model":"v","message":{"content":"bir "},"done":false}\n', b'{"model":"v","message":{"content":"kedi"},"done":true,"eval_count":3}\n']
        class FakeResponse:
            def __enter__(self): return self
            def __exit__(self, *a): return False
            def __iter__(self): return iter(lines)
        with patch.object(server, "local_models", return_value=[{"name": "v"}]), patch.object(server, "_ollama_stream_request", return_value=FakeResponse()):
            events = list(server.stream_vision("v", "ne var?", image, "image/png"))
        self.assertEqual("".join(e.get("content", "") for e in events), "bir kedi")
        self.assertEqual(events[-1]["type"], "done")
