from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# This file lives at: backend/app/core/ml/preprocess.py
# We want to reference the repo-level backend/data folder.
BACKEND_ROOT = Path(__file__).resolve().parents[3]

DATASET_PATH_DEFAULT = BACKEND_ROOT / "data" / "nsl_kdd" / "dataset.txt"
ARTIFACTS_DIR_DEFAULT = BACKEND_ROOT / "data" / "nsl_kdd"
ARTIFACTS_FILE_DEFAULT = ARTIFACTS_DIR_DEFAULT / "preprocess_pipeline.joblib"


def get_nsl_kdd_column_names() -> List[str]:
    # NSL-KDD (KDD99-style) has 41 features + label.
    # Feature order matches the canonical KDDTrain+/KDDTest+ column layout.
    return [
        "duration",
        "protocol_type",
        "service",
        "flag",
        "src_bytes",
        "dst_bytes",
        "land",
        "wrong_fragment",
        "urgent",
        "hot",
        "num_failed_logins",
        "logged_in",
        "num_compromised",
        "root_shell",
        "su_attempted",
        "num_root",
        "num_file_creations",
        "num_shells",
        "num_access",
        "num_outbound_cmds",
        "is_host_login",
        "is_guest_login",
        "count",
        "srv_count",
        "serror_rate",
        "srv_serror_rate",
        "rerror_rate",
        "srv_rerror_rate",
        "same_srv_rate",
        "diff_srv_rate",
        "srv_diff_host_rate",
        "dst_host_count",
        "dst_host_srv_count",
        "dst_host_same_srv_rate",
        "dst_host_diff_srv_rate",
        "dst_host_same_src_port_rate",
        "dst_host_srv_diff_host_rate",
        "dst_host_serror_rate",
        "dst_host_srv_serror_rate",
        "dst_host_rerror_rate",
        "dst_host_srv_rerror_rate",
        "label",
    ]


def get_nsl_kdd_feature_columns() -> List[str]:
    cols = get_nsl_kdd_column_names()
    return cols[:-1]


def get_nsl_kdd_categorical_columns() -> List[str]:
    return ["protocol_type", "service", "flag"]


def get_nsl_kdd_label_mapping(label_series: pd.Series) -> pd.Series:
    # normal -> 0 ; all attacks -> 1
    return label_series.apply(lambda x: 0 if str(x).strip() == "normal" else 1)


def _detect_delimiter(path: Path) -> str:
    # NSL-KDD dataset dumps are commonly comma-separated, but detect just in case.
    with path.open("r", encoding="utf-8", errors="ignore") as f:
        for line in f:
            if line.strip():
                return "," if "," in line else r"\s+"
    return ","


def load_nsl_kdd_dataset(dataset_path: Path = DATASET_PATH_DEFAULT) -> pd.DataFrame:
    if not dataset_path.exists():
        raise FileNotFoundError(f"NSL-KDD dataset not found: {dataset_path}")

    columns = get_nsl_kdd_column_names()
    delim = _detect_delimiter(dataset_path)

    df = pd.read_csv(
        dataset_path,
        header=None,
        names=columns,
        sep="," if delim == "," else delim,
        engine="python",
        dtype=str,
    )

    if "label" not in df.columns:
        raise ValueError("Failed to load NSL-KDD dataset with expected 'label' column.")

    return df


def build_nsl_kdd_preprocessor(
    feature_columns: List[str] | None = None,
    categorical_columns: List[str] | None = None,
) -> ColumnTransformer:
    feature_columns = feature_columns or get_nsl_kdd_feature_columns()
    categorical_columns = categorical_columns or get_nsl_kdd_categorical_columns()
    numeric_columns = [c for c in feature_columns if c not in categorical_columns]

    categorical_transformer = OneHotEncoder(
        handle_unknown="ignore",
        sparse_output=True,
    )
    numeric_transformer = StandardScaler(with_mean=False)

    return ColumnTransformer(
        transformers=[
            ("categorical", categorical_transformer, categorical_columns),
            ("numeric", numeric_transformer, numeric_columns),
        ],
        remainder="drop",
    )


