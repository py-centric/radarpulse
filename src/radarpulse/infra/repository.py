"""SQLite WAL persistence layer for RadarPulse with Idempotency-Key deduplication."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

from radarpulse.domain.models import EvaluationReceiptDTO


class EvaluationRepository:
    """Thread-safe SQLite WAL repository storing immutable evaluation receipts."""

    def __init__(self, db_path: str | Path = ":memory:") -> None:
        self._db_path = str(db_path)
        self._conn = sqlite3.connect(self._db_path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._init_schema()

    def _init_schema(self) -> None:
        self._conn.execute("PRAGMA journal_mode=WAL;")
        self._conn.execute(
            """
            CREATE TABLE IF NOT EXISTS evaluations (
                sha256_receipt TEXT PRIMARY KEY,
                idempotency_key TEXT UNIQUE,
                workspace_id TEXT NOT NULL,
                target_ref TEXT NOT NULL,
                status TEXT NOT NULL,
                risk_score INTEGER NOT NULL,
                estimated_value_zar_cents INTEGER NOT NULL,
                payload_json TEXT NOT NULL,
                generated_at TEXT NOT NULL
            )
            """
        )
        self._conn.commit()

    def get_by_idempotency_key(self, key: str) -> EvaluationReceiptDTO | None:
        row = self._conn.execute(
            "SELECT payload_json FROM evaluations WHERE idempotency_key = ?",
            (key,),
        ).fetchone()
        if row is None:
            return None
        return EvaluationReceiptDTO.model_validate_json(row["payload_json"])

    def save(
        self,
        receipt: EvaluationReceiptDTO,
        *,
        idempotency_key: str | None = None,
    ) -> EvaluationReceiptDTO:
        if idempotency_key:
            existing = self.get_by_idempotency_key(idempotency_key)
            if existing is not None:
                return existing
        self._conn.execute(
            """
            INSERT OR REPLACE INTO evaluations (
                sha256_receipt,
                idempotency_key,
                workspace_id,
                target_ref,
                status,
                risk_score,
                estimated_value_zar_cents,
                payload_json,
                generated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                receipt.sha256_receipt,
                idempotency_key,
                receipt.workspace_id,
                receipt.target_ref,
                receipt.status,
                receipt.risk_score,
                receipt.estimated_value_zar_cents,
                json.dumps(receipt.model_dump()),
                receipt.generated_at,
            ),
        )
        self._conn.commit()
        return receipt

    def list_recent(self, limit: int = 20) -> list[EvaluationReceiptDTO]:
        rows = self._conn.execute(
            "SELECT payload_json FROM evaluations ORDER BY generated_at DESC LIMIT ?",
            (max(1, min(limit, 100)),),
        ).fetchall()
        return [EvaluationReceiptDTO.model_validate_json(r["payload_json"]) for r in rows]

    def get_by_receipt_id(self, receipt_id: str) -> EvaluationReceiptDTO | None:
        row = self._conn.execute(
            "SELECT payload_json FROM evaluations WHERE sha256_receipt = ?",
            (receipt_id,),
        ).fetchone()
        if row is None:
            return None
        return EvaluationReceiptDTO.model_validate_json(row["payload_json"])

    def close(self) -> None:
        self._conn.close()
