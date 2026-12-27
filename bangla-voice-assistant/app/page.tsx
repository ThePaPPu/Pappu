'use client';
import { useRef, useState } from 'react';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import VoiceOrb, { State } from '@/components/VoiceOrb';
import { useSpeaker } from '@/hooks/useSpeaker';
import { useSpeechInput } from '@/hooks/useSpeechInput';

export default function Page() {
  const speaker = useSpeaker();
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [turns, setTurns] = useState<{ q: string; a: string }[]>([]);
  const [question, setQuestion] = useState('');
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const request = useRef<AbortController | null>(null);
  const last = turns[turns.length - 1];

  const ask = async (q: string) => {
    request.current?.abort();
    speaker.stop();
    const c = new AbortController();
    request.current = c;
    setQuestion(q); setError(''); setBusy(true);
    try {
      const r = await fetch('/api/ask', { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, history: turns }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      if (c.signal.aborted) return;
      setTurns(t => [...t, { q, a: d.answer }].slice(-4));
      if (!mutedRef.current) speaker.speak(d.answer);
    } catch (e) {
      if (c.signal.aborted) return;
      const m = e instanceof Error && /[ঀ-৿]/.test(e.message) ? e.message : 'সংযোগে সমস্যা হয়েছে, আবার চেষ্টা করুন।';
      setError(m);
      if (!mutedRef.current) speaker.speak(m);
    }
    setBusy(false);
  };
  const mic = useSpeechInput(ask, setError);
  const state: State = mic.listening ? 'listening' : busy ? 'processing' : speaker.speaking ? 'speaking' : 'idle';

  const interrupt = () => { request.current?.abort(); speaker.stop(); setBusy(false); };
  const tap = () => {
    speaker.unlock();
    if (mic.listening) return mic.stop();
    interrupt(); setError(''); mic.start();
  };
  const toggle = () => {
    mutedRef.current = !muted;
    setMuted(!muted);
    if (!muted) speaker.stop();
  };
  const btn = 'flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 disabled:opacity-40';

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center gap-5 p-5">
      <h1 className="text-2xl font-semibold">বাংলা ভয়েস সহকারী</h1>
      <VoiceOrb state={state} onClick={tap} />
      <div className="flex gap-3">
        <button className={btn} onClick={toggle} aria-pressed={muted}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}{muted ? 'শব্দ বন্ধ' : 'শব্দ চালু'}</button>
        <button className={btn} disabled={!last || muted} onClick={() => { speaker.unlock(); mic.stop(); speaker.speak(last.a); }}><RotateCcw size={18} />আবার শুনুন</button>
      </div>
      <section className="w-full space-y-2 rounded-2xl bg-white/5 p-4" aria-live="polite">
        <p className="text-teal-300">{mic.interim || question || 'যেকোনো প্রশ্ন বলুন।'}</p>
        {!mic.listening && !busy && !error && last && <p className="text-lg">{last.a}</p>}
        {error && <p className="text-rose-300">{error}</p>}
        {speaker.notice && <p className="text-sm text-amber-300">{speaker.notice}</p>}
      </section>
      <form className="mt-auto flex w-full gap-2" onSubmit={e => { e.preventDefault(); const q = text.trim(); if (!q) return; speaker.unlock(); mic.stop(); setText(''); ask(q); }}>
        <input className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2" value={text} onChange={e => setText(e.target.value)} placeholder="বলতে না পারলে লিখুন" aria-label="প্রশ্ন লিখুন" />
        <button className={btn}>পাঠান</button>
      </form>
    </main>
  );
}
