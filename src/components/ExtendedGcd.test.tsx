import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderAlgorithm } from '../test/renderAlgorithm';
import { ExtendedGcd } from './ExtendedGcd';

const modes = ['traditional', 'binary'] as const;

function selectMode(mode: typeof modes[number]) {
  fireEvent.change(screen.getByRole('combobox', { name: 'Algorithm' }), { target: { value: mode } });
}

function changeNumber(name: 'a' | 'b', value: string) {
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } });
}

function initialize(name = 'Initialize') {
  fireEvent.click(screen.getByRole('button', { name }));
}

function nextStep(name = 'Next Step') {
  return screen.getByRole<HTMLButtonElement>('button', { name });
}

function finishRun(next = nextStep()) {
  expect(next).toBeEnabled();
  for (let step = 0; step < 64 && !next.disabled; step++) {
    fireEvent.click(next);
  }
  expect(next).toBeDisabled();
}

function expectIdentity(a: string, b: string, gcd: bigint, label = 'Bézout’s identity') {
  const result = screen.getByText(/GCD =/);
  expect(result).toHaveTextContent(`GCD = ${gcd}`);

  const identity = result.textContent?.match(/\((\d+)\)×\((-?\d+)\) \+ \((\d+)\)×\((-?\d+)\) = (\d+)$/);
  expect(identity).not.toBeNull();
  const [, displayedA, x, displayedB, y, displayedGcd] = identity!;
  expect(result).toHaveTextContent(label);
  expect([displayedA, displayedB, displayedGcd]).toEqual([a, b, gcd.toString()]);
  expect(BigInt(displayedA) * BigInt(x) + BigInt(displayedB) * BigInt(y)).toBe(gcd);
}

function expectClearedRun() {
  expect(screen.queryByText(/GCD =/)).not.toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(nextStep()).toBeDisabled();
}

describe('Extended GCD runs', () => {
  beforeEach(() => {
    localStorage.setItem('fm2gp-language', 'en');
    renderAlgorithm(<ExtendedGcd />);
  });

  it.each(modes)('clears an in-progress %s run when b changes', mode => {
    selectMode(mode);
    initialize();
    fireEvent.click(nextStep());
    expect(screen.getByRole('table')).toBeInTheDocument();

    changeNumber('b', '47');
    expectClearedRun();
    changeNumber('b', '46');
    expectClearedRun();
  });

  it.each(modes)('clears a finished %s run when a changes and calculates a fresh identity', mode => {
    selectMode(mode);
    initialize();
    finishRun();
    expectIdentity('240', '46', 2n);
    if (mode === 'traditional') {
      expect(screen.getByText(/GCD =/)).toHaveTextContent('(240)×(-9) + (46)×(47) = 2');
    }

    changeNumber('a', '241');
    expectClearedRun();
    initialize();
    finishRun();
    expectIdentity('241', '46', 1n);
  });

  it('discards a run when switching modes, including when switching back', () => {
    initialize();
    fireEvent.click(nextStep());
    expect(screen.getByRole('region', { name: 'Extended GCD steps' })).toBeInTheDocument();

    selectMode('binary');
    expectClearedRun();
    initialize();
    fireEvent.click(nextStep());
    expect(screen.getByRole('region', { name: 'Binary extended GCD steps' })).toBeInTheDocument();

    selectMode('traditional');
    expectClearedRun();
    initialize();
    finishRun();
    selectMode('binary');
    expectClearedRun();
  });

  it.each(modes)('cannot resume a %s run with an empty input', mode => {
    selectMode(mode);
    initialize();
    fireEvent.click(nextStep());
    changeNumber('b', '');

    fireEvent.click(nextStep());
    expectClearedRun();
    initialize();
    expect(screen.getByRole('alert')).toHaveTextContent('Both numbers are required');
    expectClearedRun();

    changeNumber('b', '46');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expectClearedRun();
    initialize();
    finishRun();
    expectIdentity('240', '46', 2n);
  });

  it.each(modes)('keeps the %s run and localizes its display when changing language', mode => {
    selectMode(mode);
    changeNumber('a', '241');
    initialize();
    fireEvent.click(nextStep());
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2);
    if (mode === 'binary') {
      expect(screen.getByRole('cell', { name: 'Halve v (v is even)' })).toBeInTheDocument();
    }

    fireEvent.click(screen.getByRole('button', { name: '中文' }));
    expect(screen.getByRole('button', { name: '初始化' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: mode === 'binary' ? '二进制扩展 GCD 步骤' : '扩展 GCD 步骤' })).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2);
    if (mode === 'binary') {
      expect(screen.getByRole('cell', { name: 'v 为偶数，将 v 折半' })).toBeInTheDocument();
    }
    const nextInChinese = nextStep('下一步');
    expect(nextInChinese).toBeEnabled();
    fireEvent.click(nextInChinese);
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3);
    finishRun(nextInChinese);
    expectIdentity('241', '46', 1n, '贝祖等式');

    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    expectIdentity('241', '46', 1n);
    expect(nextStep()).toBeDisabled();
  });
});
