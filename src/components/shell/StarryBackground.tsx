'use client';

import React from 'react';

const STARS = Array.from({ length: 42 }, (_, idx) => {
  const x = ((idx * 73 + 17) % 96) + 2;
  const y = ((idx * 41 + 11) % 92) + 3;
  const size = (idx % 3) + 2;
  const delay = (idx % 7) * 0.45;
  return { id: idx, x, y, size, delay };
});

export function StarryBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[radial-gradient(circle_at_18%_14%,#1e3373_0%,#11193a_45%,#080c1e_100%)]"
    >
      {/* Nebula soft accents */}
      <div className="absolute -left-24 top-12 h-80 w-80 rounded-full bg-sky-500/15 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl" />
      <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-amber-400/10 blur-3xl" />

      {/* Deterministic Twinkling Starfield */}
      {STARS.map((star) => (
        <span
          key={star.id}
          className="animate-twinkle absolute rounded-full bg-sky-100"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDelay: `${star.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
