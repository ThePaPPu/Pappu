import { Loader2, Mic, Square } from 'lucide-react';

export type State = 'idle' | 'listening' | 'processing' | 'speaking';
const LABEL: Record<State, string> = { idle: 'ট্যাপ করে বলুন', listening: 'শুনছি…', processing: 'ভাবছি…', speaking: 'বলছি…' };
const COLOR: Record<State, string> = { idle: 'bg-teal-600', listening: 'bg-rose-600', processing: 'bg-amber-600', speaking: 'bg-indigo-600' };

export default function VoiceOrb({ state, onClick }: { state: State; onClick: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative grid h-52 w-52 place-items-center">
        {state !== 'idle' && <span className={`absolute inset-4 animate-ping rounded-full opacity-30 ${COLOR[state]}`} />}
        <button onClick={onClick} aria-label={state === 'listening' ? 'শোনা বন্ধ করুন' : 'প্রশ্ন বলুন'} className={`relative grid h-40 w-40 place-items-center rounded-full shadow-[0_10px_0_rgba(0,0,0,.45)] ring-4 ring-white/15 transition active:translate-y-2 active:shadow-none ${COLOR[state]}`}>
          {state === 'listening' ? <Square size={52} /> : state === 'processing' ? <Loader2 size={56} className="animate-spin" /> : <Mic size={64} />}
        </button>
      </div>
      <div className={`flex h-12 items-center gap-1.5 ${state === 'listening' || state === 'speaking' ? 'live' : ''}`} aria-hidden>
        {Array.from({ length: 9 }, (_, i) => <span key={i} className="bar" style={{ animationDelay: `${(i % 5) * 0.12}s` }} />)}
      </div>
      <p role="status" className="text-xl font-semibold">{LABEL[state]}</p>
    </div>
  );
}