def fit_and_transform_train_test(
    df: pd.DataFrame,
    test_size: float = 0.2,
    random_state: int = 42,
    save_artifacts: bool = True,
    artifacts_file: Path = ARTIFACTS_FILE_DEFAULT,
) -> Tuple[Any, Any, np.ndarray, np.ndarray]:
    feature_columns = get_nsl_kdd_feature_columns()
    categorical_columns = get_nsl_kdd_categorical_columns()
    numeric_columns = [c for c in feature_columns if c not in categorical_columns]

    train_df, test_df = train_test_split(df, test_size=test_size, random_state=random_state, shuffle=True)

    y_train = get_nsl_kdd_label_mapping(train_df["label"]).to_numpy(dtype=np.int64)
    y_test = get_nsl_kdd_label_mapping(test_df["label"]).to_numpy(dtype=np.int64)

    X_train_raw = train_df[feature_columns].copy()
    X_test_raw = test_df[feature_columns].copy()

    for col in categorical_columns:
        X_train_raw[col] = X_train_raw[col].astype(str)
        X_test_raw[col] = X_test_raw[col].astype(str)

    for col in numeric_columns:
        X_train_raw[col] = pd.to_numeric(X_train_raw[col], errors="coerce").fillna(0.0)
        X_test_raw[col] = pd.to_numeric(X_test_raw[col], errors="coerce").fillna(0.0)

    preprocessor = build_nsl_kdd_preprocessor(feature_columns=feature_columns, categorical_columns=categorical_columns)

    X_train = preprocessor.fit_transform(X_train_raw)
    X_test = preprocessor.transform(X_test_raw)

    if save_artifacts:
        artifacts_file.parent.mkdir(parents=True, exist_ok=True)
        bundle: Dict[str, Any] = {
            "preprocessor": preprocessor,
            "feature_columns": feature_columns,
            "categorical_columns": categorical_columns,
        }
        joblib.dump(bundle, artifacts_file)

    return X_train, X_test, y_train, y_test


def prepare_nsl_kdd_data(
    dataset_path: Path = DATASET_PATH_DEFAULT,
    test_size: float = 0.2,
    random_state: int = 42,
    save_artifacts: bool = True,
    artifacts_file: Path = ARTIFACTS_FILE_DEFAULT,
) -> Tuple[Any, Any, np.ndarray, np.ndarray]:
    """
    Reusable entry point.

    Returns:
      X_train, X_test, y_train, y_test
    where X_* are transformed with the fitted preprocessing pipeline.
    """
    df = load_nsl_kdd_dataset(dataset_path)
    return fit_and_transform_train_test(
        df=df,
        test_size=test_size,
        random_state=random_state,
        save_artifacts=save_artifacts,
        artifacts_file=artifacts_file,
    )


def load_preprocess_artifacts(artifacts_file: Path = ARTIFACTS_FILE_DEFAULT) -> Dict[str, Any]:
    if not artifacts_file.exists():
        raise FileNotFoundError(f"Preprocess artifacts not found: {artifacts_file}")
    return joblib.load(artifacts_file)


def transform_for_inference(input_df: pd.DataFrame, artifacts_file: Path = ARTIFACTS_FILE_DEFAULT) -> Any:
    """
    Reusable inference transform:
    - Expects a DataFrame with the 41 NSL-KDD feature columns.
    - Returns the transformed feature matrix consistent with training.
    """
    bundle = load_preprocess_artifacts(artifacts_file)
    preprocessor = bundle["preprocessor"]
    feature_columns: List[str] = bundle["feature_columns"]
    categorical_columns: List[str] = bundle["categorical_columns"]

    missing = [c for c in feature_columns if c not in input_df.columns]
    if missing:
        raise ValueError(f"Missing required NSL-KDD feature columns: {missing}")

    X_raw = input_df[feature_columns].copy()

    for col in categorical_columns:
        X_raw[col] = X_raw[col].astype(str)

    numeric_columns = [c for c in feature_columns if c not in categorical_columns]
    for col in numeric_columns:
        X_raw[col] = pd.to_numeric(X_raw[col], errors="coerce").fillna(0.0)

    return preprocessor.transform(X_raw)


if __name__ == "__main__":
    X_train, X_test, y_train, y_test = prepare_nsl_kdd_data()
    print("Done.")
    print("X_train shape:", getattr(X_train, "shape", None))
    print("X_test shape:", getattr(X_test, "shape", None))
    print("y_train mean:", float(np.mean(y_train)))
    print("y_test mean:", float(np.mean(y_test)))

