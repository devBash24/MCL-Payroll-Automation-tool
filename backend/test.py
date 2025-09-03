from utils.parse_csv import parse_csv_data


if __name__ == "__main__":
    import json
    filepath = "C:/Users/bashj/OneDrive/Documents/Projects/Payroll tool/backend/payroll month end report air adelphi.xls"
    json_data = json.load(open("C:/Users/bashj/OneDrive/Documents/Projects/Payroll tool/backend/employee_data.json"))
    settings = {"min_employee_rate": 0.03, "employer_rate": 0.04}
    print(parse_csv_data(filepath, json_data, settings))

