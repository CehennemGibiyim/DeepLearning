"""Small MLP training using only the Python standard library.

One hidden layer (tanh), full-batch gradient descent. Classification uses
softmax + cross-entropy, regression a linear output + MSE. Deterministic
(seeded) so experiments are reproducible.
"""

from __future__ import annotations

import math
import random
from typing import Any

MAX_ROWS = 5_000
MAX_FEATURES = 50


def _is_number(value: Any) -> bool:
    if isinstance(value, bool):
        return False
    if isinstance(value, (int, float)):
        return math.isfinite(float(value))
    if isinstance(value, str) and value.strip() != "":
        try:
            return math.isfinite(float(value))
        except ValueError:
            return False
    return False


def train_model(payload: dict[str, Any], progress=None) -> dict[str, Any]:
    rows = payload.get("rows")
    target = payload.get("target")
    if not isinstance(rows, list) or not rows:
        raise ValueError("Eğitim için veri satırları gerekli.")
    if len(rows) > MAX_ROWS:
        raise ValueError(f"En fazla {MAX_ROWS} satır destekleniyor.")
    if not isinstance(target, str) or not target:
        raise ValueError("Bir hedef sütun seçmelisin.")
    epochs = payload.get("epochs", 60)
    hidden = payload.get("hidden_units", 8)
    lr = payload.get("learning_rate", 0.05)
    if not isinstance(epochs, int) or not 1 <= epochs <= 300:
        raise ValueError("Epoch 1-300 arasında olmalı.")
    if not isinstance(hidden, int) or not 1 <= hidden <= 64:
        raise ValueError("Gizli birim 1-64 arasında olmalı.")
    if not isinstance(lr, (int, float)) or not 0.001 <= float(lr) <= 1.0:
        raise ValueError("Öğrenme oranı 0.001-1.0 arasında olmalı.")
    lr = float(lr)

    columns = [key for key in rows[0].keys()] if isinstance(rows[0], dict) else []
    if target not in columns:
        raise ValueError("Hedef sütun veride bulunamadı.")

    def numeric_column(col: str) -> bool:
        seen = False
        for row in rows:
            value = row.get(col, "") if isinstance(row, dict) else ""
            if value == "" or value is None:
                continue
            if not _is_number(value):
                return False
            seen = True
        return seen

    features = [c for c in columns if c != target and numeric_column(c)][:MAX_FEATURES]
    if not features:
        raise ValueError("Hedef dışında en az bir sayısal özellik sütunu gerekli.")

    usable = [
        row for row in rows
        if isinstance(row, dict)
        and row.get(target) not in ("", None)
        and all(_is_number(row.get(f)) for f in features)
    ]
    if len(usable) < 10:
        raise ValueError("Eğitim için en az 10 eksiksiz satır gerekli.")

    target_values = [row[target] for row in usable]
    numeric_target = all(_is_number(v) for v in target_values)
    unique = sorted({str(v) for v in target_values}, key=lambda s: (len(s), s))
    is_regression = numeric_target and len(unique) > 10
    task_type = "Regresyon" if is_regression else "Sınıflandırma"
    if not is_regression and not 2 <= len(unique) <= 20:
        raise ValueError("Sınıflandırma hedefi 2-20 farklı değer içermeli.")

    test_size = payload.get("test_size", 0.2)
    if not isinstance(test_size, (int, float)) or not 0.1 <= float(test_size) <= 0.5:
        raise ValueError("Test oranı 0.1-0.5 arasında olmalı.")
    rng = random.Random(42)
    shuffled = usable[:]
    rng.shuffle(shuffled)
    split = max(1, int(len(shuffled) * (1 - float(test_size))))
    train_rows, test_rows = shuffled[:split], shuffled[split:]
    if not test_rows:
        test_rows, train_rows = train_rows[-1:], train_rows[:-1]

    # Standardize features from training split
    means, sds = [], []
    for f in features:
        vals = [float(r[f]) for r in train_rows]
        mean = sum(vals) / len(vals)
        sd = math.sqrt(sum((v - mean) ** 2 for v in vals) / len(vals)) or 1.0
        means.append(mean)
        sds.append(sd)

    def vec(row):
        return [(float(row[f]) - means[i]) / sds[i] for i, f in enumerate(features)]

    if is_regression:
        y_mean = sum(float(r[target]) for r in train_rows) / len(train_rows)
        y_sd = math.sqrt(sum((float(r[target]) - y_mean) ** 2 for r in train_rows) / len(train_rows)) or 1.0
        labels = None
        out_dim = 1

        def encode_y(row):
            return [(float(row[target]) - y_mean) / y_sd]
    else:
        labels = unique
        label_index = {label: i for i, label in enumerate(labels)}
        out_dim = len(labels)

        def encode_y(row):
            one = [0.0] * out_dim
            one[label_index[str(row[target])]] = 1.0
            return one

    x_train = [vec(r) for r in train_rows]
    y_train = [encode_y(r) for r in train_rows]
    x_test = [vec(r) for r in test_rows]

    in_dim = len(features)
    init = random.Random(7)
    scale1 = math.sqrt(1.0 / in_dim)
    scale2 = math.sqrt(1.0 / hidden)
    w1 = [[init.uniform(-scale1, scale1) for _ in range(hidden)] for _ in range(in_dim)]
    b1 = [0.0] * hidden
    w2 = [[init.uniform(-scale2, scale2) for _ in range(out_dim)] for _ in range(hidden)]
    b2 = [0.0] * out_dim

    def forward(x):
        h = [math.tanh(b1[j] + sum(x[i] * w1[i][j] for i in range(in_dim))) for j in range(hidden)]
        raw = [b2[k] + sum(h[j] * w2[j][k] for j in range(hidden)) for k in range(out_dim)]
        if is_regression:
            return h, raw, raw
        peak = max(raw)
        exps = [math.exp(v - peak) for v in raw]
        total = sum(exps) or 1.0
        return h, raw, [e / total for e in exps]

    loss_history: list[float] = []
    n = len(x_train)
    for _epoch in range(epochs):
        _epoch_index = _epoch
        gw1 = [[0.0] * hidden for _ in range(in_dim)]
        gb1 = [0.0] * hidden
        gw2 = [[0.0] * out_dim for _ in range(hidden)]
        gb2 = [0.0] * out_dim
        total_loss = 0.0
        for x, y in zip(x_train, y_train):
            h, _raw, out = forward(x)
            if is_regression:
                delta = [out[0] - y[0]]
                total_loss += delta[0] ** 2
            else:
                total_loss += -sum(y[k] * math.log(max(out[k], 1e-12)) for k in range(out_dim))
                delta = [out[k] - y[k] for k in range(out_dim)]
            dh = [0.0] * hidden
            for j in range(hidden):
                for k in range(out_dim):
                    gw2[j][k] += h[j] * delta[k]
                    dh[j] += w2[j][k] * delta[k]
            for k in range(out_dim):
                gb2[k] += delta[k]
            for i in range(in_dim):
                for j in range(hidden):
                    gw1[i][j] += x[i] * dh[j] * (1 - h[j] ** 2)
            for j in range(hidden):
                gb1[j] += dh[j] * (1 - h[j] ** 2)
        step = lr / n
        for i in range(in_dim):
            for j in range(hidden):
                w1[i][j] -= step * gw1[i][j]
        for j in range(hidden):
            b1[j] -= step * gb1[j]
            for k in range(out_dim):
                w2[j][k] -= step * gw2[j][k]
        for k in range(out_dim):
            b2[k] -= step * gb2[k]
        loss_history.append(total_loss / n)
        if progress is not None:
            progress({"epoch": _epoch_index + 1, "epochs": epochs, "loss": round(total_loss / n, 6)})

    def predict(x):
        _h, _raw, out = forward(x)
        if is_regression:
            return out[0] * y_sd + y_mean
        return labels[max(range(out_dim), key=lambda k: out[k])]

    if is_regression:
        actual = [float(r[target]) for r in test_rows]
        preds = [predict(x) for x in x_test]
        errs = [a - p for a, p in zip(actual, preds)]
        rmse = math.sqrt(sum(e * e for e in errs) / len(errs))
        mae = sum(abs(e) for e in errs) / len(errs)
        mean_y = sum(actual) / len(actual)
        ss_tot = sum((a - mean_y) ** 2 for a in actual) or 1.0
        r2 = 1 - sum(e * e for e in errs) / ss_tot
        metrics = {"primary": f"RMSE {rmse:.3f}", "detail": f"MAE {mae:.3f} · R² {r2:.3f}", "rmse": rmse, "mae": mae, "r2": r2}
        baseline_preds = [sum(float(r[target]) for r in train_rows) / len(train_rows)] * len(actual)
        b_errs = [a - p for a, p in zip(actual, baseline_preds)]
        baseline = {"primary": f"RMSE {math.sqrt(sum(e * e for e in b_errs) / len(b_errs)):.3f}", "detail": "Ortalama tahmin (baz model)"}
    else:
        actual = [str(r[target]) for r in test_rows]
        preds = [predict(x) for x in x_test]
        correct = sum(1 for a, p in zip(actual, preds) if a == p)
        metrics = {"primary": f"Doğruluk {100 * correct / len(actual):.1f}%", "detail": f"{correct}/{len(actual)} test örneği doğru", "accuracy": correct / len(actual)}
        matrix = [[sum(1 for a, pr in zip(actual, preds) if a == row_label and pr == col_label) for col_label in labels] for row_label in labels]
        counts: dict[str, int] = {}
        for r in train_rows:
            counts[str(r[target])] = counts.get(str(r[target]), 0) + 1
        majority = max(counts, key=counts.get)
        b_correct = sum(1 for a in actual if a == majority)
        baseline = {"primary": f"Doğruluk {100 * b_correct / len(actual):.1f}%", "detail": f"Çoğunluk sınıfı ({majority}) · baz model"}

    # Permutation importance on the test split (drop in metric when shuffled)
    importance = []
    try:
        rng_imp = random.Random(99)
        if is_regression:
            base_err = math.sqrt(sum((float(r[target]) - predict(vec(r))) ** 2 for r in test_rows) / len(test_rows))
            for fi, fname in enumerate(features):
                vals = [r[fname] for r in test_rows]
                shuffled_vals = vals[:]; rng_imp.shuffle(shuffled_vals)
                errs = []
                for row, sv in zip(test_rows, shuffled_vals):
                    mod = dict(row); mod[fname] = sv
                    errs.append((float(row[target]) - predict(vec(mod))) ** 2)
                importance.append({"feature": fname, "importance": round(math.sqrt(sum(errs) / len(errs)) - base_err, 4)})
        else:
            base_acc = sum(1 for r in test_rows if predict(vec(r)) == str(r[target])) / len(test_rows)
            for fi, fname in enumerate(features):
                vals = [r[fname] for r in test_rows]
                shuffled_vals = vals[:]; rng_imp.shuffle(shuffled_vals)
                acc = 0
                for row, sv in zip(test_rows, shuffled_vals):
                    mod = dict(row); mod[fname] = sv
                    if predict(vec(mod)) == str(row[target]): acc += 1
                importance.append({"feature": fname, "importance": round(base_acc - acc / len(test_rows), 4)})
        importance.sort(key=lambda x: x["importance"], reverse=True)
    except Exception:
        importance = []

    downsampled = loss_history if len(loss_history) <= 100 else [loss_history[int(i * (len(loss_history) - 1) / 99)] for i in range(100)]

    # 5-fold cross-validation with the browser-side kNN as a reference score
    cv_summary = None
    try:
        all_x = [vec(r) for r in usable]
        folds = 5
        fold_scores = []
        for fold in range(folds):
            te_idx = [i for i in range(len(usable)) if i % folds == fold]
            tr_idx = [i for i in range(len(usable)) if i % folds != fold]
            if not te_idx or not tr_idx:
                continue
            def _knn(idx):
                dists = sorted(tr_idx, key=lambda j: sum((all_x[idx][d] - all_x[j][d]) ** 2 for d in range(in_dim)))
                near = [usable[j][target] for j in dists[: min(5, len(dists))]]
                if is_regression:
                    return sum(float(v) for v in near) / len(near)
                counts: dict[str, int] = {}
                for v in near:
                    counts[str(v)] = counts.get(str(v), 0) + 1
                return max(counts, key=counts.get)
            if is_regression:
                errs = [(float(usable[i][target]) - _knn(i)) ** 2 for i in te_idx]
                fold_scores.append(math.sqrt(sum(errs) / len(errs)))
            else:
                fold_scores.append(sum(1 for i in te_idx if str(_knn(i)) == str(usable[i][target])) / len(te_idx))
        if fold_scores:
            cv_summary = {
                "method": "kNN (k=5) · 5 katlı çapraz doğrulama",
                "metric": "RMSE" if is_regression else "doğruluk",
                "mean": round(sum(fold_scores) / len(fold_scores), 4),
                "folds": [round(s, 4) for s in fold_scores],
            }
    except Exception:
        cv_summary = None

    return {
        "task_type": task_type,
        "model": f"MLP ({in_dim}→{hidden}→{out_dim})",
        "target": target,
        "features": features,
        "train_rows": len(train_rows),
        "test_rows": len(test_rows),
        "epochs": epochs,
        "hidden_units": hidden,
        "learning_rate": lr,
        "loss_history": [round(v, 6) for v in downsampled],
        "final_loss": downsampled[-1] if downsampled else None,
        "metrics": metrics,
        "baseline": baseline,
        **({"confusion": {"labels": labels, "matrix": matrix}} if not is_regression else {}),
        **({"cross_validation": cv_summary} if cv_summary else {}),
        "test_predictions": [
            {"actual": (float(r[target]) if is_regression else str(r[target])), "predicted": (predict(vec(r)) if is_regression else str(predict(vec(r))))}
            for r in test_rows
        ],
        "feature_importance": importance,
        "model_weights": {
            "features": features, "means": means, "sds": sds,
            "hidden_units": hidden, "w1": w1, "b1": b1, "w2": w2, "b2": b2,
            "labels": labels, "is_regression": is_regression,
            **({"y_mean": y_mean, "y_sd": y_sd} if is_regression else {}),
        },
    }


