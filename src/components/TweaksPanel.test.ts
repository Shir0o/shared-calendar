import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initialThemeClass, useInitialThemeClass } from './TweaksPanel';

const STORAGE_KEY = 'lattice.tweaks';

function stubPreferences(prefersDark: boolean, stored?: string) {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => (key === STORAGE_KEY ? (stored ?? null) : null),
  });
  vi.stubGlobal('window', { matchMedia: () => ({ matches: prefersDark }) });
}

const Probe = () => createElement('span', null, useInitialThemeClass());

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('initialThemeClass', () => {
  it('follows the OS preference when no theme is stored', () => {
    stubPreferences(true);
    expect(initialThemeClass()).toBe('theme-dark');

    stubPreferences(false);
    expect(initialThemeClass()).toBe('theme-light');
  });

  it('prefers a saved theme over the OS preference', () => {
    stubPreferences(true, JSON.stringify({ theme: 'light' }));
    expect(initialThemeClass()).toBe('theme-light');

    stubPreferences(false, JSON.stringify({ theme: 'dark' }));
    expect(initialThemeClass()).toBe('theme-dark');
  });

  it('falls back to the OS preference when the saved value is unusable', () => {
    stubPreferences(true, '{not json');
    expect(initialThemeClass()).toBe('theme-dark');
  });
});

describe('useInitialThemeClass', () => {
  it('renders the OS theme on pre-auth screens without a saved preference', () => {
    stubPreferences(true);
    expect(renderToStaticMarkup(createElement(Probe))).toBe('<span>theme-dark</span>');
  });

  it('renders the saved theme when one exists', () => {
    stubPreferences(true, JSON.stringify({ theme: 'light' }));
    expect(renderToStaticMarkup(createElement(Probe))).toBe('<span>theme-light</span>');
  });
});
