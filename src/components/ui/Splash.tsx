import React, { useEffect, useState } from 'react';

const Splash: React.FC = () => {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => {
      setDots((d) => (d.length >= 3 ? '' : d + '.'));
    }, 400);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-slate-900 text-white">
      <div className="flex flex-col items-center gap-4">
        <div className="w-14 h-14 rounded-full border-4 border-white/20 border-t-sky-400 animate-spin" />
        <div className="text-sm opacity-80">Connecting{dots}</div>
        <div className="mt-2 h-1 w-48 overflow-hidden rounded bg-white/10">
          <div className="h-full w-1/3 bg-sky-400/80" style={{ animation: 'splash-progress 1.2s linear infinite' }} />
        </div>
        <style>{`
          @keyframes splash-progress {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(300%); }
          }
        `}</style>
      </div>
    </div>
  );
};

export default Splash;