MODEL_DIR = None  # set by server via env DERINLIK_MODELS_DIR


def _model_path(model_id: str) -> str:
    import os, re
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", model_id or ""):
        raise ValueError("Model kimliği harf, rakam, tire veya alt çizgi içermeli (en fazla 64).")
    base = MODEL_DIR or os.path.join(os.path.expanduser("~"), ".derinlik", "models")
    return os.path.join(base, f"{model_id}.json")


MAX_EVIDENCE_BYTES = 64 * 1024


def save_model(model_id: str, weights: dict, evidence: dict | None = None) -> dict:
    import os, json as _json
    if not isinstance(weights, dict) or "w1" not in weights or "features" not in weights:
        raise ValueError("Kaydedilecek geçerli model ağırlıkları gerekli.")
    if "evidence" in weights:
        raise ValueError("Evidence yalnızca ayrı bir kanıt argümanı olarak gönderilmeli.")
    if evidence is not None:
        if not isinstance(evidence, dict):
            raise ValueError("Kanıt kaydı bir nesne olmalı.")
        try:
            encoded = _json.dumps(evidence, ensure_ascii=False)
        except (TypeError, ValueError) as exc:
            raise ValueError("Kanıt kaydı JSON ile yazılamaz.") from exc
        if len(encoded) > MAX_EVIDENCE_BYTES:
            raise ValueError("Kanıt kaydı 64 KB sınırını aşıyor.")
    path = _model_path(model_id)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    payload = dict(weights)
    if evidence is not None:
        payload["evidence"] = evidence
    with open(path, "w", encoding="utf-8") as fh:
        _json.dump(payload, fh)
    return {"saved": model_id, "path": path, "evidence": bool(evidence)}


