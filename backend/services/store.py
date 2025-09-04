from __future__ import annotations

import json
import os
from typing import Any, List


def _atomic_write(path: str, data: str, encoding: str = "utf-8") -> None:
    tmp_path = f"{path}.tmp"
    with open(tmp_path, "w", encoding=encoding) as f:
        f.write(data)
    os.replace(tmp_path, path)


class JsonEmployeeStore:
    def __init__(self, path: str):
        self.path = path
        parent = os.path.dirname(self.path)
        if parent and not os.path.exists(parent):
            os.makedirs(parent, exist_ok=True)
        if not os.path.exists(self.path):
            _atomic_write(self.path, "[]")

    def get_all(self) -> List[Any]:
        try:
            with open(self.path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, list):
                # Soft-sanitize on read to avoid propagating bad values like NaN
                cleaned: List[Any] = []
                for item in data:
                    if isinstance(item, dict):
                        cleaned.append(self._sanitize_employee(item))
                    else:
                        cleaned.append(item)
                return cleaned
            return []
        except (FileNotFoundError, json.JSONDecodeError):
            return []

    def save_all(self, employees: List[Any]) -> None:
        if not isinstance(employees, list):
            raise ValueError("employees must be a list")
        # Sanitize employees before persisting (ensure cert_number is a clean string)
        payload: List[Any] = []
        for item in employees:
            if isinstance(item, dict):
                payload.append(self._sanitize_employee(item))
            else:
                payload.append(item)
        # Disallow NaN/Infinity in output JSON to keep it strict and interoperable
        _atomic_write(self.path, json.dumps(payload, indent=2, allow_nan=False))

    @staticmethod
    def _sanitize_employee(emp: dict) -> dict:
        """Return a sanitized copy of an employee dict.

        - Trim string fields
        - Convert cert_number None/NaN/"nan" to ""
        - Ensure cert_number is a simple trimmed string
        """
        out = dict(emp)
        # Required/basic fields as strings
        for k in ("id", "first_name", "last_name", "company"):
            if k in out and out[k] is not None:
                out[k] = str(out[k]).strip()
        # Cert number normalization
        v = out.get("cert_number")
        def is_nan(x: Any) -> bool:
            try:
                return isinstance(x, float) and x != x  # NaN check
            except Exception:
                return False
        if v is None or is_nan(v):
            out["cert_number"] = ""
        else:
            s = str(v).strip()
            if not s or s.lower() in ("nan", "none"):
                out["cert_number"] = ""
            else:
                out["cert_number"] = s
        return out
