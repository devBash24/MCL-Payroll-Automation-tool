import React from 'react';
import { Link } from 'react-router-dom';

const HelpView: React.FC = () => {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Help</h1>
      </div>

      {/* Quick Start */}
      <div className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">Quick Start</h2>
        <ol className="mt-3 space-y-2 text-sm text-gray-700 list-decimal pl-5">
          <li>Go to <Link to="/payroll" className="text-blue-600 underline">Payroll</Link>, add payroll files, then Parse.</li>
          <li>Review results and fix any issues.</li>
          <li>Open the Sagicor section, choose your Excel template, and Process.</li>
          <li>Manage employees and certificates in <Link to="/certificates" className="text-blue-600 underline">Certificates</Link>.</li>
        </ol>
      </div>

      {/* Required Files */}
      <div className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">Required Files</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3 text-sm text-gray-700">
          <div>
            <div className="font-medium text-gray-900">Payroll Files</div>
            <ul className="mt-1 list-disc pl-5">
              <li>Formats: CSV, XLS, XLSX</li>
              <li>Each data line follows a cell labeled <span className="font-mono">PENS</span></li>
              <li>Order after PENS: Employee, EE, ER, Total (numbers)</li>
            </ul>
          </div>
          <div>
            <div className="font-medium text-gray-900">Sagicor Form</div>
            <ul className="mt-1 list-disc pl-5">
              <li>Format: Excel workbook (XLSX/XLS)</li>
              <li>Must contain header row with <span className="font-mono">First Name</span></li>
              <li>Must have a certificate column (header contains the word "Cert")</li>
              <li>Microsoft Excel must be installed on Windows</li>
            </ul>
          </div>
          <div>
            <div className="font-medium text-gray-900">Employees (Bulk Import)</div>
            <ul className="mt-1 list-disc pl-5">
              <li>Formats: XLSX/XLS or JSON</li>
              <li>Columns required:</li>
              <li className="ml-5">id, first_name, last_name, company, cert_number (optional)</li>
              <li>Download a template via Certificates → Bulk Import</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Column Headers */}
      <div className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">Column Headers</h2>
        <ul className="mt-3 list-disc pl-5 text-sm text-gray-700">
          <li><span className="font-medium">Sagicor Form:</span> Include <span className="font-mono">First Name</span>; any certificate column whose header contains <span className="font-mono">cert</span> (e.g., Cert #, Certificate).</li>
          <li><span className="font-medium">Employees Import:</span> <span className="font-mono">id</span>, <span className="font-mono">first_name</span>, <span className="font-mono">last_name</span>, <span className="font-mono">company</span>, <span className="font-mono">cert_number</span> (optional).</li>
          <li><span className="font-medium">Payroll Rows:</span> After a <span className="font-mono">PENS</span> marker: Employee text, then numbers for <span className="font-mono">EE</span>, <span className="font-mono">ER</span>, <span className="font-mono">Total</span>.</li>
        </ul>
      </div>

      {/* Common Errors */}
      <div className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">Common Errors</h2>
        <ul className="mt-3 space-y-2 text-sm text-gray-700">
          <li>
            <span className="font-medium text-gray-900">Excel not installed (EXCEL_NOT_INSTALLED):</span>
            Install Microsoft Excel on Windows; processing Sagicor forms requires Excel.
          </li>
          <li>
            <span className="font-medium text-gray-900">Certificate number not found in Sagicor form:</span>
            The employee's cert_number was not found. Ensure a certificate column exists and values match exactly (dashes matter).
          </li>
          <li>
            <span className="font-medium text-gray-900">Voluntary % mismatch:</span>
            The calculated voluntary percentage differs from the form by more than 0.5%. Check salary, rates (Settings), and the form values.
          </li>
          <li>
            <span className="font-medium text-gray-900">No pension data found / No transformed pension data found:</span>
            The parser could not find rows after a PENS marker. Verify file format and numeric columns.
          </li>
          <li>
            <span className="font-medium text-gray-900">Bulk import errors:</span>
            Duplicated certificates, missing id, or invalid file format. Use the provided template and ensure unique certificates.
          </li>
        </ul>
      </div>

      {/* Tips */}
      <div className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">Tips</h2>
        <ul className="mt-3 list-disc pl-5 text-sm text-gray-700">
          <li>Close the Sagicor workbook in Excel before processing to avoid file locks.</li>
          <li>Certificate format must match exactly (example: V120-00799-).</li>
          <li>Keep files on a local disk rather than a network share for faster parsing.</li>
        </ul>
      </div>
    </div>
  );
};

export default HelpView;