def list_saved_models() -> list:
    import os, json as _json
    base = MODEL_DIR or os.path.join(os.path.expanduser("~"), ".derinlik", "models")
    out = []
    if os.path.isdir(base):
        for name in sorted(os.listdir(base)):
            if name.endswith(".json"):
                try:
                    with open(os.path.join(base, name), encoding="utf-8") as fh:
                        data = _json.load(fh)
                    path = os.path.join(base, name)
                    out.append({"id": name[:-5], "features": data.get("features", []), "labels": data.get("labels"), "is_regression": bool(data.get("is_regression")), "size_bytes": os.path.getsize(path), "has_evidence": bool(data.get("evidence"))})
                except (OSError, ValueError):
                    continue
    return out


def predict_saved(model_id: str, features_in: dict) -> dict:
    import json as _json, math as _math
    path = _model_path(model_id)
    try:
        with open(path, encoding="utf-8") as fh:
            w = _json.load(fh)
    except FileNotFoundError:
        raise LookupError("Kayıtlı model bulunamadı.") from None
    feats = w["features"]
    missing = [f for f in feats if f not in (features_in or {})]
    if missing:
        raise ValueError(f"Eksik özellikler: {', '.join(missing)}")
    try:
        x = [(float(features_in[f]) - w["means"][i]) / w["sds"][i] for i, f in enumerate(feats)]
    except (TypeError, ValueError):
        raise ValueError("Özellik değerleri sayısal olmalı.") from None
    hidden = len(w["b1"])
    h = [_math.tanh(w["b1"][j] + sum(x[i] * w["w1"][i][j] for i in range(len(feats)))) for j in range(hidden)]
    out_dim = len(w["b2"])
    raw = [w["b2"][k] + sum(h[j] * w["w2"][j][k] for j in range(hidden)) for k in range(out_dim)]
    if w.get("is_regression"):
        return {"model_id": model_id, "prediction": raw[0] * w.get("y_sd", 1) + w.get("y_mean", 0)}
    peak = max(raw); exps = [_math.exp(v - peak) for v in raw]; total = sum(exps) or 1.0
    probs = [e / total for e in exps]
    best = max(range(out_dim), key=lambda k: probs[k])
    labels = w.get("labels") or []
    return {"model_id": model_id, "prediction": labels[best] if labels else best, "probabilities": { (labels[k] if labels else str(k)): round(probs[k], 4) for k in range(out_dim) }}


