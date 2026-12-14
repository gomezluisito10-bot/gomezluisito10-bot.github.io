import { afterEach, describe, expect, it, vi } from 'vitest';
import { load } from '../src/storage';

afterEach(() => vi.unstubAllGlobals());

const stub = (search: string, stored: string | null = null) => {
  vi.stubGlobal('location', { search });
  vi.stubGlobal('localStorage', { getItem: () => stored, setItem: () => {}, removeItem: () => {} });
};

describe('language from the page address', () => {
  it('uses ?lang=es when the portfolio asks for Spanish', () => {
    stub('?lang=es', JSON.stringify({ settings: { lang: 'en' } }));
    expect(load().settings.lang).toBe('es');
  });
  it('uses ?lang=en when the portfolio asks for English', () => {
    stub('?lang=en');
    expect(load().settings.lang).toBe('en');
  });
  it('ignores an unknown value and keeps the saved choice', () => {
    stub('?lang=fr', JSON.stringify({ settings: { lang: 'en' } }));
    expect(load().settings.lang).toBe('en');
  });
});
