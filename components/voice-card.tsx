import { voiceSource, type Voice } from '@/lib/courses';

export function VoiceCard({ voice }: { voice: Voice }) {
  return (
    <figure className="voice">
      <blockquote>{voice.quote}</blockquote>
      <figcaption>
        <strong>{voice.name}</strong>
        <br />
        {voiceSource(voice)}
      </figcaption>
    </figure>
  );
}