def predict_batch(model_id: str, rows: list) -> dict:
    if not isinstance(rows, list) or not rows:
        raise ValueError("Toplu tahmin için en az bir satır gerekli.")
    if len(rows) > 500:
        raise ValueError("Toplu tahmin en fazla 500 satır olabilir.")
    predictions = []
    for index, row in enumerate(rows):
        if not isinstance(row, dict):
            raise ValueError(f"Satır {index + 1} bir nesne olmalı.")
        result = predict_saved(model_id, row)
        predictions.append({"row": index + 1, "prediction": result["prediction"],
                            **({"probabilities": result["probabilities"]} if "probabilities" in result else {})})
    return {"model_id": model_id, "count": len(predictions), "predictions": predictions}


def delete_saved_model(model_id: str) -> dict:
    import os
    path = _model_path(model_id)
    if not os.path.isfile(path):
        raise LookupError("Silinecek kayıtlı model bulunamadı.")
    os.remove(path)
    return {"deleted": model_id}


def rename_saved_model(model_id: str, new_id: str) -> dict:
    import os
    src = _model_path(model_id)
    dst = _model_path(new_id)
    if not os.path.isfile(src):
        raise LookupError("Yeniden adlandırılacak model bulunamadı.")
    if os.path.exists(dst):
        raise ValueError("Bu isimde bir model zaten var.")
    os.replace(src, dst)
    return {"renamed": model_id, "to": new_id}
