'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const FEMALE = /nabanita|tanishaa|female|নবনীতা|তানিশা/i;

export function useSpeaker() {
  const voices = useRef<SpeechSynthesisVoice[]>([]);
  const player = useRef<HTMLAudioElement | null>(null);
  const turn = useRef(0);
  const unlocked = useRef(false);
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState('');

  const stop = useCallback(() => {
    turn.current++;
    window.speechSynthesis?.cancel();
    player.current?.pause();
    setSpeaking(false);
  }, []);
  useEffect(() => {
    const s = window.speechSynthesis;
    if (!s) return;
    const load = () => { voices.current = s.getVoices(); };
    load(); s.addEventListener('voiceschanged', load);
    return () => { s.removeEventListener('voiceschanged', load); stop(); };
  }, [stop]);

  /** প্রথম ট্যাপের মধ্যেই অডিও চালুর অনুমতি নেওয়া */
  const unlock = () => {
    if (unlocked.current) return;
    unlocked.current = true;
    player.current = new Audio(SILENT);
    player.current.play().catch(() => {});
    window.speechSynthesis?.speak(new SpeechSynthesisUtterance(' '));
  };

  const browser = (text: string, voice: SpeechSynthesisVoice | undefined, id: number) => {
    const parts = text.match(/[^।?!\n]+[।?!]?/g) || [text];
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part.trim());
      u.lang = voice?.lang || 'bn-BD';
      if (voice) u.voice = voice;
      u.pitch = 1.12; u.rate = 1.02;
      if (i === parts.length - 1) u.onend = () => id === turn.current && setSpeaking(false);
      u.onerror = () => id === turn.current && setSpeaking(false);
      window.speechSynthesis.speak(u);
    });
  };

  const speak = async (text: string) => {
    stop();
    const id = turn.current;
    setSpeaking(true); setNotice('');
    const bangla = (window.speechSynthesis?.getVoices() || voices.current)
      .filter(v => /^bn/i.test(v.lang.replace('_', '-')))
      .sort((a, b) => Number(/bd/i.test(b.lang)) - Number(/bd/i.test(a.lang)));
    const female = bangla.find(v => FEMALE.test(v.name));
    if (female) return browser(text, female, id);
    try {
      const r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      if (id !== turn.current) return;
      if (r.status === 200 && player.current) {
        const url = URL.createObjectURL(await r.blob());
        if (id !== turn.current) return URL.revokeObjectURL(url);
        player.current.src = url;
        player.current.onended = () => { URL.revokeObjectURL(url); setSpeaking(false); };
        await player.current.play();
        return;
      }
    } catch {}
    if (id !== turn.current) return;
    setNotice(bangla.length ? 'নিশ্চিত নারী কণ্ঠের বাংলা ভয়েস পাওয়া যায়নি, ডিভাইসের বাংলা ভয়েস ব্যবহার হচ্ছে।' : 'এই ডিভাইসে বাংলা ভয়েস ইনস্টল নেই। ভয়েস ইনস্টল করুন বা ক্লাউড ভয়েস চালু করুন।');
    if (window.speechSynthesis) browser(text, bangla[0], id); else setSpeaking(false);
  };
  return { speaking, notice, speak, stop, unlock };
}
