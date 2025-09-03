import React from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  isOpen?: boolean;
  open?: boolean;
  title?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
  size?: 'md' | 'lg' | 'xl' | 'full';
}

const Modal: React.FC<ModalProps> = ({ isOpen, open, title, onClose, footer, children, size = 'xl' }) => {
  const visible = typeof open === 'boolean' ? open : !!isOpen;
  if (!visible) return null;
  const sizeClass =
    size === 'full' ? 'max-w-[90vw]' :
    size === 'xl' ? 'max-w-6xl' :
    size === 'lg' ? 'max-w-4xl' :
    'max-w-3xl';
  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className={`relative z-[10000] max-h-[90vh] w-[96vw] ${sizeClass} overflow-auto rounded-xl bg-white p-6 shadow-xl`}>
        <div className="mb-4 flex items-center justify-between">
          <div className="text-xl font-semibold">{title}</div>
          <button className="rounded border px-2 py-1 text-sm" onClick={onClose}>Close</button>
        </div>
        <div>{children}</div>
        {footer && (
          <div className="mt-3 flex items-center justify-end gap-2 border-t pt-3">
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
