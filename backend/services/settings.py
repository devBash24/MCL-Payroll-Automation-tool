from __future__ import annotations

import json
import os
from dataclasses import dataclass, asdict
from typing import Any, Dict


def atomic_write(path: str, content: str, encoding: str = "utf-8") -> None:
    tmp_path = f"{path}.tmp"
    with open(tmp_path, "w", encoding=encoding) as f:
        f.write(content)
    os.replace(tmp_path, path)


@dataclass
class Settings:
    min_employee_rate: float = 0.03
    employer_rate: float = 0.04
    auto_save: bool = False
    employee_data_path: str = ""
    logs_path: str = ""
    version: int = 1

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class SettingsService:
    def __init__(self, data_dir: str, settings_path: str):
        self._data_dir = data_dir
        self._settings_path = settings_path
        os.makedirs(self._data_dir, exist_ok=True)

    def _default_paths(self) -> Dict[str, str]:
        return {
            "employee_data_path": os.path.join(self._data_dir, "employees.json"),
            "logs_path": os.path.join(self._data_dir, "logs.txt"),
        }

    def _ensure_file(self, path: str, default_json: str) -> None:
        parent = os.path.dirname(path)
        if parent and not os.path.exists(parent):
            os.makedirs(parent, exist_ok=True)
        if not os.path.exists(path):
            atomic_write(path, default_json)

    def load(self) -> Settings:
        # Create defaults on first run
        if not os.path.exists(self._settings_path):
            defaults = Settings(**self._default_paths())
            atomic_write(self._settings_path, json.dumps(defaults.to_dict(), indent=2))

        with open(self._settings_path, "r", encoding="utf-8") as f:
            raw = json.load(f)

        # Merge with defaults
        merged = {**Settings(**self._default_paths()).to_dict(), **raw}
        settings = Settings(**merged)

        # Ensure employees file exists as JSON array
        self._ensure_file(settings.employee_data_path, "[]")
        # Ensure logs path exists
        self._ensure_file(settings.logs_path, "")

        return settings

    def save(self, settings: Settings) -> Settings:
        # Ensure paths exist then write atomically
        self._ensure_file(settings.employee_data_path, "[]")
        self._ensure_file(settings.logs_path, "")
        atomic_write(self._settings_path, json.dumps(settings.to_dict(), indent=2))
        return settings

    def update(self, payload: Dict[str, Any]) -> Settings:
        current = self.load()
        allowed = set(Settings().__dict__.keys())
        updated: Dict[str, Any] = current.to_dict()

        for k, v in payload.items():
            if k in allowed and v is not None:
                updated[k] = v

        new_settings = Settings(**updated)
        return self.save(new_settings)

    def migrate_legacy_employee_path(self) -> Settings:
        """If legacy data.json is present or referenced, migrate to employees.json.

        - If settings points to data.json, update it to employees.json
        - If legacy file exists and new file doesn't, rename it
        - Persist updated settings
        """
        settings = self.load()
        legacy_path = os.path.join(self._data_dir, "data.json")
        new_path = os.path.join(self._data_dir, "employees.json")

        needs_update = False

        # If settings explicitly reference legacy filename, switch to new
        if os.path.abspath(settings.employee_data_path) == os.path.abspath(legacy_path):
            settings.employee_data_path = new_path
            needs_update = True

        # If legacy file exists and new file does not, move it
        if os.path.exists(legacy_path) and not os.path.exists(new_path):
            os.replace(legacy_path, new_path)
            if not needs_update:
                settings.employee_data_path = new_path
                needs_update = True

        if needs_update:
            self.save(settings)

        return settings
