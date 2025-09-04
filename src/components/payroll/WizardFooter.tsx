import React from 'react';

interface Props {
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  backLabel?: string;
  disableNext?: boolean;
}

export const WizardFooter: React.FC<Props> = ({ onBack, onNext, nextLabel = 'Continue', backLabel = 'Back', disableNext }) => {
  return (
    <div className="sticky bottom-0 z-10 mt-4 border-t bg-white/90 px-3 py-2 backdrop-blur supports-[backdrop-filter]:bg-white/70">
      <div className="flex items-center justify-end gap-2">
        {onBack && (
          <button onClick={onBack} className="rounded border px-3 py-1.5 text-sm hover:bg-gray-50">
            {backLabel}
          </button>
        )}
        {onNext && (
          <button onClick={onNext} disabled={disableNext} className={`rounded px-3 py-1.5 text-sm text-white ${disableNext ? 'bg-gray-400 cursor-not-allowed' : 'bg-brand-600 hover:bg-brand-700'}`}>
            {nextLabel}
          </button>
        )}
      </div>
    </div>
  );
};

export default WizardFooter;
