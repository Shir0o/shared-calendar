// Trimmed appearance/calendar tweaks panel, persisted to localStorage (per-user
// preference, not shared). Replaces the design's host-protocol tweaks shell.
/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Tweaks } from '../types';
import { getTelemetryConsent } from '../lib/consent';
import { grantTelemetryConsent, isTelemetryConfigured, withdrawTelemetryConsent } from '../lib/sentry';
import { Icon } from './ui';

const STORAGE_KEY = 'lattice.tweaks';

export const TWEAK_DEFAULTS: Tweaks = {
  density: 'default',
  theme: 'light',
  accent: '#4f4cdb',
  defaultView: 'month',
  showWeekends: true,
};

// Theme class for screens rendered before the app shell (gate, access denied):
// honor the stored preference, else the OS setting, so dark-mode users aren't
// flashed a hardcoded light screen.
const THEME_QUERY = '(prefers-color-scheme: dark)';

function storedTheme(): 'light' | 'dark' | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const theme = (JSON.parse(raw) as { theme?: string } | null)?.theme;
      if (theme === 'dark' || theme === 'light') return theme;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function systemThemeClass(): string {
  return window.matchMedia(THEME_QUERY).matches ? 'theme-dark' : 'theme-light';
}

export function initialThemeClass(): string {
  const theme = storedTheme();
  return theme ? 'theme-' + theme : systemThemeClass();
}

// Pre-auth screens have no theme toggle, so follow the OS setting live unless
// the user has saved an explicit theme.
export function useInitialThemeClass(): string {
  const [themeClass, setThemeClass] = useState(initialThemeClass);
  useEffect(() => {
    if (storedTheme()) return;
    const query = window.matchMedia(THEME_QUERY);
    const onChange = () => setThemeClass(systemThemeClass());
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return themeClass;
}

export function useTweaks(): [Tweaks, <K extends keyof Tweaks>(key: K, value: Tweaks[K]) => void] {
  const [tweaks, setTweaks] = useState<Tweaks>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...TWEAK_DEFAULTS, ...JSON.parse(raw) };
    } catch {
      /* ignore */
    }
    return TWEAK_DEFAULTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tweaks));
    } catch {
      /* ignore */
    }
  }, [tweaks]);

  const setTweak = <K extends keyof Tweaks>(key: K, value: Tweaks[K]) => setTweaks((t) => ({ ...t, [key]: value }));

  return [tweaks, setTweak];
}

const Section = ({ label }: { label: string }) => <div className="twk-section">{label}</div>;

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="twk-row">
    <span className="twk-label">{label}</span>
    {children}
  </div>
);

interface TweaksPanelProps {
  tweaks: Tweaks;
  setTweak: <K extends keyof Tweaks>(key: K, value: Tweaks[K]) => void;
  accents: string[];
}

const ACCENT_LABELS: Record<string, string> = {
  '#4f4cdb': 'Indigo',
  '#2c7a5b': 'Forest',
  '#b15b2c': 'Terracotta',
  '#3d3d3d': 'Graphite',
};

export const TweaksPanel = ({ tweaks, setTweak, accents }: TweaksPanelProps) => {
  const [open, setOpen] = useState(false);
  const [telemetryOn, setTelemetryOn] = useState(() => getTelemetryConsent() === 'granted');
  const fabRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  const openPanel = () => {
    setTelemetryOn(getTelemetryConsent() === 'granted');
    setOpen(true);
  };

  const toggleTelemetry = () => {
    const next = !telemetryOn;
    if (next) grantTelemetryConsent();
    else withdrawTelemetryConsent();
    setTelemetryOn(next);
  };

  useEffect(() => {
    if (!open) {
      // Return focus to the trigger only after a user-initiated close, not on mount.
      if (wasOpen.current) fabRef.current?.focus();
      return;
    }
    wasOpen.current = true;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  if (!open) {
    return (
      <button
        ref={fabRef}
        type="button"
        className="twk-fab"
        onClick={openPanel}
        title="Appearance & calendar settings"
        aria-label="Settings"
      >
        <Icon name="sliders" size={14} />
      </button>
    );
  }
  return (
    <div ref={panelRef} className="twk-panel" role="dialog" aria-label="Appearance & calendar settings">
      <div className="twk-hd">
        <b>Settings</b>
        <button type="button" className="iconbtn" onClick={() => setOpen(false)} aria-label="Close settings">
          <Icon name="close" size={12} />
        </button>
      </div>
      <div className="twk-body">
        <Section label="Appearance" />
        <Row label="Theme">
          <div className="twk-seg">
            {(['light', 'dark'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={'twk-seg-item' + (tweaks.theme === v ? ' is-active' : '')}
                aria-pressed={tweaks.theme === v}
                onClick={() => setTweak('theme', v)}
              >
                {v}
              </button>
            ))}
          </div>
        </Row>
        <Row label="Accent">
          <div className="twk-swatches">
            {accents.map((a) => {
              const label = ACCENT_LABELS[a] || a;
              return (
                <button
                  key={a}
                  type="button"
                  className={'twk-swatch' + (tweaks.accent === a ? ' is-active' : '')}
                  style={{ background: a }}
                  onClick={() => setTweak('accent', a)}
                  aria-label={label}
                  title={label}
                  aria-pressed={tweaks.accent === a}
                />
              );
            })}
          </div>
        </Row>
        <Row label="Density">
          <div className="twk-seg">
            {(['compact', 'default', 'spacious'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={'twk-seg-item' + (tweaks.density === v ? ' is-active' : '')}
                aria-pressed={tweaks.density === v}
                onClick={() => setTweak('density', v)}
              >
                {v}
              </button>
            ))}
          </div>
        </Row>
        <Section label="Calendar" />
        <Row label="Default view">
          <select
            className="twk-select"
            aria-label="Default view"
            value={tweaks.defaultView}
            onChange={(e) => setTweak('defaultView', e.target.value as Tweaks['defaultView'])}
          >
            <option value="month">Month</option>
            <option value="week">Week</option>
            <option value="agenda">Agenda</option>
            <option value="timeline">Timeline</option>
            <option value="year">Year</option>
          </select>
        </Row>
        <Row label="Show weekends">
          <button
            type="button"
            role="switch"
            aria-checked={tweaks.showWeekends}
            aria-label="Show weekends"
            className={'toggle' + (tweaks.showWeekends ? ' is-on' : '')}
            onClick={() => setTweak('showWeekends', !tweaks.showWeekends)}
          >
            <span className="toggle-track">
              <span className="toggle-thumb" />
            </span>
          </button>
        </Row>
        {isTelemetryConfigured() && (
          <>
            <Section label="Privacy" />
            <Row label="Error reports">
              <button
                type="button"
                role="switch"
                aria-checked={telemetryOn}
                aria-label="Error reports"
                className={'toggle' + (telemetryOn ? ' is-on' : '')}
                onClick={toggleTelemetry}
              >
                <span className="toggle-track">
                  <span className="toggle-thumb" />
                </span>
              </button>
            </Row>
          </>
        )}
      </div>
    </div>
  );
};
