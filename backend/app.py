from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from services.settings import SettingsService, Settings
from services.store import JsonEmployeeStore
import logging
import os
import io
import sys
import socket
from waitress import serve
from contextlib import closing
import json
import threading
import queue
from flask import Response, stream_with_context
logger = logging.getLogger(__name__)


# Resolve application directory (works for source and PyInstaller builds)
def _get_resources_dir() -> str:
    """Return the Electron resources directory.

    - Packaged: parent of the backend executable directory (..\resources)
    - Dev (source): <project_root>\resources
    """
    try:
        if getattr(sys, "frozen", False):  # PyInstaller
            exe_dir = os.path.dirname(sys.executable)
            # If our exe is under .../resources/backend, prefer the parent .../resources
            parent = os.path.dirname(exe_dir)
            if os.path.basename(exe_dir).lower() == "backend":
                return parent
            return exe_dir
    except Exception:
        pass
    # Source run: backend/app.py => project root is parent of backend
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    return os.path.join(project_root, "resources")


def _get_data_dir() -> str:
    """Return the resolved data directory, preferring PAYROLL_DATA_DIR when set.

    Electron sets PAYROLL_DATA_DIR to <resources>/data for packaged apps.
    In dev, fall back to <project_root>/resources/data.
    """
    env_dir = os.environ.get("PAYROLL_DATA_DIR")
    if env_dir:
        try:
            p = os.path.abspath(env_dir)
            os.makedirs(p, exist_ok=True)
            return p
        except Exception:
            pass
    return os.path.join(_get_resources_dir(), "data")


# Removed legacy user-data directory helpers; app data is under resources

def find_free_port(start_port=5001, max_port=6000):
    """Find an available port starting from start_port."""
    for port in range(start_port, max_port + 1):
        with closing(socket.socket(socket.AF_INET, socket.SOCK_STREAM)) as sock:
            try:
                sock.bind(('127.0.0.1', port))
                return port
            except OSError:
                continue
    raise RuntimeError(f"No free port found between {start_port} and {max_port}")

def get_backend_port():
    """Get backend port from environment or find a free one."""
    try:
        # Try to use the port from environment first
        env_port = os.getenv("BACKEND_PORT")
        if env_port:
            port = int(env_port)
            # Test if the specified port is available
            with closing(socket.socket(socket.AF_INET, socket.SOCK_STREAM)) as sock:
                sock.bind(('127.0.0.1', port))
                return port
    except (ValueError, OSError):
        pass
    
    # Fall back to finding any free port
    return find_free_port()



# Choose a writable data directory within the app resources (or PAYROLL_DATA_DIR)
DATA_DIR = _get_data_dir()
os.makedirs(DATA_DIR, exist_ok=True)
# Print data dir for diagnostics in dev/packaged
try:
    print(f"DATA_DIR:{DATA_DIR}", flush=True)
except Exception:
    pass

# App-managed files (no absolute machine-specific paths)
SETTINGS_PATH = os.path.join(DATA_DIR, "settings.json")

DEFAULT_SETTINGS = {
    # retained for reference; actual defaults are managed by SettingsService
    "min_employee_rate": 0.03,
    "employer_rate": 0.04,
    "auto_save": False,
    "employee_data_path": os.path.join(DATA_DIR, "employees.json"),
    "logs_path": os.path.join(DATA_DIR, "logs.txt"),
}


def init_app():
    # Use SettingsService to manage defaults and files (handles path coercion)
    svc = SettingsService(DATA_DIR, SETTINGS_PATH)
    settings = svc.load().to_dict()
    return settings

