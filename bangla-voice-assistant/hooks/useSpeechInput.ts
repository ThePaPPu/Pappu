'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

export function useSpeechInput(onFinal: (t: string) => void, onError: (m: string) => void) {
  const rec = useRef<any>(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');

  const stop = useCallback(() => {
    const r = rec.current;
    rec.current = null;
    r?.abort();
    setListening(false); setInterim('');
  }, []);
  useEffect(() => stop, [stop]);

  const start = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return onError('এই ব্রাউজারে কথা শোনা যায় না। নিচে লিখে প্রশ্ন করুন।');
    stop();
    const r = new SR();
    let text = '';
    r.lang = 'bn-BD'; r.interimResults = true;
    r.onresult = (e: any) => { text = Array.from(e.results as ArrayLike<any>).map(x => x[0].transcript).join(''); setInterim(text); };
    r.onerror = (e: any) => { if (e.error !== 'aborted') onError(e.error === 'not-allowed' ? 'মাইক্রোফোনের অনুমতি দিন।' : 'কথা শোনা যায়নি, আবার বলুন।'); };
    r.onend = () => {
      if (rec.current !== r) return;
      rec.current = null; setListening(false); setInterim('');
      if (text.trim()) onFinal(text.trim());
    };
    rec.current = r; r.start(); setListening(true);
  };
  return { listening, interim, start, stop };
}
