import unittest

import training


def classification_rows(n_per=20):
    rows = []
    for i in range(n_per):
        rows.append({"saat": 7 + (i % 3), "devamsizlik": i % 2, "not": 85, "gecti": "evet"})
        rows.append({"saat": 1 + (i % 2), "devamsizlik": 4, "not": 40, "gecti": "hayir"})
    return rows


class TrainingTests(unittest.TestCase):
    def test_classification_learns_separable_data(self):
        result = training.train_model({"rows": classification_rows(), "target": "gecti", "epochs": 80, "hidden_units": 6, "learning_rate": 0.1})
        self.assertEqual(result["task_type"], "Sınıflandırma")
        self.assertGreaterEqual(result["metrics"]["accuracy"], 0.8)
        self.assertEqual(result["train_rows"] + result["test_rows"], 40)
        self.assertTrue(result["loss_history"])
        self.assertLess(result["loss_history"][-1], result["loss_history"][0])

    def test_regression_returns_metrics(self):
        rows = [{"x": i, "iki_kat": 2 * i} for i in range(30)]
        # many unique numeric targets -> regression needs variation in features
        rows = [{"x": float(i), "z": float(i % 5), "y": 2.0 * i + (i % 5)} for i in range(40)]
        result = training.train_model({"rows": rows, "target": "y", "epochs": 60, "hidden_units": 6, "learning_rate": 0.05})
        self.assertEqual(result["task_type"], "Regresyon")
        self.assertIn("rmse", result["metrics"])

    def test_rejects_too_few_rows(self):
        with self.assertRaisesRegex(ValueError, "en az 10"):
            training.train_model({"rows": classification_rows(2), "target": "gecti"})

    def test_rejects_missing_target(self):
        with self.assertRaisesRegex(ValueError, "bulunamadı"):
            training.train_model({"rows": classification_rows(), "target": "yok"})

    def test_rejects_invalid_epochs(self):
        with self.assertRaisesRegex(ValueError, "Epoch"):
            training.train_model({"rows": classification_rows(), "target": "gecti", "epochs": 9999})


if __name__ == "__main__":
    unittest.main()


class ImportanceTests(unittest.TestCase):
    def test_feature_importance_present(self):
        rows = []
        for i in range(20):
            rows.append({"onemli": 9, "gurultu": i % 3, "sinif": "evet"})
            rows.append({"onemli": 0, "gurultu": i % 3, "sinif": "hayir"})
        result = training.train_model({"rows": rows, "target": "sinif", "epochs": 10, "hidden_units": 4})
        self.assertTrue(result["feature_importance"])
        self.assertEqual(result["feature_importance"][0]["feature"], "onemli")
