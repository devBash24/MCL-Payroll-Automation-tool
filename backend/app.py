from flask import Flask, jsonify, request
from flask_cors import CORS
from utils.dashboard import get_app_data
from utils.database import Database
import logging
from utils.parse_csv import parse_csv_data
import json
import os
import sys
import socket
from utils.process_sagicor import process_sagicor_form
from waitress import serve
from contextlib import closing
import logging
import xlwings as xw
logger = logging.getLogger(__name__)
# Determine a safe, per-user writable data directory
APP_NAME = "PayrollTool"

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



def _get_user_data_dir() -> str:
    """Return a per-user, writable data directory (cross-platform)."""
    if os.name == "nt":  # Windows
        base = os.environ.get("APPDATA") or os.path.expanduser("~")
        return os.path.join(base, APP_NAME)
    elif sys.platform == "darwin":  # macOS
        return os.path.join(os.path.expanduser("~/Library/Application Support"), APP_NAME)
    else:  # Linux and others
        return os.path.join(os.path.expanduser("~/.local/share"), APP_NAME)

DATA_DIR = _get_user_data_dir()
os.makedirs(DATA_DIR, exist_ok=True)

# App-managed files (no absolute machine-specific paths)
SETTINGS_PATH = os.path.join(DATA_DIR, "settings.json")

DEFAULT_SETTINGS = {
    "min_employee_rate": 0.03,
    "employer_rate": 0.04,
    "auto_save": False,
    # Store app data within the per-user data directory by default
    "employee_data_path": os.path.join(DATA_DIR, "data.json"),
    "logs_path": os.path.join(DATA_DIR, "logs.txt"),
}

def find_available_port(start_port=5001):
    """Find an available port starting from start_port"""
    for port in range(start_port, start_port + 100):
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.bind(('127.0.0.1', port))
                return port
        except OSError:
            continue
    raise Exception("No available port found")

def notify_electron_port(port):
    """Send port information to Electron via socket"""
    electron_port = os.getenv('ELECTRON_SOCKET_PORT')
    if not electron_port:
        print("No ELECTRON_SOCKET_PORT found, skipping notification")
        return
        
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.connect(('127.0.0.1', int(electron_port)))
            message = json.dumps({
                'type': 'backend_port',
                'port': port
            })
            s.send(message.encode())
            print(f"Notified Electron of port {port}")
    except Exception as e:
        print(f"Failed to notify Electron: {e}")

def init_app():
    # Ensure settings file exists with sane defaults
    if not os.path.exists(SETTINGS_PATH):
        with open(SETTINGS_PATH, "w", encoding="utf-8") as f:
            json.dump(DEFAULT_SETTINGS, f)

    # Load settings
    with open(SETTINGS_PATH, "r", encoding="utf-8") as f:
        settings = json.load(f)

    # Ensure parent directory for employee data exists
    emp_dir = os.path.dirname(settings.get("employee_data_path", ""))
    if emp_dir and not os.path.exists(emp_dir):
        os.makedirs(emp_dir, exist_ok=True)

    # Ensure employee data file exists (initialize as empty list)
    if not os.path.exists(settings["employee_data_path"]):
        with open(settings["employee_data_path"], "w", encoding="utf-8") as f:
            json.dump([], f)
    logger.info(f"Settings loaded: {settings}")
    return settings

def create_app():
    logger = logging.getLogger(__name__)
    app = Flask(__name__)
    # CORS is typically unnecessary when calling from Electron's main process,
    # but leaving it on won't hurt. Lock down if calling from renderer.
    CORS(app)

    settings = init_app()
    client = Database(settings["employee_data_path"])
    db = client.init_db()

    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify(ok=True), 200

    @app.route("/api/hello", methods=["GET"])
    def hello():
        return jsonify(ok=True, message="Hello from Flask Bash!")

    @app.route("/api/app-data", methods=["GET"])
    def app_data():
        # Normalize to an array for the frontend
        normalized = db if isinstance(db, list) else []
        return jsonify({"data": normalized, "settings": settings}), 200

    @app.route("/api/update-employee", methods=["POST"])
    def update_employee():
        data = request.get_json(silent=True) or {}
        if data:
            client.save_db(data)
            return jsonify(message="Employee data updated successfully"), 200
        else:
            return jsonify(message="No data provided"), 400

    @app.route("/api/parse-csv", methods=["POST"])
    def parse_csv():
        return parse_csv_data(db, settings)

    @app.route("/api/process-sagicor", methods=["POST"])
    def process_sagicor():
        payload = request.get_json(silent=True) or {}
        form_paths = payload.get("form_paths", [])
        data = payload.get("data", {})
        return process_sagicor_form(form_paths=form_paths, data=data)

    @app.route("/api/update-settings", methods=["POST"])
    def update_settings():
        nonlocal settings, client, db
        payload = request.get_json(silent=True) or {}

        # Only allow known keys
        allowed_keys = set(DEFAULT_SETTINGS.keys())
        updated = False
        new_settings = dict(settings)
        for k, v in payload.items():
            if k in allowed_keys and v is not None:
                new_settings[k] = v
                updated = True

        if not updated:
            return jsonify(message="No valid settings provided"), 400

        # Ensure directories/files exist for paths
        emp_path = new_settings.get("employee_data_path")
        if emp_path:
            emp_dir = os.path.dirname(emp_path)
            if emp_dir and not os.path.exists(emp_dir):
                os.makedirs(emp_dir, exist_ok=True)
            if not os.path.exists(emp_path):
                # Initialize as empty list to match frontend expectations
                with open(emp_path, "w", encoding="utf-8") as f:
                    json.dump([], f)

        logs_path = new_settings.get("logs_path")
        if logs_path:
            logs_dir = os.path.dirname(logs_path)
            if logs_dir and not os.path.exists(logs_dir):
                os.makedirs(logs_dir, exist_ok=True)
            if not os.path.exists(logs_path):
                with open(logs_path, "a", encoding="utf-8"):
                    pass
        
    @app.route("/api/excel", methods=["GET"])
    def excel():
        wb = None
        try:
            wb = xw.Book("C:/Users/bashj/OneDrive/Documents/Projects/Payroll tool/backend/V12-Contribution Listing - SAMPLE.xlsx")
            yield wb
        finally:
            if wb:
                wb.activate()
                wb.save()
        return jsonify(message="Excel file saved"), 200

        # Persist to disk
        with open(SETTINGS_PATH, "w", encoding="utf-8") as f:
            json.dump(new_settings, f)

        # Swap in-memory settings and DB client if path changed
        settings = new_settings
        try:
            client = Database(settings["employee_data_path"])
            db = client.init_db()
        except Exception:
            # Keep previous db on failure
            pass

        return jsonify(message="Settings updated", settings=settings), 200

    return app

if __name__ == "__main__":
    app = create_app()
    port = get_backend_port()
    host = os.getenv("BACKEND_HOST", "127.0.0.1")
    
    
    print(f"FLASK_PORT:{port}", flush=True)
    serve(app, host=host, port=port)
 
