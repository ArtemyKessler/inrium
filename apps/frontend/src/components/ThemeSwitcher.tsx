'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Icon from '@/components/Icon';
import { useTheme } from '@/context/ThemeContext';
import type { ThemePreference } from '@/lib/theme';

const OPTIONS: { id: ThemePreference; label: string; icon: 'sun' | 'moon' | 'system' }[] = [
  { id: 'light', label: 'Світла', icon: 'sun' },
  { id: 'dark', label: 'Темна', icon: 'moon' },
  { id: 'system', label: 'Системна', icon: 'system' },
];

export default function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { preference, setPreference } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const current = OPTIONS.find((option) => option.id === preference) ?? OPTIONS[2];

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onOutside = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onOutside);
    };
  }, [open]);

  if (compact) {
    return (
      <div className="theme-switcher theme-switcher--compact" role="group" aria-label="Тема оформлення">
        {OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`theme-switcher__choice${preference === option.id ? ' is-active' : ''}`}
            aria-pressed={preference === option.id}
            onClick={() => setPreference(option.id)}
          >
            <Icon name={option.icon} size={18} />
            {option.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="theme-switcher">
      <button
        ref={buttonRef}
        type="button"
        className="icon-btn"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        aria-label={`Тема: ${current.label}`}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Icon name={current.icon} />
      </button>
      <div id={menuId} hidden={!open} role="menu" className="theme-switcher__menu">
        {OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="menuitemradio"
            aria-checked={preference === option.id}
            className={`site-menu__link${preference === option.id ? ' is-active' : ''}`}
            onClick={() => {
              setPreference(option.id);
              setOpen(false);
              buttonRef.current?.focus();
            }}
          >
            <Icon name={option.icon} size={18} />
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
