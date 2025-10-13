import logging
import os
import re
import zipfile
from typing import Optional, Dict, List, Tuple, Any

logger = logging.getLogger(__name__)

def parse_pension_data(filepath: str) -> List[list]:
    """Parse spreadsheet (Excel or CSV) and extract rows following the PENS marker.

    Returns a list of rows: [employee_str, ee, er, total]
    """
    # Lazy import pandas only when this function is called
    import pandas as pd
    
    ext = os.path.splitext(filepath)[1].lower()
    if ext == ".xlsx":
        # Guard against mislabeled CSVs with .xlsx extension
        if not zipfile.is_zipfile(filepath):
            try:
                return _read_csv_as_dataframe(filepath)
            except Exception as e:
                raise ValueError(
                    "File has .xlsx extension but is not a valid Excel file. "
                    "If it's a CSV, rename to .csv or re-export as real .xlsx."
                ) from e
        df_raw = pd.read_excel(filepath, header=None, engine="openpyxl")
    elif ext == ".xls":
        # Try legacy .xls via xlrd if available; otherwise attempt CSV fallback
        try:
            df_raw = pd.read_excel(filepath, header=None, engine="xlrd")
        except Exception:
            # Some .xls files are actually CSV or unsupported; try CSV
            try:
                return _read_csv_as_dataframe(filepath)
            except Exception as e:
                raise ValueError(
                    "Could not read .xls file. Install xlrd<2.0 or save the file as .xlsx/.csv."
                ) from e
    elif ext == ".csv":
        df_raw = _read_csv_as_dataframe(filepath)
    else:
        # Unknown extension: try to detect ZIP (xlsx) or CSV
        if zipfile.is_zipfile(filepath):
            df_raw = pd.read_excel(filepath, header=None, engine="openpyxl")
        else:
            try:
                df_raw = _read_csv_as_dataframe(filepath)
            except Exception:
                raise ValueError("Unsupported file type. Please select CSV or Excel file.")
    logger.info("Starting to parse data: %s", filepath)
    data: List[list] = []
    for _, row in df_raw.iterrows():
        values = row.tolist()
        for idx, val in enumerate(values):
            if str(val).strip().upper() == "PENS":
                emp = None
                ee = er = total = None
                for next_val in values[idx + 1:]:
                    val_str = str(next_val).strip()
                    if val_str == "" or val_str.lower() == "nan":
                        continue
                    if emp is None:
                        emp = val_str
                        continue
                    if is_numeric(val_str):
                        num_val = float(val_str)
                        if ee is None:
                            ee = num_val
                        elif er is None:
                            er = num_val
                        elif total is None:
                            total = num_val
                            break
                if emp and ee is not None and er is not None and total is not None:
                    data.append([emp, ee, er, total])
                break
    return data


def _read_csv_as_dataframe(filepath: str):
    """Read CSV with common Windows encodings and Python engine."""
    import pandas as pd
    try:
        return pd.read_csv(filepath, header=None, encoding="utf-8-sig", engine="python")
    except UnicodeDecodeError:
        # Fallback to cp1252 for common Windows-exported CSVs
        return pd.read_csv(filepath, header=None, encoding="cp1252", engine="python", errors="ignore")
def extract_pension_data(values: list) -> Optional[list]:
        """Extract employee and pension amounts from row values"""
        emp = None
        ee = er = total = None
        
        for val in values:
            val_str = str(val).strip()
            
            # Skip NaN values
            if val_str.lower() == 'nan' or val_str == '':
                continue
            
            # First non-empty value is employee name
            if emp is None:
                emp = val_str
                continue
            
            # Check if value is numeric (improved logic)
            if is_numeric(val_str):
                num_val = float(val_str)
                if ee is None:
                    ee = num_val
                elif er is None:
                    er = num_val
                elif total is None:
                    total = num_val
                    break  # All values found
        
        # Validate all required data is present
        if emp and all(val is not None for val in [ee, er, total]):
            emp_data = split_employee_string(emp)
            return {
                "id": emp_data["id"],
                "first_name": emp_data["first_name"],
                "last_name": emp_data["last_name"],
                "ee": ee,
                "er": er,
                "total_contribution": total}
        return None

def is_numeric(value: str) -> bool:
    try:
        float(value)
        return True
    except ValueError:
        return False

def split_employee_string(name_str: str) -> Dict[str, str]:
    """
    Parse 'LastName, FirstName (ID)' into id, first_name, last_name
    Example: 'Alexander, Alston (ALEX122)'
    """
    name_str = name_str.strip()

    # Extract ID in parentheses
    emp_id = ""
    id_match = re.search(r"\(([^)]+)\)$", name_str)
    if id_match:
        emp_id = id_match.group(1).strip()
        # remove the (ID) part from the string
        name_str = re.sub(r"\s*\([^)]+\)$", "", name_str).strip()

    # Split into Last, First
    if "," in name_str:
        last_name, first_name = [x.strip() for x in name_str.split(",", 1)]
    else:
        parts = name_str.split()
        last_name = parts[-1] if len(parts) > 1 else ""
        first_name = " ".join(parts[:-1]) if len(parts) > 1 else parts[0]

    return {
        "id": emp_id,
        "first_name": first_name,
        "last_name": last_name
    }



