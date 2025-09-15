import React from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  isOpen?: boolean;
  open?: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
  size?: 'md' | 'lg' | 'xl' | 'full';
}

const Modal: React.FC<ModalProps> = ({ isOpen, open, title, subtitle, onClose, footer, children, size = 'xl' }) => {
  const visible = typeof open === 'boolean' ? open : !!isOpen;
  if (!visible) return null;
  const sizeClass =
    size === 'full' ? 'max-w-[90vw]' :
    size === 'xl' ? 'max-w-6xl' :
    size === 'lg' ? 'max-w-4xl' :
    'max-w-3xl';
  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className={`relative z-[10000] max-h-[90vh] w-[96vw] ${sizeClass} overflow-hidden rounded-xl bg-white shadow-xl`}>
        {/* Modal Header - unified design */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white bg-opacity-20">
                <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white">{title}</h3>
                {subtitle && <p className="text-blue-100 text-sm">{subtitle}</p>}
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-blue-200 transition-colors p-2 hover:bg-white hover:bg-opacity-10 rounded-lg"
              aria-label="Close"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-auto max-h-[70vh]">
          {children}
        </div>

        {/* Modal Footer */}
        {footer && (
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
  // Render in a portal to avoid ancestor stacking/overflow issues
  const root: HTMLElement | null = typeof document !== 'undefined' ? document.body : null;
  return root ? createPortal(modalContent, root) : modalContent;
};
export default Modal;
export { Modal };
