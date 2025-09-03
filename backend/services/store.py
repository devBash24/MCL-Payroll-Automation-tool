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
                return data
            return []
        except (FileNotFoundError, json.JSONDecodeError):
            return []

    def save_all(self, employees: List[Any]) -> None:
        if not isinstance(employees, list):
            raise ValueError("employees must be a list")
        _atomic_write(self.path, json.dumps(employees, indent=2))

