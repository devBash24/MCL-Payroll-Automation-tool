import React from 'react';

export const Stepper: React.FC<{ step: 1 | 2 | 3 | 4 }> = ({ step }) => {
  const steps = [
    { id: 1, label: 'Select Files' },
    { id: 2, label: 'Parse' },
    { id: 3, label: 'Results' },
    { id: 4, label: 'Sagicor' },
  ] as const;

  return (
    <div className="flex items-center gap-3">
      {steps.map((s, idx) => (
        <React.Fragment key={s.id}>
          <div className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs ${step >= s.id ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
            <span className="font-semibold">{s.id}</span>
            <span>{s.label}</span>
          </div>
          {idx < steps.length - 1 && <div className="h-px flex-1 bg-gray-300" />}
        </React.Fragment>
      ))}
    </div>
  );
};
