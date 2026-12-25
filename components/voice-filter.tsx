'use client';

import { useState } from 'react';
import { LEVELS, type Voice } from '@/lib/courses';
import { VoiceCard } from './voice-card';

const FORMER = 'Former students';

export function VoiceFilter({ voices }: { voices: Voice[] }) {
  const [filter, setFilter] = useState('All');
  const group = (voice: Voice) => voice.level ?? FORMER;
  const options = ['All', ...[...LEVELS, FORMER].filter((option) => voices.some((v) => group(v) === option))];
  return (
    <>
      <div role="group" aria-label="Filter by level" className="filters">
        {options.map((option) => (
          <button key={option} type="button" aria-pressed={filter === option} onClick={() => setFilter(option)}>
            {option}
          </button>
        ))}
      </div>
      <div className="grid cards-300">
        {voices
          .filter((voice) => filter === 'All' || group(voice) === filter)
          .map((voice) => <VoiceCard key={voice.id} voice={voice} />)}
      </div>
    </>
  );
}
