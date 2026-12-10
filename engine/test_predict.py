import os
import tempfile
import unittest

import training


class PredictTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        training.MODEL_DIR = self.tmp.name

    def tearDown(self):
        self.tmp.cleanup()
        training.MODEL_DIR = None

    def _train_and_save(self):
        rows = []
        for i in range(20):
            rows.append({"onemli": 9, "gurultu": i % 3, "sinif": "evet"})
            rows.append({"onemli": 0, "gurultu": i % 3, "sinif": "hayir"})
        result = training.train_model({"rows": rows, "target": "sinif", "epochs": 30, "hidden_units": 5, "learning_rate": 0.1})
        training.save_model("test-model", result["model_weights"])
        return result

    def test_save_list_predict(self):
        self._train_and_save()
        saved = training.list_saved_models()
        self.assertEqual(saved[0]["id"], "test-model")
        pred = training.predict_saved("test-model", {"onemli": 9, "gurultu": 1})
        self.assertEqual(pred["prediction"], "evet")
        self.assertIn("probabilities", pred)

    def test_batch_predict(self):
        self._train_and_save()
        out = training.predict_batch("test-model", [{"onemli": 9, "gurultu": 1}, {"onemli": 0, "gurultu": 2}])
        self.assertEqual(out["count"], 2)
        self.assertEqual(out["predictions"][0]["prediction"], "evet")
        self.assertEqual(out["predictions"][1]["prediction"], "hayir")
        with self.assertRaisesRegex(ValueError, "en az bir"):
            training.predict_batch("test-model", [])

    def test_predict_missing_feature_and_unknown_model(self):
        self._train_and_save()
        with self.assertRaisesRegex(ValueError, "Eksik"):
            training.predict_saved("test-model", {"onemli": 1})
        with self.assertRaisesRegex(LookupError, "bulunamadı"):
            training.predict_saved("yok-model", {"onemli": 1, "gurultu": 2})

    def test_delete_and_rename(self):
        self._train_and_save()
        training.rename_saved_model("test-model", "yeni-model")
        self.assertEqual([m["id"] for m in training.list_saved_models()], ["yeni-model"])
        with self.assertRaisesRegex(ValueError, "zaten var"):
            training.rename_saved_model("yeni-model", "yeni-model")
        training.delete_saved_model("yeni-model")
        self.assertEqual(training.list_saved_models(), [])
        with self.assertRaisesRegex(LookupError, "bulunamadı"):
            training.delete_saved_model("yeni-model")

    def test_progress_callback_reports_epochs(self):
        seen = []
        rows = [{"a": 1, "b": 0, "y": "x"}, {"a": 0, "b": 1, "y": "z"}] * 6
        training.train_model({"rows": rows, "target": "y", "epochs": 3, "hidden_units": 3}, progress=seen.append)
        self.assertEqual([e["epoch"] for e in seen], [1, 2, 3])
        self.assertIn("loss", seen[-1])

    def test_bad_model_id_rejected(self):
        with self.assertRaisesRegex(ValueError, "kimliği"):
            training.save_model("../kotu", {"w1": [], "features": []})


if __name__ == "__main__":
    unittest.main()
