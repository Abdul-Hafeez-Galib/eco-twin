// Helpers for reading advice aloud with the phone's own voice (Web Speech API).

/** Make text easier for a voice to read: one percent sign style, and spoken "percent" in Arabic. */
export function speakableText(text: string, lang: 'en' | 'ar'): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (lang === 'ar') return t.replace(/(\d+(?:[.,]\d+)?)\s*[%٪]/g, '$1 بالمئة');
  return t.replace(/(\d+(?:\.\d+)?)\s*[%٪]/g, '$1 percent');
}

/**
 * Split into sentences. Some browsers (Chrome, mainly on Android) stop a single long utterance after
 * about 15 seconds, so each sentence is spoken as its own short utterance.
 */
export function splitSentences(text: string): string[] {
  // Split only where punctuation is followed by a space, so decimals like 4.0 stay whole.
  return text
    .split(/(?<=[.!?؟])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

type VoiceLike = { lang: string; localService?: boolean };

/** Best voice for a language: exact region first (ar-AE, en-GB), then any voice of that language. */
export function pickVoice<V extends VoiceLike>(voices: readonly V[], lang: 'en' | 'ar'): V | undefined {
  const norm = (v: V) => v.lang.toLowerCase().replace('_', '-');
  const want = lang === 'ar' ? 'ar-ae' : 'en-gb';
  const same = voices.filter((v) => norm(v) === lang || norm(v).startsWith(`${lang}-`));
  return (
    same.find((v) => norm(v) === want && v.localService !== false) ??
    same.find((v) => norm(v) === want) ??
    same.find((v) => v.localService !== false) ??
    same[0]
  );
}