# Calculation methods (optimized)

def calculate_salary(employer_amount: float, employer_rate: float) -> float:
    """Calculate salary based on employer contribution and rate"""
    if employer_rate <= 0:
        raise ValueError("Employer rate must be greater than 0")
    return round(employer_amount / employer_rate, 2)

def calculate_voluntary_contribution(employee_amount: float, salary: float,settings:dict) -> float:
    """Calculate voluntary contribution above minimum"""
    min_contribution = salary * settings["min_employee_rate"]
    return round(abs(employee_amount - min_contribution), 2)


def calculate_voluntary_percentage(voluntary_contribution: float, salary: float) -> float:
    """Calculate voluntary contribution as percentage of salary"""
    if salary <= 0:
        return 0.0
    return round((voluntary_contribution / salary) * 100, 1)


def calculate_total_contribution(employer_amount: float, employee_amount: float) -> float:
    """Calculate total pension contribution"""
    return round(employer_amount + employee_amount, 2)




def calculate_employee_data(pension_data: list, data: list, settings: dict) -> list:
    employee_data = []
    baseline_by_id = {str(item.get("id", "")).strip(): item for item in data if isinstance(item, dict)}
    # Also index by name for cases where id is missing
    def _key_name(first: str, last: str) -> str:
        return f"{(first or '').strip().lower()}|{(last or '').strip().lower()}"

    baseline_by_name = {
        _key_name(item.get("first_name", ""), item.get("last_name", "")): item
        for item in data
        if isinstance(item, dict)
    }
    employer_rate = settings.get("employer_rate", 0.0)
    if not isinstance(employer_rate, (int, float)) or employer_rate <= 0:
        raise ValueError("Invalid employer_rate in settings")
    for row in pension_data:
        cert_number = ""
        company = ""
        row_id = str(row.get("id", "")).strip()
        existing = baseline_by_id.get(row_id) if row_id else None
        if not existing:
            # fallback to name match when id is absent/not found
            existing = baseline_by_name.get(_key_name(row.get("first_name", ""), row.get("last_name", "")))
        if existing:
            cert_number = existing.get("cert_number") or ""
            company = existing.get("company") or ""
        salary = calculate_salary(row["er"], float(employer_rate))
        voluntary_contribution = calculate_voluntary_contribution(row["ee"], salary, settings)
        voluntary_percentage = calculate_voluntary_percentage(voluntary_contribution, salary)
        total_contribution = calculate_total_contribution(row["er"], row["ee"])
        # Build a user-facing note about presence and certificate status
        in_db = existing is not None
        has_cert = bool(cert_number)
        if not in_db and not has_cert:
            note = "new employee; missing cert number"
        elif not in_db:
            note = "new employee"
        elif not has_cert:
            note = "missing cert number"
        else:
            note = "in database"

        employee_data.append({
            "id": row.get("id", ""),
            "first_name": row.get("first_name", ""),
            "last_name": row.get("last_name", ""),
            "salary": salary,
            "ee": row.get("ee", 0),
            "er": row.get("er", 0),
            "voluntary_contribution": voluntary_contribution,
            "voluntary_percentage": voluntary_percentage,
            "total_contribution": total_contribution,
            "cert_number": cert_number,
            "company": company,
            "note": note,
        })
    return employee_data

def parse_csv_data(filepath: str, data: list, settings: dict) -> Tuple[Dict[str, Any], int]:
    try:
        if not filepath:
            return {"ok": False, "message": "No filepath provided"}, 400
        if not os.path.exists(filepath):
            return {"ok": False, "message": "This file does not exist"}, 400
        if data is None:
            return {"ok": False, "message": "No baseline data provided"}, 400
        if not settings:
            return {"ok": False, "message": "No settings provided"}, 400

        pension_data = parse_pension_data(filepath)
        if not pension_data:
            logger.warning("No pension data found")
            return {"ok": False, "message": "No pension data found"}, 400
        transform_pension_data = []
        for row in pension_data:
            parsed = extract_pension_data(row)
            if parsed:
                transform_pension_data.append(parsed)

        if not transform_pension_data:
            logger.warning("No transformed pension data found")
            return {"ok": False, "message": "No transformed pension data found"}, 400
        employee_data = calculate_employee_data(transform_pension_data, data, settings)
        return {
            "ok": True,
            "data": employee_data,
            "meta": {
                "input_rows": len(pension_data),
                "parsed_rows": len(transform_pension_data),
                "output_rows": len(employee_data)
            }
        }, 200
    except Exception as e:
        logger.exception("Error: %s", e)
        return {"ok": False, "message": f"Error: {e}"}, 500


