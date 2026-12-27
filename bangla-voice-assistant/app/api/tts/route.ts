const audio = (body: BodyInit) => new Response(body, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } });
const none = () => new Response(null, { status: 204 });

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const text = String(b?.text || '').slice(0, 1500);
  if (!text) return none();
  const { GOOGLE_TTS_API_KEY: g, ELEVENLABS_API_KEY: el, ELEVENLABS_VOICE_ID: voice } = process.env;
  try {
    if (g) {
      const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': g },
        body: JSON.stringify({ input: { text }, voice: { languageCode: 'bn-IN', name: process.env.GOOGLE_TTS_VOICE || 'bn-IN-Chirp3-HD-Aoede' }, audioConfig: { audioEncoding: 'MP3' } }),
      });
      if (r.ok) return audio(Buffer.from((await r.json()).audioContent, 'base64'));
      console.error('Google TTS', r.status, await r.text());
    }
    if (el && voice) {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'xi-api-key': el },
        body: JSON.stringify({ text, model_id: 'eleven_v3' }),
      });
      if (r.ok) return audio(await r.arrayBuffer());
      console.error('ElevenLabs', r.status, await r.text());
    }
  } catch (e) { console.error('TTS', e); }
  return none();
}
