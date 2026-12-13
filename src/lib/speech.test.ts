import { describe, expect, it } from 'vitest';
import { pickVoice, speakableText, splitSentences } from './speech';

describe('speakableText', () => {
  it('reads percent signs as words in Arabic, both sign styles', () => {
    expect(speakableText('نحو 80٪ ثم 56% بدلاً من 0%', 'ar')).toBe('نحو 80 بالمئة ثم 56 بالمئة بدلاً من 0 بالمئة');
  });
  it('reads percent signs as words in English', () => {
    expect(speakableText('about 74%  of a harvest', 'en')).toBe('about 74 percent of a harvest');
  });
});

describe('splitSentences', () => {
  it('splits Arabic and English sentences but keeps decimals', () => {
    expect(splitSentences('الأملاح فوق 4.0. هل تعرف؟ نعم')).toEqual(['الأملاح فوق 4.0.', 'هل تعرف؟', 'نعم']);
    expect(splitSentences('Salt goes above 2.5. Water more!')).toEqual(['Salt goes above 2.5.', 'Water more!']);
  });
});

describe('pickVoice', () => {
  const voices = [
    { name: 'Samantha', lang: 'en-US' },
    { name: 'Majed', lang: 'ar-001' },
    { name: 'Google Arabic', lang: 'ar_AE', localService: false },
  ];
  it('prefers the exact region, accepting underscores', () => {
    expect(pickVoice(voices, 'ar')?.name).toBe('Google Arabic');
  });
  it('falls back to any voice of the language, or none', () => {
    expect(pickVoice(voices.slice(0, 2), 'ar')?.name).toBe('Majed');
    expect(pickVoice([voices[0]!], 'ar')).toBeUndefined();
  });
});
