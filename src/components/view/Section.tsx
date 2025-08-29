import React from 'react';

type SectionProps = {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

export const Section: React.FC<SectionProps> = ({ title, action, children, className }) => {
  return (
    <section className={`rounded-2xl border bg-white/80 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/60 ${className || ''}`}>
      {(title || action) && (
        <div className="flex items-center justify-between px-5 py-4">
          {title ? <h3 className="text-base font-semibold text-gray-900">{title}</h3> : <div />}
          {action}
        </div>
      )}
      <div className="px-5 pb-5 pt-0">{children}</div>
    </section>
  );
};

