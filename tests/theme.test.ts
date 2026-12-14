import { describe, expect, it } from 'vitest';
import { applyTheme, resolveTheme } from '../src/app/theme';
import { playSound } from '../src/lib/sound';

describe('theme', () => {
  it('resolves explicit and system preferences', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('applies the theme to the document and browser chrome', () => {
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    applyTheme('dark', false);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(meta?.getAttribute('content')).toBe('#0A0A0A');

    applyTheme('light', true);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(meta?.getAttribute('content')).toBe('#F4F5F6');
  });
});

describe('sound', () => {
  it('never throws when muted or when the browser has no audio context', () => {
    expect(() => playSound('correct', false)).not.toThrow();
    expect(() => playSound('incorrect', true)).not.toThrow();
    expect(() => playSound('complete', true)).not.toThrow();
  });
});
