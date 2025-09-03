import React from 'react';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-2">
    <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
    <div className="prose prose-sm max-w-none text-gray-700">{children}</div>
  </section>
);

const Callout: React.FC<{ kind?: 'info' | 'warn' | 'danger'; children: React.ReactNode }> = ({ kind = 'info', children }) => {
  const cls = kind === 'danger'
    ? 'border-red-200 bg-red-50 text-red-800'
    : kind === 'warn'
    ? 'border-amber-200 bg-amber-50 text-amber-800'
    : 'border-blue-200 bg-blue-50 text-blue-800';
  return <div className={`rounded border px-3 py-2 text-xs ${cls}`}>{children}</div>;
};

const HelpView: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Help & Guide</h1>
        <p className="mt-1 text-sm text-gray-600">Quick instructions, file requirements, and common fixes.</p>
      </div>

      <Section title="Getting Started">
        <ul>
          <li>Use the sidebar to navigate: Dashboard, Payroll, Certificates, Settings, Help.</li>
          <li>Ensure the backend is running. If not, click “Restart Backend” in the top-right.</li>
          <li>Keep your files on local disk (network drives can be slower or locked).</li>
        </ul>
      </Section>

      <Section title="Payroll Wizard">
        <ol>
          <li>
            <strong>Step 1 – Select Files:</strong> Drag/drop or browse up to 5 files (CSV, XLS, XLSX). You’ll see chips for selected files and can remove them.
          </li>
          <li>
            <strong>Step 2 – Parse:</strong> Click “Parse All Files”. Watch per-file status. Errors show inline; retry individual files if needed.
          </li>
          <li>
            <strong>Step 3 – Results:</strong> View per-file results with totals. Export if you want a record of the run.
          </li>
          <li>
            <strong>Step 4 – Sagicor:</strong> For each parsed file, choose the Sagicor form (Excel), then Process or Process All. Use “View Results” to see only rows with issues.
          </li>
        </ol>
        <Callout kind="info">Tip: Keep forms closed in Excel while processing to avoid file lock errors.</Callout>
      </Section>

      <Section title="Certificates Manager">
        <ul>
          <li>Use “Add Employee” for single entries or “Bulk Import” for many.</li>
          <li>Search, filter by Company or Status (Has/Missing Cert) using the filter bar.</li>
          <li>Certificate format: <code>V120-xxxxx</code> or <code>V120-xxxxx-</code> (5 digits; trailing dash optional). Dashes matter.</li>
          <li>IDs must be unique. Certificates must be unique when normalized by case and spaces (dashes are significant).</li>
        </ul>
      </Section>

      <Section title="Bulk Import Employees">
        <ul>
          <li>Supported files: <strong>JSON</strong> (array of objects) or <strong>Excel</strong> (XLS/XLSX) with columns: <code>id, first_name, last_name, company, cert_number</code> (cert optional).</li>
          <li>Modes:
            <ul>
              <li><strong>Upsert</strong>: add new and update existing by ID.</li>
              <li><strong>Append</strong>: add only; existing IDs are skipped.</li>
            </ul>
          </li>
          <li>Use “Download Template” to get a sample XLSX with the required columns.</li>
        </ul>
      </Section>

      <Section title="File Types & Formats">
        <ul>
          <li>Payroll input: CSV, XLS, XLSX. Misnamed files (e.g., CSV saved as .xlsx) are auto-detected and read accordingly.</li>
          <li>Sagicor form: Excel workbook with recognizable headers (“Cert #”, etc.). Keep the header row intact.</li>
          <li>Certificates: exactly <code>V120-xxxxx</code> or <code>V120-xxxxx-</code> (case-insensitive; spaces ignored; dashes significant).</li>
        </ul>
      </Section>

      <Section title="Common Problems & Fixes">
        <ul>
          <li>
            <strong>Backend failed to start:</strong> Click “Restart Backend”. If it persists, close the app and reopen. Ensure no other app uses the chosen port.
          </li>
          <li>
            <strong>Excel file is locked / cannot save:</strong> Make sure the file isn’t open in Excel. Close it and retry.
          </li>
          <li>
            <strong>“File is not a zip” reading .xlsx:</strong> The file is likely CSV renamed to .xlsx. Save as real XLSX or CSV and try again.
          </li>
          <li>
            <strong>Certificate not found in Sagicor form:</strong> Check the certificate number (dash matters). Ensure the form’s “Cert #” column matches your data.</li>
          <li>
            <strong>Duplicate certificate:</strong> Certificates must be unique (spaces ignored; dashes significant). Update the conflicting entries.
          </li>
          <li>
            <strong>Modal not covering the screen:</strong> We render modals in a portal with a full overlay; if your OS scales oddly, try maximizing the window.</li>
        </ul>
      </Section>

      <Section title="Shortcuts">
        <ul>
          <li><strong>Enter</strong>: Continue in wizard steps</li>
          <li><strong>Esc</strong>: Close dialogs</li>
        </ul>
      </Section>

      <Section title="Support">
        <p>
          If you continue to experience issues, restart the app. For persistent problems, share the steps to reproduce and relevant files (sanitized) with the support contact for faster help.
        </p>
      </Section>
    </div>
  );
};

export default HelpView;

