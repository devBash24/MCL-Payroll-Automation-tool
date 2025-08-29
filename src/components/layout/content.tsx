import React from 'react';

type ContentProps = {
  children: React.ReactNode;
};

export const Content: React.FC<ContentProps> = ({ children }) => {
  return (
    <main className="h-[calc(100%-3.5rem)] overflow-auto p-6 animate-fade-in">{children}</main>
  );
};
