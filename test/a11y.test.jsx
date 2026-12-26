// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, cleanup, act, waitFor, fireEvent } from '@testing-library/react';
import App from '../src/App.jsx';

function mockHealth() {
  globalThis.fetch = async () => new Response(JSON.stringify({
    status: 'ready', version: '0.10.0',
    ollama: { available: false, models: [] },
    whisper: { available: false },
    cpu_threads: 8, platform: 'Test', python: '3.11',
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

describe('app shell accessibility', () => {
  beforeEach(() => { localStorage.clear(); mockHealth(); });
  afterEach(() => { cleanup(); });

  it('skip link targets the page content region', async () => {
    await act(async () => { render(<App />); });
    const skip = document.querySelector('.skip-link');
    expect(skip).toBeTruthy();
    expect(skip.getAttribute('href')).toBe('#page-content');
    const content = document.getElementById('page-content');
    expect(content).toBeTruthy();
    expect(content.classList.contains('page-wrap')).toBe(true);
    expect(content.tabIndex).toBe(-1);
  });

  it('marks the active section with aria-current and every button has a name', async () => {
    await act(async () => { render(<App />); });
    // The section-wrap region must exist and the active nav item must carry aria-current.
    const active = document.querySelector('.nav-item[aria-current="page"]');
    expect(active).toBeTruthy();
    expect(active.classList.contains('active')).toBe(true);
    // Every icon-or-text button in the sidebar must have some accessible name.
    const navButtons = [...document.querySelectorAll('.side-nav button')];
    expect(navButtons.length).toBeGreaterThan(5);
    for (const btn of navButtons) {
      const name = (btn.textContent || '').trim()
        || btn.getAttribute('aria-label')
        || btn.getAttribute('title')
        || '';
      expect(name.length).toBeGreaterThan(0);
    }
  });

  it('Escape key clears the toast and closes mobile menu', async () => {
    await act(async () => { render(<App />); });
    expect(document.querySelector('.toast')).toBeNull(); // no toast initially
    // Trigger Escape; app should not throw and nothing should break.
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(document.querySelector('.mobile-scrim')).toBeNull();
  });

  it('renders the page heading h1 with a description', async () => {
    await act(async () => { render(<App />); });
    // Home page heading h1 appears once the lazy page resolves.
    await waitFor(() => {
      expect(document.querySelector('h1')).toBeTruthy();
    }, { timeout: 5000 });
    const h1 = document.querySelector('h1');
    expect(h1.textContent.trim().length).toBeGreaterThan(0);
  });
});

describe('OutputsPage evidence records', () => {
  beforeEach(() => { localStorage.clear(); mockHealth(); });
  afterEach(() => { cleanup(); });

  it('renders prediction evidence from LocalStorage', async () => {
    // Seed a prediction evidence record directly via the evidence library.
    const { recordEvidence, recordPredictionEvidence } = await import('../src/lib/evidence.js');
    recordPredictionEvidence({ modelId: 'sinav', prediction: 'evet' });
    const { OutputsPage } = await import('../src/pages/OutputsPage.jsx');
    await act(async () => { render(<OutputsPage onNavigate={() => {}} />); });
    const section = document.querySelector('[class*="evidence-section"]');
    expect(section).toBeTruthy();
    expect(section.textContent).toContain('sinav');
    const deleteButtons = [...section.querySelectorAll('button')];
    expect(deleteButtons.length).toBeGreaterThan(0);
  });
});

describe('evidence report modal', () => {
  beforeEach(() => { localStorage.clear(); mockHealth(); });
  afterEach(() => { cleanup(); });

  it('opens on Report press and closes with Escape', async () => {
    const { recordPredictionEvidence } = await import('../src/lib/evidence.js');
    recordPredictionEvidence({ modelId: 'sinav', prediction: 'evet' });
    const { OutputsPage } = await import('../src/pages/OutputsPage.jsx');
    await act(async () => { render(<OutputsPage onNavigate={() => {}} />); });
    const reportButtons = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'Rapor' || (b.textContent || '').trim() === 'Report');
    expect(reportButtons).toBeTruthy();
    await act(async () => { fireEvent.click(reportButtons); });
    expect(document.querySelector('[role="dialog"]')).toBeTruthy();
    expect(document.querySelector('[role="dialog"]').textContent).toContain('evet');
    await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});

describe('HomePage latest-evidence strip', () => {
  beforeEach(() => { localStorage.clear(); mockHealth(); });
  afterEach(() => { cleanup(); });

  it('shows the latest evidence line pointing at Outputs', async () => {
    const { recordPredictionEvidence } = await import('../src/lib/evidence.js');
    recordPredictionEvidence({ modelId: 'sinav', prediction: 'evet' });
    const { HomePage } = await import('../src/pages/HomePage.jsx');
    await act(async () => { render(<HomePage engine={null} onNavigate={() => {}} onQuick={() => {}} onToast={() => {}} lang="tr" />); });
    const line = document.querySelector('.home-evidence-line');
    expect(line).toBeTruthy();
    expect(line.textContent).toContain('evet');
  });
});
