// @vitest-environment happy-dom
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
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
