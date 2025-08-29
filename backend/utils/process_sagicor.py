from contextlib import contextmanager
import xlwings as xw
import pandas as pd
from flask import request
from typing import Tuple
from typing import Optional
from flask import jsonify
class Sagicor:
    def __init__(self, form_path:str):
        self.form_path = form_path
        self.errors = []
        self._header_row: Optional[int] = None

    @contextmanager
    def _open_workbook(self):
        """Context manager for handling workbook operations."""
        wb = None
        try:
            wb = xw.Book(self.form_path)
            yield wb
        finally:
            if wb:
                wb.activate()
                wb.save()
                # wb.close()
    def _detect_header_row(self, sheet: xw.Sheet) -> int:
        """Detect the header row in the Excel sheet."""
        for index in range(1, 100):
            if sheet.range(f"A{index}").value == "First Name":
                return index
        raise ValueError("Header row not found.")

    def _read_excel_data(self, sheet: xw.Sheet, header_row: int) -> pd.DataFrame:
        """Read and process Excel data into a DataFrame."""
        data = sheet.range(f"A{header_row}:{sheet.range('A1048576').end('down').address}").expand('right').value
        columns = data[0]
        data_rows = data[1:]
        df = pd.DataFrame(data_rows, columns=columns)
        df['__excel_row'] = range(header_row + 1, header_row + 1 + len(df))
        return df
    
    def _find_matching_row(self, row: dict, df_excel: pd.DataFrame):
        """Find matching rows in Excel data using certificate number only."""
        cert_match = df_excel[df_excel["Cert #"].astype(str).str.strip() == str(row["cert_number"]).strip()]
        return cert_match

    def _process_voluntary_percentage(self, sheet: xw.Sheet, row: dict, match_row: pd.Series) -> None:
        """Process voluntary percentage differences and update salary."""
        current_value = sheet.range(f"N{match_row['__excel_row']}").value
        current_value = round(float(current_value) * 100) if current_value is not None else 0
        row_value = round(float(row['voluntary_percentage'])) if row['voluntary_percentage'] is not None else 0
        
        if current_value != row_value:
            self.errors.append({**row, "type":'voluntary_mismatch', "error": f"Voluntary % mismatch: {current_value}% != {row_value}%"})
        
        excel_row = int(match_row["__excel_row"])
        sheet.range(f"D{excel_row}").value = row["salary"]


    def process_form(self,data):
        """
        Updates the Sagicor form with the provided data and tracks differences in voluntary percentages.
        Returns a tuple: (errors_df, unmatched_df)
        
        Args:
            form_path (str): Path to the Sagicor form
            progress_callback (callable): Optional callback for progress updates
        """
        try:
            with self._open_workbook() as wb:
                sheet = wb.sheets[0]
                if self._header_row is None:
                    self._header_row = self._detect_header_row(sheet)
                    self._df_excel = self._read_excel_data(sheet, self._header_row)
                
                unmatched_rows_list = []
                total_rows = len(data)
                for row in data:
                    # Update progress
     
                    matches = self._find_matching_row(row, self._df_excel)
                    
                    if matches.empty:
                        # Certificate not found in form
                        self.errors.append({**row,"type":'cert_not_found', "error": "Certificate number not found in Sagicor form"})
                    else:
                        # Process each match
                        for _, match_row in matches.iterrows():
                            self._process_voluntary_percentage(sheet, row, match_row)
  
                return self.get_errors_summary(),self.errors
                
        except FileNotFoundError:
            raise FileNotFoundError(f"Sagicor form not found at: {self.form_path}")
        except Exception as e:
            raise Exception(f"Error updating Sagicor form: {str(e)}")

    def get_errors_summary(self) -> dict:
        """Get a summary of errors encountered during form update."""
        summary = {
            'total_errors': len(self.errors),
            'certificate_not_found': 0,
            'voluntary_mismatch': 0,
            'other_errors': 0
        }

        if not self.errors:
            return summary

        for err in self.errors:
            err_type = err.get('type')
            if err_type == 'cert_not_found':
                summary['certificate_not_found'] += 1
            elif err_type == 'voluntary_mismatch':
                summary['voluntary_mismatch'] += 1
            else:
                summary['other_errors'] += 1

        return summary


def process_sagicor_form():
    try:
        form_path = request.json.get('form_path')
        if not form_path:
            raise Exception("Form path is required")
        
        data = request.json.get('data')
        if not data:
            raise Exception("Data is required")
        sagicor = Sagicor(form_path)
        summary,errors = sagicor.process_form(data)
        return jsonify(summary,errors),200
    except Exception as e:
        raise Exception(f"Error processing Sagicor form: {str(e)}")





