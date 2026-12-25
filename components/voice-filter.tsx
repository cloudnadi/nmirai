'use client';

import { useState } from 'react';
import { type Voice } from '@/lib/courses';
import { VoiceCard } from './voice-card';

const FORMER = 'Former students';

export function VoiceFilter({ voices, courses }: { voices: Voice[]; courses: string[] }) {
  const [filter, setFilter] = useState('All');
  const group = (voice: Voice) => voice.level ?? FORMER;
  const groups = new Set(voices.map(group));
  // In course order, then any course no longer offered, then former students.
  const known = courses.filter((course) => groups.has(course));
  const past = [...groups].filter((name) => name !== FORMER && !courses.includes(name));
  const options = ['All', ...known, ...past, ...(groups.has(FORMER) ? [FORMER] : [])];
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
