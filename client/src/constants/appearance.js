export const ACCENT_COLORS = {
  zinc: { light: { accent: '#18181b', fg: '#ffffff' }, dark: { accent: '#f4f4f5', fg: '#18181b' } },
  blue: { light: { accent: '#2563eb', fg: '#ffffff' }, dark: { accent: '#3b82f6', fg: '#ffffff' } },
  emerald: { light: { accent: '#047857', fg: '#ffffff' }, dark: { accent: '#10b981', fg: '#052e16' } },
  violet: { light: { accent: '#7c3aed', fg: '#ffffff' }, dark: { accent: '#8b5cf6', fg: '#ffffff' } },
  rose: { light: { accent: '#e11d48', fg: '#ffffff' }, dark: { accent: '#f43f5e', fg: '#ffffff' } },
  amber: { light: { accent: '#b45309', fg: '#ffffff' }, dark: { accent: '#f59e0b', fg: '#18181b' } },
};

export const ACCENT_KEYS = Object.keys(ACCENT_COLORS);

export const THEMES = ['light', 'dark', 'system'];

export const FONT_SIZES = { small: 14, medium: 16, large: 18 };

export const DEFAULT_SETTINGS = {
  language: 'uk',
  theme: 'system',
  accentColor: 'zinc',
  fontSize: 'medium',
};
