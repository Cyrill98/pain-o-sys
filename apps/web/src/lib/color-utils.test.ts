import { describe, expect, it } from 'vitest';
import { contrast, readableOn } from './color-utils';

describe('readableOn', () => {
  it('gives at least 4.5:1 on light, dark and mid paint colors', () => {
    for (const hex of [
      '#F4F4F0',
      '#D8C3A5',
      '#B8644A',
      '#8FB6E3',
      '#1F2A55',
      '#8FA58B',
      '#777777',
    ]) {
      expect(contrast(hex, readableOn(hex)), hex).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('prefers ink on pale walls and white on deep ones', () => {
    expect(readableOn('#F4F4F0')).toBe('#14202b');
    expect(readableOn('#1F2A55')).toBe('#ffffff');
  });
});
