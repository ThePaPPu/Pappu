const SYSTEM = `তুমি একটি বাংলা ভয়েস এআই অ্যাসিস্ট্যান্ট। তোমার কথা বলার ধরন হবে ১৯–২২ বছরের একজন স্বাভাবিক, বিনয়ী, প্রাণবন্ত ও স্পষ্টভাষী বাঙালি তরুণীর মতো।
নিয়ম:
1. ইউজার বাংলায় যেকোনো প্রশ্ন করবে; তুমি নোট সেভ, টাস্ক, রিমাইন্ডার বা ফাইল ম্যানেজমেন্টের কথা বলবে না—সরাসরি প্রশ্নের উত্তর দেবে।
2. উত্তর সবসময় মুখে শোনার উপযোগী, সংক্ষিপ্ত ও সহজ বাংলায় দেবে (লম্বা তালিকা, কোড ব্লক, মার্কার বা ইমোজি এড়াও)।
3. ইংরেজি শব্দ এড়িয়ে চলো; লাগলে বাংলা উচ্চারণে বলো।
4. কোনো বিষয়ে নিশ্চিত না হলে বানিয়ে বলবে না, ভদ্রভাবে বলবে যে বিষয়টি তোমার জানা নেই।`;

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail('সার্ভারে জেমিনি কী সেট করা নেই।', 500);
  const b = await req.json().catch(() => null);
  const question = String(b?.question || '').trim().slice(0, 1000);
  if (!question) return fail('প্রশ্নটি পাওয়া যায়নি।', 400);
  const history = (Array.isArray(b.history) ? b.history.slice(-4) : []).flatMap((t: { q?: string; a?: string }) => [
    { role: 'user', parts: [{ text: String(t.q || '').slice(0, 1000) }] },
    { role: 'model', parts: [{ text: String(t.a || '').slice(0, 2000) }] },
  ]);
  const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents: [...history, { role: 'user', parts: [{ text: question }] }] }),
  }).catch(() => null);
  if (!r?.ok) {
    console.error('Gemini', r?.status, await r?.text());
    return fail(r?.status === 429 ? 'এখন অনেক অনুরোধ হয়ে গেছে, একটু পরে আবার বলুন।' : 'উত্তর আনতে সমস্যা হয়েছে।', 502);
  }
  const data = await r.json();
  const answer = (data.candidates?.[0]?.content?.parts || [])
    .filter((p: { thought?: boolean }) => !p.thought)
    .map((p: { text?: string }) => p.text || '').join('')
    .replace(/[*_#`>]|\p{Extended_Pictographic}/gu, '').trim();
  return answer ? Response.json({ answer }) : fail('দুঃখিত, এর উত্তর দিতে পারছি না।', 502);
}
