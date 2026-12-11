import React from 'react';

const STARS = [
  { id: 1, top: '6%', left: '12%', size: 'w-1.5 h-1.5', color: 'bg-[#FFD166]', delay: '0s' },
  { id: 2, top: '14%', left: '28%', size: 'w-1 h-1', color: 'bg-[#00D4FF]', delay: '0.7s' },
  { id: 3, top: '9%', left: '49%', size: 'w-2 h-2', color: 'bg-[#FF6FB5]', delay: '1.3s' },
  { id: 4, top: '18%', left: '72%', size: 'w-1.5 h-1.5', color: 'bg-[#00FF9D]', delay: '0.4s' },
  { id: 5, top: '11%', left: '89%', size: 'w-1.5 h-1.5', color: 'bg-[#FFD166]', delay: '1.9s' },
  { id: 6, top: '29%', left: '8%', size: 'w-1 h-1', color: 'bg-[#00FF9D]', delay: '1.1s' },
  { id: 7, top: '34%', left: '63%', size: 'w-1.5 h-1.5', color: 'bg-[#00D4FF]', delay: '2.2s' },
  { id: 8, top: '42%', left: '92%', size: 'w-2 h-2', color: 'bg-[#FF2E9A]', delay: '0.5s' },
  { id: 9, top: '53%', left: '18%', size: 'w-1.5 h-1.5', color: 'bg-[#FFD166]', delay: '1.6s' },
  { id: 10, top: '61%', left: '81%', size: 'w-1.5 h-1.5', color: 'bg-[#00FF9D]', delay: '0.9s' },
  { id: 11, top: '71%', left: '34%', size: 'w-1 h-1', color: 'bg-[#FF6FB5]', delay: '2.5s' },
  { id: 12, top: '78%', left: '11%', size: 'w-2 h-2', color: 'bg-[#00D4FF]', delay: '0.3s' },
  { id: 13, top: '84%', left: '58%', size: 'w-1.5 h-1.5', color: 'bg-[#FFD166]', delay: '1.4s' },
  { id: 14, top: '91%', left: '86%', size: 'w-1.5 h-1.5', color: 'bg-[#00FF9D]', delay: '2.1s' },
  { id: 15, top: '47%', left: '44%', size: 'w-1 h-1', color: 'bg-white', delay: '1.8s' },
  { id: 16, top: '24%', left: '84%', size: 'w-1 h-1', color: 'bg-white', delay: '0.2s' },
];

export const CosmicBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[#070312]"
    >
      {/* Pink & Purple Cosmic Dream Smoke */}
      <div className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-[#FF2E9A]/25 blur-[130px] animate-aurora" />
      <div className="absolute top-[18%] -right-28 w-[540px] h-[540px] rounded-full bg-[#00D4FF]/22 blur-[140px] animate-aurora-delayed" />
      <div className="absolute top-[48%] left-[12%] w-[480px] h-[480px] rounded-full bg-[#7B2FFF]/28 blur-[140px] animate-aurora" />
      <div className="absolute bottom-[10%] right-[14%] w-[460px] h-[460px] rounded-full bg-[#00FF9D]/18 blur-[135px] animate-aurora-delayed" />
      <div className="absolute -bottom-24 left-[38%] w-[420px] h-[420px] rounded-full bg-[#FF6FB5]/20 blur-[130px] animate-aurora" />

      {/* Subtle Starfield & Sparkles */}
      {STARS.map((star) => (
        <span
          key={star.id}
          className={`absolute rounded-full ${star.size} ${star.color} animate-twinkle shadow-[0_0_12px_currentColor]`}
          style={{ top: star.top, left: star.left, animationDelay: star.delay }}
        />
      ))}
    </div>
  );
};
