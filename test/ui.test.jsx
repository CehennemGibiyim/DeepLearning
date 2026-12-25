// @vitest-environment happy-dom
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, cleanup, act, waitFor } from '@testing-library/react';
import { afterEach } from 'vitest';
afterEach(() => cleanup());
import { CopyButton, EngineOfflineHint, MarkdownText } from '../src/components/ui.jsx';

describe('ui components', () => {
  beforeEach(() => { localStorage.clear(); });

  it('CopyButton renders its label', () => {
    render(<CopyButton text="merhaba" label="Metni kopyala" />);
    expect(screen.getByRole('button', { name: /Metni kopyala/ })).toBeTruthy();
  });

  it('EngineOfflineHint shows start command only when engine is off', () => {
    const { rerender } = render(<EngineOfflineHint engine={null} />);
    expect(screen.getByText('python engine/server.py')).toBeTruthy();
    rerender(<EngineOfflineHint engine={{ version: '1.0.0' }} />);
    expect(screen.queryByText('python engine/server.py')).toBeNull();
  });

  it('EngineOfflineHint respects English preference', () => {
    localStorage.setItem('derinlik-lang', 'en');
    render(<EngineOfflineHint engine={null} />);
    expect(screen.getByText('Local engine is off')).toBeTruthy();
  });

  it('MarkdownText renders headings, bold and lists', () => {
    render(<MarkdownText text={"# Başlık\n\n**kalın** metin\n\n- bir\n- iki"} />);
    expect(screen.getByRole('heading', { name: 'Başlık' })).toBeTruthy();
    expect(screen.getByText('kalın').tagName).toBe('STRONG');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});

describe('offline banner', () => {
  it('shows when navigator is offline and hides when online', async () => {
    const { OfflineBanner } = await import('../src/components/ui.jsx');
    const originalOnLine = navigator.onLine;
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    const { rerender } = render(<OfflineBanner lang="en" engine={null} />);
    expect(screen.getByText('Offline mode')).toBeTruthy();
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    await act(async () => { window.dispatchEvent(new Event('online')); });
    rerender(<OfflineBanner lang="en" engine={{ version: '1.0.0' }} />);
    await waitFor(() => expect(screen.queryByText('Offline mode')).toBeNull());
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: originalOnLine });
  });
});

describe('lang propagation', () => {
  it('useLang re-renders on the derinlik-lang event', async () => {
    const { useLang } = await import('../src/i18n.js');
    const Probe = () => { const lang = useLang(); return <p>lang:{lang}</p>; };
    render(<Probe />);
    expect(screen.getByText('lang:tr')).toBeTruthy();
    localStorage.setItem('derinlik-lang', 'en');
    await act(async () => { window.dispatchEvent(new Event('derinlik-lang')); });
    expect(screen.getByText('lang:en')).toBeTruthy();
    localStorage.setItem('derinlik-lang', 'tr');
    window.dispatchEvent(new Event('derinlik-lang'));
  });
});
