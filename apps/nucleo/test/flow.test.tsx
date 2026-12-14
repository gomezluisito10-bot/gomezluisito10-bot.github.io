// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../src/App';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'setInterval', 'clearInterval', 'Date'] });
  vi.setSystemTime(new Date(2026, 11, 14, 9, 0));
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const advance = async (ms: number) => { await act(async () => { for (let t = 0; t < ms; t += 50) vi.advanceTimersByTime(50); }); };

describe('a full session from Today', () => {
  it('guides prepare → squeeze → release and saves the session', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Empezar sesión|Start session/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    await advance(1000);
    expect(screen.getByText(/Prepárate|Get ready/)).toBeTruthy();
    await advance(5000); // prepare lasts 5 s
    expect(screen.getByText(/^(Aprieta|Squeeze)$/)).toBeTruthy();
    await advance(3000);
    expect(screen.getByText(/^(Suelta|Release)$/)).toBeTruthy();

    // Pause stops the clock.
    fireEvent.click(screen.getByRole('button', { name: /Pausar|Pause/ }));
    const before = screen.getByText(/^(Suelta|Release|En pausa|Paused)$/).textContent;
    await advance(10_000);
    expect(screen.getByText(/En pausa|Paused/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Seguir|Resume/ }));
    expect(before).toBeTruthy();

    // Basics level 1: 5 s + 10 × 6 s = 65 s in total.
    await advance(70_000);
    expect(screen.getByText(/Sesión completa|Session complete/)).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem('nucleo.v1')!);
    expect(saved.log).toHaveLength(1);
    expect(saved.log[0]).toMatchObject({ day: '2026-12-14', completed: true, seconds: 65 });

    fireEvent.click(screen.getByRole('button', { name: /Volver a Hoy|Back to Today/ }));
    expect(screen.getByText(/Hacer otra sesión|Do another session/)).toBeTruthy();
  });

  it('ending early keeps the time but not the streak', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Empezar sesión|Start session/ }));
    await advance(12_000);
    fireEvent.click(screen.getAllByRole('button', { name: /^(Terminar|End)$/ })[1]);
    expect(screen.getByText(/Sesión terminada|Session ended/)).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem('nucleo.v1')!);
    expect(saved.log[0].completed).toBe(false);
    expect(saved.log[0].seconds).toBeGreaterThanOrEqual(11);
  });

  it('switches program and language, and remembers them', () => {
    const { unmount } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Programas|Programs/ }));
    fireEvent.click(screen.getAllByRole('button', { name: /Usar este|Use this/ })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Ajustes|Settings/ }));
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    unmount();
    render(<App />);
    expect(screen.getByText('Endurance')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start session' })).toBeTruthy();
  });
});
