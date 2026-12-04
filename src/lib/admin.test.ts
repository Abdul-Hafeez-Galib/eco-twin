import { describe, expect, it } from 'vitest';
import { feedbackCsv, type FeedbackRow } from './admin';

const row = (comment: string): FeedbackRow => ({
  id: '1',
  created_at: '2026-12-05T10:00:00Z',
  role: 'farmer',
  rating: 4,
  best: 'farm',
  will_change: 'yes',
  comment,
  lang: 'ar',
  hidden: false,
});

describe('feedback CSV', () => {
  it('has a header and quotes fields, including commas and quotes', () => {
    const csv = feedbackCsv([row('good, but "slow"')]).split('\n');
    expect(csv[0]).toBe('created_at,role,rating,best,will_change,comment,lang,hidden');
    expect(csv[1]).toContain('"good, but ""slow"""');
  });

  it('stops comments from running as spreadsheet formulas', () => {
    expect(feedbackCsv([row('=HYPERLINK("x")')])).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it('also guards formulas hidden behind a tab or carriage return', () => {
    expect(feedbackCsv([row('\t=1+1')])).toContain(`"'\t=1+1"`);
    expect(feedbackCsv([row('\r=1+1')])).toContain(`"'\r=1+1"`);
    expect(feedbackCsv([row('fine')])).toContain('"fine"');
  });
});
