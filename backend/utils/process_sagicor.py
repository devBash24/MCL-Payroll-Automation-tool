from contextlib import contextmanager
from typing import Optional, Tuple, List, Dict, Any, Callable

import pandas as pd
import xlwings as xw
import sys

try:
    import win32com.client  # type: ignore
    import pywintypes  # type: ignore
except Exception:  # pragma: no cover - optional, only on Windows
    win32com = None
    pywintypes = None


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
        # Use used_range for robustness, then slice from header_row
        used = sheet.used_range.value
        if not used:
            return pd.DataFrame()
        # Ensure 2D
        if not isinstance(used[0], list):
            used = [used]
        start_idx = max(0, header_row - 1)
        data = used[start_idx:]
        if not data:
            return pd.DataFrame()
        columns = data[0]
        data_rows = data[1:]
        df = pd.DataFrame(data_rows, columns=columns)
        df['__excel_row'] = range(header_row + 1, header_row + 1 + len(df))
        return df
    
    def _find_cert_column(self, df_excel: pd.DataFrame) -> Optional[str]:
        """Find the certificate column by scanning headers containing 'cert'."""
        for col in df_excel.columns:
            try:
                name = str(col).strip().lower()
                if 'cert' in name:
                    return col
            except Exception:
                continue
        return None

    @staticmethod
    def _norm_cert(value: Any) -> str:
        """Normalize certificate values for matching: trim + uppercase, preserve dashes.

        Business rule: values with and without trailing dash are different;
        therefore we do NOT strip '-'. We only remove spaces and normalize case.
        """
        if value is None:
            return ""
        s = str(value).strip().upper()
        # normalize whitespace only (keep '-')
        return s.replace(' ', '')

    def _find_matching_row(self, row: dict, df_excel: pd.DataFrame) -> pd.DataFrame:
        """Find matching rows in Excel data using certificate number (tolerant of dashes)."""
        cert_col = self._find_cert_column(df_excel)
        if cert_col is None:
            return pd.DataFrame()  # no cert column
        target = self._norm_cert(row.get("cert_number"))
        if not target:
            return pd.DataFrame()
        norm_series = df_excel[cert_col].astype(str).map(self._norm_cert)
        cert_match = df_excel[norm_series == target]
        return cert_match

    def _process_voluntary_percentage(self, sheet: xw.Sheet, row: dict, match_row: pd.Series) -> None:
        """Process voluntary percentage differences and update salary.

        Uses a tolerance of 0.5 percentage points when comparing.
        """
        current_value = sheet.range(f"N{match_row['__excel_row']}").value
        try:
            current_pct = float(current_value) * 100 if current_value is not None else 0.0
        except Exception:
            current_pct = 0.0
        try:
            row_pct = float(row.get('voluntary_percentage') or 0.0)
        except Exception:
            row_pct = 0.0

        if abs(current_pct - row_pct) > 0.5:
            self.errors.append({
                **row,
                "type": 'voluntary_mismatch',
                "error": f"Voluntary % mismatch: {round(current_pct,1)}% != {round(row_pct,1)}%"
            })

        excel_row = int(match_row["__excel_row"])
        sheet.range(f"D{excel_row}").value = row.get("salary")


    def process_form(self, data: List[Dict[str, Any]], progress_callback: Optional[Callable[[Dict[str, Any]], None]] = None):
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
                if progress_callback:
                    try:
                        progress_callback({"event": "start", "total": total_rows})
                    except Exception:
                        pass
                for idx, row in enumerate(data, start=1):
                    # Update progress per row
                    if progress_callback:
                        try:
                            progress_callback({"event": "row_start", "index": idx, "total": total_rows, "id": row.get("id"), "cert_number": row.get("cert_number")})
                        except Exception:
                            pass
                    matches = self._find_matching_row(row, self._df_excel)
                    
                    if matches.empty:
                        # Certificate not found in form
                        self.errors.append({**row, "type": 'cert_not_found', "error": "Certificate number not found in Sagicor form"})
                    else:
                        # Process each match
                        for _, match_row in matches.iterrows():
                            self._process_voluntary_percentage(sheet, row, match_row)
                            if progress_callback:
                                try:
                                    excel_row = int(match_row.get("__excel_row")) if match_row.get("__excel_row") is not None else None
                                    progress_callback({
                                        "event": "row_written",
                                        "index": idx,
                                        "total": total_rows,
                                        "id": row.get("id"),
                                        "cert_number": row.get("cert_number"),
                                        "excel_row": excel_row
                                    })
                                except Exception:
                                    pass
  
                summary = self.get_errors_summary()
                if progress_callback:
                    try:
                        progress_callback({"event": "complete", "summary": summary, "errors": self.errors, "ok": True})
                    except Exception:
                        pass
                return summary, self.errors
                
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

def process_sagicor_form(form_path: str, data: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Pure function wrapper to process a single Sagicor form.

    Returns { ok, summary, errors }
    """
    # Proactively check that Microsoft Excel is available on this machine.
    # xlwings requires Excel (via COM on Windows). Without Excel installed,
    # attempting to open the workbook will raise a COM error that isn't
    # very user-friendly, so we detect and return a clear message.
    def _excel_available() -> Tuple[bool, str]:
        # Only meaningful on Windows; other OSes are not supported for this flow
        if sys.platform != "win32":
            # If ever supported elsewhere, adjust accordingly
            return False, "Microsoft Excel is required and only supported on Windows"
        # Prefer a light COM probe to avoid starting a full xlwings App when missing
        try:
            if win32com is None:
                return False, "Python Win32 COM bindings not available"
            app = win32com.Dispatch("Excel.Application")  # type: ignore[attr-defined]
            try:
                app.Quit()
            except Exception:
                pass
            return True, ""
        except Exception as e:
            # Typical when Excel is not installed: com_error Invalid class string
            return False, str(e)

    ok_excel, excel_err = _excel_available()
    if not ok_excel:
        return {
            "ok": False,
            "code": "EXCEL_NOT_INSTALLED",
            "message": "Microsoft Excel is not installed. Please install Excel to process Sagicor forms.",
            "details": excel_err,
        }
    if not form_path:
        return {"ok": False, "message": "Form path is required"}
    if not isinstance(data, list):
        return {"ok": False, "message": "Data must be an array"}
    sagicor = Sagicor(form_path)
    summary, errors = sagicor.process_form(data)
    return {"ok": True, "summary": summary, "errors": errors}





