import pandas as pd
from typing import Optional, Dict
from flask import jsonify
import re
import os
from flask import request
def parse_pension_data(filepath: str):
        """
        Parse spreadsheet file (Excel or CSV) to extract pension data
        
        Optimized version with better error handling and performance
        """
        ext = os.path.splitext(filepath)[1].lower()
        if ext in [".xlsx", ".xls"]:
            df_raw = pd.read_excel(filepath, header=None)
        elif ext == ".csv":
            df_raw = pd.read_csv(filepath, header=None)
        else:
            raise ValueError("Unsupported file type. Please select CSV or Excel file.")
        print("Starting to parse excel data...")
        data = []
        for _, row in df_raw.iterrows():
            values = row.tolist()
            for idx, val in enumerate(values):
                if str(val).strip().upper() == "PENS":
                    emp = None
                    ee = er = total = None
                    for next_val in values[idx + 1:]:
                        val_str = str(next_val).strip()
                        if emp is None and val_str != "nan":
                            emp = val_str

                        elif val_str.replace(".", "", 1).isdigit():
                            num_val = float(val_str)
                            if ee is None:
                                ee = num_val
                            elif er is None:
                                er = num_val
                            elif total is None:
                                total = num_val
                                break  # All found

                    if emp and ee is not None and er is not None and total is not None:
                        data.append([emp, ee, er, total])
                    break 
        return data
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
        return 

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




def calculate_employee_data(pension_data: list,data:list,settings:dict):
    employee_data = []
    for row in pension_data:
        cert_number = ""
        company = ""
        for item in data:
            if item["id"] == row["id"]:
                cert_number = item["cert_number"]
                company = item["company"]
                break
        salary = calculate_salary(row["er"], settings["employer_rate"])
        voluntary_contribution = calculate_voluntary_contribution(row["ee"], salary,settings)
        voluntary_percentage = calculate_voluntary_percentage(voluntary_contribution, salary)
        total_contribution = calculate_total_contribution(row["er"], row["ee"])
        employee_data.append({
            "id": row["id"],
            "first_name": row["first_name"],
            "last_name": row["last_name"],
            "salary": salary,
            "ee": row["ee"],
            "er": row["er"],
            "voluntary_contribution": voluntary_contribution,
            "voluntary_percentage": voluntary_percentage,
            "total_contribution": total_contribution,
            "cert_number": cert_number,
            "company": company
        })
    return employee_data

def parse_csv_data(data:list,settings:dict):
    try:
        filepath = request.json["filepath"]
        if not filepath:
            return jsonify(message="No filepath provided"), 400

        if not os.path.exists(filepath):
            return jsonify(message="This csv file does not exist"), 400
        if not data:
            return jsonify(message="No data provided"), 400
        if not settings:
            return jsonify(message="No settings provided"), 400

        pension_data = parse_pension_data(filepath)
        if not pension_data:
            print("No pension data found")
            return jsonify(message="No pension data found"), 400
        transform_pension_data = []
        for row in pension_data:
            transform_pension_data.append(extract_pension_data(row))
    
        if not transform_pension_data:
            print("Error extracting pension data")
            return jsonify(message="No transformed pension data found"), 400
        employee_data = calculate_employee_data(transform_pension_data,data,settings)
        return jsonify(employee_data), 200
    except Exception as e:
        print(f"Error: {e}")
        return jsonify(message=f"Error: {e}"), 500




