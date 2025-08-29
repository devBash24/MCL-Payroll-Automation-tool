import React from 'react';
import { usePayroll } from '../../context/payrollContext';

export const FilePicker: React.FC = () => {
  const { addFiles, files, removeFile } = usePayroll();

  const handleSelect = async () => {
    const paths: string[] = await (window as any).api?.openFilesDialog();
    if (paths && paths.length) addFiles(paths);
  };

  return (
    <div className="space-y-3">
      <button
        className="rounded bg-brand-600 px-3 py-2 text-white shadow hover:bg-brand-700 active:scale-[.98]"
        onClick={handleSelect}
      >
        Select CSV/Excel Files (max 5)
      </button>
      {files.length > 0 && (
        <div className="rounded-xl border bg-white p-3 shadow">
          <div className="text-sm font-semibold mb-2">Selected Files</div>
          <ul className="space-y-2">
            {files.map((f) => (
              <li key={f.id} className="flex items-center justify-between text-sm">
                <span className="truncate mr-3">{f.name}</span>
                <button className="text-red-600 hover:underline" onClick={() => removeFile(f.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

