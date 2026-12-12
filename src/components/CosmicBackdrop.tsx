import React from 'react';

const STARS = [
  { id: 1, top: '6%', left: '12%', size: 'w-1.5 h-1.5', color: 'bg-[#FFD166]', delay: '0s' },
  { id: 2, top: '14%', left: '28%', size: 'w-1 h-1', color: 'bg-[#00D4FF]', delay: '0.7s' },
  { id: 3, top: '9%', left: '49%', size: 'w-2 h-2', color: 'bg-[#FF6FB5]', delay: '1.3s' },
  { id: 4, top: '18%', left: '72%', size: 'w-1.5 h-1.5', color: 'bg-[#00FF9D]', delay: '0.4s' },
  { id: 5, top: '11%', left: '89%', size: 'w-1.5 h-1.5', color: 'bg-[#FFD166]', delay: '1.9s' },
  { id: 6, top: '34%', left: '63%', size: 'w-1.5 h-1.5', color: 'bg-[#00D4FF]', delay: '2.2s' },
  { id: 7, top: '42%', left: '92%', size: 'w-2 h-2', color: 'bg-[#FF2E9A]', delay: '0.5s' },
  { id: 8, top: '53%', left: '18%', size: 'w-1.5 h-1.5', color: 'bg-[#FFD166]', delay: '1.6s' },
  { id: 9, top: '61%', left: '81%', size: 'w-1.5 h-1.5', color: 'bg-[#00FF9D]', delay: '0.9s' },
  { id: 10, top: '78%', left: '11%', size: 'w-2 h-2', color: 'bg-[#00D4FF]', delay: '0.3s' },
  { id: 11, top: '84%', left: '58%', size: 'w-1.5 h-1.5', color: 'bg-[#FFD166]', delay: '1.4s' },
  { id: 12, top: '91%', left: '86%', size: 'w-1.5 h-1.5', color: 'bg-[#00FF9D]', delay: '2.1s' },
];

/**
 * Lightweight GPU-friendly cosmic glow using pure CSS radial gradients
 * instead of expensive full-viewport blur filters.
 */
export const CosmicBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      style={{
        backgroundColor: '#070312',
        backgroundImage: [
          'radial-gradient(620px circle at 10% 8%, rgba(255, 46, 154, 0.22), transparent 65%)',
          'radial-gradient(640px circle at 92% 24%, rgba(0, 212, 255, 0.18), transparent 65%)',
          'radial-gradient(560px circle at 22% 58%, rgba(123, 47, 255, 0.24), transparent 65%)',
          'radial-gradient(520px circle at 84% 82%, rgba(0, 255, 157, 0.14), transparent 65%)',
          'radial-gradient(480px circle at 48% 96%, rgba(255, 111, 181, 0.16), transparent 65%)',
        ].join(', '),
      }}
    >
      {/* Subtle Starfield & Sparkles */}
      {STARS.map((star) => (
        <span
          key={star.id}
          className={`absolute rounded-full ${star.size} ${star.color} animate-twinkle`}
          style={{ top: star.top, left: star.left, animationDelay: star.delay }}
        />
      ))}
    </div>
  );
};
