import argparse
import json
import os
import re
import shutil
from datetime import datetime

from services.settings import SettingsService


CERT_RE = re.compile(r"^V120-\d{4,5}-?$", re.IGNORECASE)


def load_employees(path: str):
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, list):
        raise ValueError("Employee data file must contain a JSON array")
    return data


def save_employees(path: str, data):
    tmp = f"{path}.tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    os.replace(tmp, path)


def correct_cert_numbers(data: list, dry_run: bool = False):
    updated = 0
    total = 0
    for emp in data:
        if not isinstance(emp, dict):
            continue
        total += 1
        raw = emp.get("cert_number")
        if raw is None or str(raw).strip() == "":
            continue  # empty allowed
        s = str(raw).strip()
        if CERT_RE.match(s):
            # Keep trimmed canonical spacing; preserve dashes
            if s != raw:
                if not dry_run:
                    emp["cert_number"] = s
                updated += 1
            continue
        # Not matching -> set to None
        if not dry_run:
            emp["cert_number"] = None
        updated += 1
    return {"updated": updated, "total": total}


def main():
    parser = argparse.ArgumentParser(description="Correct invalid certificate numbers in employees.json")
    parser.add_argument("--dry-run", action="store_true", help="Run without writing changes")
    parser.add_argument("--file", help="Path to employees JSON (defaults to settings employee_data_path)")
    args = parser.parse_args()

    svc = SettingsService(
        data_dir=os.path.dirname(SettingsService.__init__.__code__.co_filename)  # placeholder; will be ignored below
        if False else os.path.join(os.path.expanduser("~"), "."),
        settings_path=os.path.join(os.path.expanduser("~"), "dummy.json"),
    )
    # Load actual settings from default per-user location
    # Our SettingsService requires explicit paths; reuse logic from app: per-user data dir
    # Fallback to environment var EMPLOYEE_DATA_PATH if provided
    employee_path = args.file
    if not employee_path:
        # Try to mirror app logic
        app_name = "PayrollTool"
        if os.name == "nt":
            base = os.environ.get("APPDATA") or os.path.expanduser("~")
            data_dir = os.path.join(base, app_name)
        elif os.uname().sysname.lower().startswith("darwin") if hasattr(os, 'uname') else False:
            data_dir = os.path.join(os.path.expanduser("~/Library/Application Support"), app_name)
        else:
            data_dir = os.path.join(os.path.expanduser("~/.local/share"), app_name)
        employee_path = os.environ.get("EMPLOYEE_DATA_PATH") or os.path.join(data_dir, "employees.json")

    if not os.path.exists(employee_path):
        raise SystemExit(f"Employee data file not found: {employee_path}")

    print(f"Using employee data: {employee_path}")
    data = load_employees(employee_path)

    # Backup
    if not args.dry_run:
        ts = datetime.now().strftime("%Y%m%d-%H%M%S")
        backup_path = f"{employee_path}.bak-{ts}"
        shutil.copy2(employee_path, backup_path)
        print(f"Backup created: {backup_path}")

    stats = correct_cert_numbers(data, dry_run=args.dry_run)
    print(f"Scanned {stats['total']} records; corrected {stats['updated']} entries")

    if not args.dry_run:
        save_employees(employee_path, data)
        print("Saved corrected data.")
    else:
        print("Dry run complete; no changes written.")


if __name__ == "__main__":
    main()

