'use client';

import { useStore } from '@/lib/store';
import { useEffect } from 'react';

export default function ThemeToggle() {
  const { theme } = useStore();

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme === 'dark');

    // Update browser chrome theme-color to match active palette
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#211713' : '#FFF5F5');
    }
  }, [theme]);

  return null;
}
