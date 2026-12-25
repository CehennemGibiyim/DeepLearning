"""HTTP integration tests: run the real engine server as a subprocess
against a fake Ollama HTTP server (no external services needed)."""
import json
import os
import subprocess
import sys
import threading
import time
import unittest
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

ENGINE_PORT = 8899
OLLAMA_PORT = 8898
BASE = f"http://127.0.0.1:{ENGINE_PORT}"


class FakeOllama(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def _json(self, obj):
        body = json.dumps(obj).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/version":
            self._json({"version": "fake"})
        elif self.path == "/api/tags":
            self._json({"models": [{"name": "fake:1b", "size": 1, "details": {"family": "fake"}}]})
        else:
            self._json({})

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        json.loads(self.rfile.read(length) or b"{}")
        self._json({"model": "fake:1b", "message": {"role": "assistant", "content": "entegrasyon yanıtı"}, "done": True, "eval_count": 2, "prompt_eval_count": 1})


def wait_health(timeout=15):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"{BASE}/api/health", timeout=2) as resp:
                return json.loads(resp.read())
        except OSError:
            time.sleep(0.2)
    raise AssertionError("Motor başlatılamadı")


class EngineHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.ollama = HTTPServer(("127.0.0.1", OLLAMA_PORT), FakeOllama)
        cls.thread = threading.Thread(target=cls.ollama.serve_forever, daemon=True)
        cls.thread.start()
        import tempfile
        cls.models_dir = tempfile.mkdtemp(prefix="derinlik-it-")
        env = {**os.environ, "DERINLIK_PORT": str(ENGINE_PORT), "OLLAMA_BASE_URL": f"http://127.0.0.1:{OLLAMA_PORT}", "DERINLIK_MODELS_DIR": cls.models_dir}
        cls.proc = subprocess.Popen([sys.executable, "server.py"], cwd=os.path.dirname(os.path.abspath(__file__)), env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        cls.health = wait_health()

    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate()
        try:
            cls.proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            cls.proc.kill()
        cls.ollama.shutdown()

    def post(self, path, payload):
        req = urllib.request.Request(BASE + path, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "Origin": "http://localhost:5173"})
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                return resp.status, json.loads(resp.read())
        except urllib.error.HTTPError as exc:
            return exc.code, json.loads(exc.read() or b"{}")

    def test_health_reports_fake_ollama(self):
        self.assertEqual(self.health["status"], "ready")
        self.assertTrue(self.health["ollama"]["available"])

    def test_models_and_chat_roundtrip(self):
        with urllib.request.urlopen(f"{BASE}/api/models", timeout=5) as resp:
            models = json.loads(resp.read())
        self.assertEqual(models["models"][0]["name"], "fake:1b")
        status, body = self.post("/api/chat", {"model": "fake:1b", "message": "merhaba"})
        self.assertEqual(status, 200)
        self.assertEqual(body["content"], "entegrasyon yanıtı")

    def test_unknown_model_404_and_bad_origin_403(self):
        status, _ = self.post("/api/chat", {"model": "yok", "message": "x"})
        self.assertEqual(status, 404)
        req = urllib.request.Request(BASE + "/api/chat", data=b'{"model":"fake:1b","message":"x"}', headers={"Content-Type": "application/json", "Origin": "https://example.org"})
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            urllib.request.urlopen(req, timeout=5)
        self.assertEqual(ctx.exception.code, 403)


    def test_train_save_predict_roundtrip(self):
        rows = []
        for i in range(20):
            rows.append({"onemli": 9, "gurultu": i % 3, "sinif": "evet"})
            rows.append({"onemli": 0, "gurultu": i % 3, "sinif": "hayir"})
        status, trained = self.post("/api/train", {"rows": rows, "target": "sinif", "epochs": 10, "hidden_units": 4})
        self.assertEqual(status, 200)
        status, saved = self.post("/api/models/save", {"model_id": "it-model", "weights": trained["model_weights"]})
        self.assertEqual(status, 200, saved)
        status, pred = self.post("/api/predict", {"model_id": "it-model", "features": {"onemli": 9, "gurultu": 1}})
        self.assertEqual(status, 200, pred)
        self.assertEqual(pred["prediction"], "evet")

    def test_saved_models_size_and_list(self):
        rows = []
        for i in range(20):
            rows.append({"onemli": 9, "gurultu": i % 3, "sinif": "evet"})
            rows.append({"onemli": 0, "gurultu": i % 3, "sinif": "hayir"})
        status, trained = self.post("/api/train", {"rows": rows, "target": "sinif", "epochs": 10, "hidden_units": 4})
        self.assertEqual(status, 200)
        status, saved = self.post("/api/models/save", {"model_id": "it-size", "weights": trained["model_weights"]})
        self.assertEqual(status, 200, saved)
        with urllib.request.urlopen(f"{BASE}/api/saved-models", timeout=5) as resp:
            listed = json.loads(resp.read())
        self.assertGreater(listed["total_bytes"], 0)
        ids = [m["id"] for m in listed["models"]]
        self.assertIn("it-size", ids)
        entry = next(m for m in listed["models"] if m["id"] == "it-size")
        self.assertGreater(entry["size_bytes"], 0)

    def test_models_rename_and_remove(self):
        rows = []
        for i in range(20):
            rows.append({"onemli": 9, "gurultu": i % 3, "sinif": "evet"})
            rows.append({"onemli": 0, "gurultu": i % 3, "sinif": "hayir"})
        status, trained = self.post("/api/train", {"rows": rows, "target": "sinif", "epochs": 10, "hidden_units": 4})
        self.assertEqual(status, 200)
        status, saved = self.post("/api/models/save", {"model_id": "it-lifecycle", "weights": trained["model_weights"]})
        self.assertEqual(status, 200, saved)
        status, renamed = self.post("/api/models/rename", {"model_id": "it-lifecycle", "new_id": "it-lifecycle-renamed"})
        self.assertEqual(status, 200, renamed)
        self.assertEqual(renamed["to"], "it-lifecycle-renamed")
        status, removed = self.post("/api/models/remove", {"model_id": "it-lifecycle-renamed"})
        self.assertEqual(status, 200, removed)
        self.assertEqual(removed["deleted"], "it-lifecycle-renamed")

    def test_predict_batch_roundtrip(self):
        rows = []
        for i in range(20):
            rows.append({"onemli": 9, "gurultu": i % 3, "sinif": "evet"})
            rows.append({"onemli": 0, "gurultu": i % 3, "sinif": "hayir"})
        status, trained = self.post("/api/train", {"rows": rows, "target": "sinif", "epochs": 10, "hidden_units": 4})
        self.assertEqual(status, 200)
        status, saved = self.post("/api/models/save", {"model_id": "it-batch", "weights": trained["model_weights"]})
        self.assertEqual(status, 200, saved)
        status, batch = self.post("/api/predict/batch", {"model_id": "it-batch", "rows": [{"onemli": 9, "gurultu": 1}, {"onemli": 0, "gurultu": 2}]})
        self.assertEqual(status, 200, batch)
        self.assertEqual(batch["count"], 2)
        self.assertEqual(batch["predictions"][0]["prediction"], "evet")
        self.assertEqual(batch["predictions"][1]["prediction"], "hayir")


    def test_evidence_saved_with_model(self):
        rows = []
        for i in range(20):
            rows.append({"onemli": 9, "gurultu": i % 3, "sinif": "evet"})
            rows.append({"onemli": 0, "gurultu": i % 3, "sinif": "hayir"})
        status, trained = self.post("/api/train", {"rows": rows, "target": "sinif", "epochs": 10, "hidden_units": 4})
        self.assertEqual(status, 200)
        evidence = {"version": 1, "kind": "training-evidence", "modelId": "it-evidence", "split": {"train": 24, "test": 16}, "metrics": {"primary": "Doğruluk %100.0", "detail": "16/16 test örneği doğru"}}
        status, saved = self.post("/api/models/save", {"model_id": "it-evidence", "weights": trained["model_weights"], "evidence": evidence})
        self.assertEqual(status, 200, saved)
        self.assertTrue(saved["evidence"])
        with urllib.request.urlopen(f"{BASE}/api/saved-models", timeout=5) as resp:
            listed = json.loads(resp.read())
        entry = next(m for m in listed["models"] if m["id"] == "it-evidence")
        self.assertTrue(entry["has_evidence"])
        status, pred = self.post("/api/predict", {"model_id": "it-evidence", "features": {"onemli": 9, "gurultu": 1}})
        self.assertEqual(status, 200, pred)
        self.assertEqual(pred["prediction"], "evet")


if __name__ == "__main__":
    unittest.main()