def create_app():
    logger = logging.getLogger(__name__)
    app = Flask(__name__)
    # CORS is typically unnecessary when calling from Electron's main process,
    # but leaving it on won't hurt. Lock down if calling from renderer.
    CORS(app)

    settings = init_app()
    settings_svc = SettingsService(DATA_DIR, SETTINGS_PATH)
    store = JsonEmployeeStore(settings["employee_data_path"]) 
    db = store.get_all()
    
    # Configure logging to write errors to log file
    try:
        log_file = settings.get("logs_path")
        if log_file:
            # Ensure log directory exists
            log_dir = os.path.dirname(log_file)
            if log_dir:
                os.makedirs(log_dir, exist_ok=True)
            
            # Set up file handler for logging
            file_handler = logging.FileHandler(log_file, encoding='utf-8')
            file_handler.setLevel(logging.ERROR)
            file_handler.setFormatter(logging.Formatter(
                '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
                datefmt='%Y-%m-%d %H:%M:%S'
            ))
            
            # Add handler to root logger so all modules can use it
            root_logger = logging.getLogger()
            root_logger.setLevel(logging.INFO)
            root_logger.addHandler(file_handler)
            
            # Also add console handler to see logs in terminal
            console_handler = logging.StreamHandler()
            console_handler.setLevel(logging.INFO)
            console_handler.setFormatter(logging.Formatter('%(levelname)s: %(message)s'))
            root_logger.addHandler(console_handler)
            
            logger.info(f"Logging configured. Errors will be written to: {log_file}")
    except Exception as e:
        print(f"Warning: Failed to configure file logging: {e}", flush=True)

    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify(ok=True), 200


    @app.route("/api/settings", methods=["GET"])
    def get_settings():
        try:
            # Perform legacy migration when settings are requested
            migrated = settings_svc.migrate_legacy_employee_path()
            return jsonify({"settings": migrated.to_dict()}), 200
        except Exception as e:
            return jsonify(ok=False, message="Failed to read settings", details=str(e)), 500

    @app.route("/api/settings", methods=["PUT"])  # partial update
    def put_settings():
        nonlocal settings, store, db
        payload = request.get_json(silent=True) or {}
        try:
            updated = settings_svc.update(payload)
            settings = updated.to_dict()
            store = JsonEmployeeStore(settings["employee_data_path"])  # refresh if path changed
            db = store.get_all()
            return jsonify({"settings": settings}), 200
        except Exception as e:
            return jsonify(ok=False, message="Failed to update settings", details=str(e)), 400

    @app.route("/api/employees", methods=["GET"])
    def get_employees():
        try:
            return jsonify({"data": store.get_all()}), 200
        except Exception as e:
            return jsonify(ok=False, message="Failed to read employees", details=str(e)), 500

    @app.route("/api/employees", methods=["PUT"])  # replace all
    def put_employees():
        try:
            payload = request.get_json(silent=True)
            if not isinstance(payload, list):
                return jsonify(ok=False, message="Body must be an array of employees"), 400
            # Validate required fields and cert uniqueness (normalize: ignore dashes/spaces, case)
            def norm_cert(v):
                # Preserve dashes; remove spaces and normalize case.
                # Treat blanks/NaN/None as empty.
                if v is None:
                    return ""
                s = str(v).strip()
                if not s or s.lower() in ("nan", "none"):
                    return ""
                return s.replace(" ", "").upper()

            seen_ids = set()
            seen_certs = set()
            import re
            cert_re = re.compile(r"^V120-\d{4,5}-?$", re.IGNORECASE)
            # Map existing by id to relax validation for legacy incomplete rows
            existing = store.get_all()
            by_id_existing = {str(e.get("id")).strip(): e for e in existing if isinstance(e, dict) and str(e.get("id") or "").strip()}
            for idx, emp in enumerate(payload):
                if not isinstance(emp, dict):
                    return jsonify(ok=False, message=f"Employee at index {idx} is not an object"), 400
                # ID is always required
                emp_id = str(emp.get("id") or "").strip()
                if not emp_id:
                    return jsonify(ok=False, message=f"Field 'id' is required for employee at index {idx}"), 400
                is_existing = emp_id in by_id_existing
                # Required fields for new employees only (be lenient for legacy existing records)
                if not is_existing:
                    for key in ("first_name", "last_name", "company"):
                        val = str(emp.get(key, ""))
                        if not val.strip():
                            return jsonify(ok=False, message=f"Field '{key}' is required for employee at index {idx}"), 400
                if emp_id in seen_ids:
                    return jsonify(ok=False, message=f"Duplicate employee id '{emp_id}' in payload"), 400
                seen_ids.add(emp_id)

                raw_cert = str(emp.get("cert_number") if emp.get("cert_number") is not None else "").strip()
                cert_norm = norm_cert(raw_cert)
                if cert_norm:
                    # Validate format (allow trailing dash, 4 or 5 digits per business rule)
                    if not cert_re.match(raw_cert):
                        return jsonify(ok=False, message=f"Invalid certificate format at index {idx}. Use V120-xxxxx or V120-xxxxx-"), 400
                    if cert_norm in seen_certs:
                        return jsonify(ok=False, message=f"Duplicate certificate number in payload (normalized): {emp.get('cert_number')}"), 400
                    seen_certs.add(cert_norm)
            store.save_all(payload)
            return jsonify(ok=True), 200
        except Exception as e:
            return jsonify(ok=False, message="Failed to save employees", details=str(e)), 500

    @app.route("/api/employees/bulk-import", methods=["POST"])  # import from json/xlsx
    def bulk_import_employees():
        try:
            payload = request.get_json(silent=True) or {}
            filepath = str(payload.get("filepath") or "").strip()
            mode = (payload.get("mode") or "upsert").lower()
            if mode not in ("append", "upsert"):
                return jsonify(ok=False, message="Invalid mode; use 'append' or 'upsert'"), 400
            if not filepath or not os.path.exists(filepath):
                return jsonify(ok=False, message="Valid filepath is required"), 400

            # Load file
            ext = os.path.splitext(filepath)[1].lower()
            rows = []
            if ext == ".json":
                with open(filepath, "r", encoding="utf-8") as f:
                    data = json.load(f)
                if not isinstance(data, list):
                    return jsonify(ok=False, message="JSON must be an array"), 400
                rows = data
            elif ext in (".xlsx", ".xls"):
                # Lazy import to speed up startup
                import pandas as pd  # type: ignore
                try:
                    if ext == ".xlsx":
                        df = pd.read_excel(filepath, engine="openpyxl")
                    else:
                        df = pd.read_excel(filepath)  # let pandas pick engine
                except Exception as e:
                    return jsonify(ok=False, message=f"Failed to read Excel: {e}"), 400
                # normalize headers
                df.columns = [str(c).strip().lower().replace(" ", "_") for c in df.columns]
                # required headers
                required = ["id", "first_name", "last_name", "company"]
                for h in required:
                    if h not in df.columns:
                        return jsonify(ok=False, message=f"Missing required column in Excel: {h}"), 400
                # cert_number optional
                if "cert_number" not in df.columns:
                    df["cert_number"] = None
                rows = df[["id", "first_name", "last_name", "company", "cert_number"]].to_dict("records")
            else:
                return jsonify(ok=False, message="Unsupported file type; use .xlsx or .json"), 400

            # Validate and merge
            import re
            cert_re = re.compile(r"^V120-\d{4,5}-?$", re.IGNORECASE)
            def norm_cert(v):
                return "" if not v else str(v).replace(" ", "").upper()

            existing = store.get_all()
            by_id = {str(e.get("id")).strip(): e for e in existing if isinstance(e, dict)}
            seen_ids = set()
            seen_certs = set(norm_cert(e.get("cert_number")) for e in existing if isinstance(e, dict) and e.get("cert_number"))

            added = updated = skipped = 0
            errors = []

            for idx, emp in enumerate(rows):
                if not isinstance(emp, dict):
                    errors.append({"index": idx, "reason": "Row is not an object"})
                    skipped += 1
                    continue
                # Trim strings
                for k in ("id", "first_name", "last_name", "company", "cert_number"):
                    if k in emp and isinstance(emp[k], str):
                        emp[k] = emp[k].strip()
                # Required fields
                missing = [k for k in ("id", "first_name", "last_name", "company") if not str(emp.get(k, "")).strip()]
                if missing:
                    errors.append({"index": idx, "reason": f"Missing required: {', '.join(missing)}"})
                    skipped += 1
                    continue
                emp_id = str(emp.get("id")).strip()
                if emp_id in seen_ids:
                    errors.append({"index": idx, "reason": f"Duplicate id in file: {emp_id}"})
                    skipped += 1
                    continue
                seen_ids.add(emp_id)

                cert = emp.get("cert_number")
                if cert is not None and cert != "":
                    raw_cert = str(cert).strip()
                    # Treat pandas NaN/None-like and blank as empty -> skip checks
                    if raw_cert and raw_cert.lower() not in ("nan", "none"):
                        if not cert_re.match(raw_cert):
                            errors.append({"index": idx, "reason": f"Invalid certificate format: {raw_cert}"})
                            skipped += 1
                            continue
                        cert_norm = norm_cert(raw_cert)
                        # for append: ensure not in existing; for upsert: allow if belongs to same id
                        occupied_by_other = cert_norm in seen_certs and (not (emp_id in by_id and norm_cert(by_id[emp_id].get("cert_number")) == cert_norm))
                        if occupied_by_other:
                            errors.append({"index": idx, "reason": f"Duplicate certificate: {raw_cert}"})
                            skipped += 1
                            continue
                        # Reserve this certificate to prevent duplicates within the same import batch
                        seen_certs.add(cert_norm)

                if emp_id in by_id:
                    if mode == "append":
                        skipped += 1
                        continue
                    # upsert
                    by_id[emp_id].update({
                        "first_name": emp.get("first_name"),
                        "last_name": emp.get("last_name"),
                        "company": emp.get("company"),
                        "cert_number": emp.get("cert_number") or by_id[emp_id].get("cert_number")
                    })
                    updated += 1
                else:
                    by_id[emp_id] = {
                        "id": emp_id,
                        "first_name": emp.get("first_name"),
                        "last_name": emp.get("last_name"),
                        "company": emp.get("company"),
                        "cert_number": emp.get("cert_number") or ""
                    }
                    added += 1
                # Track certificate used in this batch, ignoring blanks/NaN
                if emp.get("cert_number") is not None:
                    rc = str(emp.get("cert_number")).strip()
                    if rc and rc.lower() not in ("nan", "none"):
                        seen_certs.add(norm_cert(rc))

            # Save
            store.save_all(list(by_id.values()))
            return jsonify(ok=True, added=added, updated=updated, skipped=skipped, errors=errors), 200
        except Exception as e:
            return jsonify(ok=False, message="Bulk import failed", details=str(e)), 500

    @app.route("/api/employees/template", methods=["GET"])  # download xlsx template
    def employees_template():
        try:
            # Lazy import to speed up startup
            import pandas as pd  # type: ignore
            cols = ["id", "first_name", "last_name", "company", "cert_number"]
            df = pd.DataFrame(columns=cols)
            df.loc[0] = ["", "", "", "", ""]
            bio = io.BytesIO()
            with pd.ExcelWriter(bio, engine="openpyxl") as writer:
                df.to_excel(writer, index=False, sheet_name="Employees")
            bio.seek(0)
            return send_file(bio, as_attachment=True, download_name="employees_template.xlsx", mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
        except Exception as e:
            return jsonify(ok=False, message="Failed to generate template", details=str(e)), 500

    @app.route("/api/employees/export", methods=["GET"])  # download current employees as xlsx
    def employees_export():
        try:
            import pandas as pd  # type: ignore
            rows = store.get_all() or []
            # Normalize to expected columns
            cols = ["id", "first_name", "last_name", "company", "cert_number"]
            norm = []
            for r in rows:
                if isinstance(r, dict):
                    norm.append({
                        "id": r.get("id", ""),
                        "first_name": r.get("first_name", ""),
                        "last_name": r.get("last_name", ""),
                        "company": r.get("company", ""),
                        "cert_number": r.get("cert_number", ""),
                    })
            df = pd.DataFrame(norm, columns=cols)
            bio = io.BytesIO()
            with pd.ExcelWriter(bio, engine="openpyxl") as writer:
                df.to_excel(writer, index=False, sheet_name="Employees")
            bio.seek(0)
            return send_file(bio, as_attachment=True, download_name="employees.xlsx", mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
        except Exception as e:
            return jsonify(ok=False, message="Failed to export employees", details=str(e)), 500

    @app.route("/api/parse-csv", methods=["POST"])
    def parse_csv():
        try:
            # Lazy import to avoid pandas overhead at startup
            from utils.parse_csv import parse_csv_data
            payload = request.get_json(silent=True) or {}
            filepath = payload.get("filepath")
            resp, status = parse_csv_data(filepath, store.get_all(), settings_svc.load().to_dict())
            return jsonify(resp), status
        except Exception as e:
            return jsonify({"ok": False, "message": "Failed to parse CSV", "details": str(e)}), 500

    @app.route("/api/process-sagicor", methods=["POST"])
    def process_sagicor():
        from utils.process_sagicor import process_sagicor_form as run_form
        try:
            payload = request.get_json(silent=True) or {}
            rows = payload.get("data") or []
            # Accept either single form_path or form_paths array
            if payload.get("form_path"):
                res = run_form(payload["form_path"], rows)
                status = 200 if res.get("ok") else 400
                return jsonify(res), status
            form_paths = payload.get("form_paths") or []
            if isinstance(form_paths, list) and len(form_paths) == 1:
                res = run_form(form_paths[0], rows)
                status = 200 if res.get("ok") else 400
                return jsonify(res), status
            elif isinstance(form_paths, list) and len(form_paths) > 1:
                results = []
                stats = {"total_files": len(form_paths), "succeeded": 0, "failed": 0}
                for p in form_paths:
                    try:
                        r = run_form(p, rows)
                        r["form_path"] = p
                        results.append(r)
                        if r.get("ok"):
                            stats["succeeded"] += 1
                        else:
                            stats["failed"] += 1
                    except Exception as e:
                        results.append({"ok": False, "message": str(e), "form_path": p})
                        stats["failed"] += 1
                return jsonify({"results": results, "stats": stats}), 200
            else:
                return jsonify({"ok": False, "message": "form_path or form_paths is required"}), 400
        except Exception as e:
            return jsonify({"ok": False, "message": "Error processing Sagicor form", "details": str(e)}), 500

    @app.route("/api/process-sagicor/stream", methods=["POST"])  # SSE streaming progress
    def process_sagicor_stream():
        try:
            payload = request.get_json(silent=True) or {}
            rows = payload.get("data") or []
            form_path = (payload.get("form_path") or "").strip()
            if not form_path:
                return jsonify({"ok": False, "message": "form_path is required"}), 400

            q: "queue.Queue[dict | None]" = queue.Queue()

            def sse(data: dict) -> str:
                try:
                    return f"data: {json.dumps(data)}\n\n"
                except Exception as e:
                    # Ensure we never break the stream on serialization
                    return f"data: {{\"ok\":false,\"event\":\"error\",\"message\":{json.dumps(str(e))}}}\n\n"

            def progress(ev: dict):
                try:
                    q.put(ev)
                except Exception:
                    pass

            def worker():
                try:
                    from utils.process_sagicor import Sagicor
                    sagicor = Sagicor(form_path)
                    summary, errors = sagicor.process_form(rows, progress_callback=progress)
                    q.put({"event": "complete", "ok": True, "summary": summary, "errors": errors})
                except Exception as e:
                    q.put({"event": "error", "ok": False, "message": str(e)})
                finally:
                    q.put(None)

            t = threading.Thread(target=worker, daemon=True)
            t.start()

            @stream_with_context
            def generate():
                # initial
                yield sse({"event": "connected"})
                while True:
                    item = q.get()
                    if item is None:
                        break
                    yield sse(item)

            resp = Response(generate(), mimetype="text/event-stream")
            resp.headers["Cache-Control"] = "no-cache"
            resp.headers["X-Accel-Buffering"] = "no"  # disable buffering on proxies like nginx
            return resp
        except Exception as e:
            return jsonify({"ok": False, "message": "Failed to start streaming", "details": str(e)}), 500

    return app

if __name__ == "__main__":
    try:
        print("BACKEND_START: initializing app", flush=True)
        app = create_app()
        port = get_backend_port()
        host = os.getenv("BACKEND_HOST", "127.0.0.1")
        print(f"FLASK_PORT:{port}", flush=True)
        serve(app, host=host, port=port)
    except Exception as e:
        # Surface fatal startup errors to stdout so Electron can display them
        try:
            print(f"BACKEND_FATAL: {type(e).__name__}: {e}", flush=True)
        except Exception:
            pass
        raise
 

