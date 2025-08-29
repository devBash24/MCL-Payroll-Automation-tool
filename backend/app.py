from flask import Flask, jsonify, request
from flask_cors import CORS
from utils.dashboard import get_app_data
from utils.database import Database
import logging
from utils.parse_csv import parse_csv_data
import json
import os
import sys
from utils.process_sagicor import process_sagicor_form

# Determine a safe, per-user writable data directory
APP_NAME = "PayrollTool"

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
CERTIFICATES_PATH = os.path.join(DATA_DIR, "certificates.json")
SETTINGS_PATH = os.path.join(DATA_DIR, "settings.json")

DEFAULT_SETTINGS = {
    "min_employee_rate": 0.03,
    "employer_rate": 0.04,
    "auto_save": False,
    # Store app data within the per-user data directory by default
    "employee_data_path": os.path.join(DATA_DIR, "data.json"),
    "logs_path": os.path.join(DATA_DIR, "logs.txt"),
}


def init_app():
    # Ensure settings file exists with sane defaults
    if not os.path.exists(SETTINGS_PATH):
        with open(SETTINGS_PATH, "w") as f:
            json.dump(DEFAULT_SETTINGS, f)

    # Load settings
    with open(SETTINGS_PATH, "r") as f:
        settings = json.load(f)

    # Ensure parent directory for employee data exists
    emp_dir = os.path.dirname(settings.get("employee_data_path", ""))
    if emp_dir and not os.path.exists(emp_dir):
        os.makedirs(emp_dir, exist_ok=True)

    # Ensure employee data file exists
    if not os.path.exists(settings["employee_data_path"]):
        with open(settings["employee_data_path"], "w") as f:
            json.dump({}, f)

    # Initialize certificates file if we ever need it
    if not os.path.exists(CERTIFICATES_PATH):
        with open(CERTIFICATES_PATH, "w") as f:
            json.dump({}, f)

    return settings
    


def create_app():
    logger = logging.getLogger(__name__)
    app = Flask(__name__)
    CORS(app)
    settings = init_app()
    client = Database(settings["employee_data_path"])
    db = client.init_db()

    @app.route("/api/hello", methods=["GET"])
    def hello():
        return jsonify(message="Hello from Flask Bash!")

    @app.route("/api/app-data", methods=["GET"])
    def app_data():
        return get_app_data(db)

    @app.route("/api/update-employee", methods=["POST"])
    def update_employee():
       data = request.json
       if data:
        client.save_db(data)
        return jsonify(message="Employee data updated successfully"), 200
       else:
        return jsonify(message="No data provided"), 400
        
    @app.route("/api/parse-csv", methods=["POST"]) 
    def parse_csv():
        return parse_csv_data(db,settings)

    @app.route("/api/process-sagicor", methods=["POST"])
    def process_sagicor():
       return process_sagicor_form()



    return app


if __name__ == "__main__":
    app = create_app()
    # Use DEBUG env var to control debug mode; default to False in packaged runs
    debug_mode = os.environ.get("FLASK_DEBUG", "0") == "1"
    app.run(host="127.0.0.1", port=5001, debug=debug_mode)

    # with open("C:/Users/bashj/OneDrive/Documents/Projects/Payroll tool/backend/employee_data.json", "r") as f:
    #     data = json.load(f)
    # form_path = "C:/Users/bashj/OneDrive/Documents/Projects/Payroll tool/backend/V12-Contribution Listing - SAMPLE.xlsx"
    # result = process_sagicor_form(form_path,data)
    # print(result)

    
