import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../useAppStore';

describe('Eye-care timer parent extension & persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAppStore.setState({
      audioUnlocked: true,
      todaySeconds: 0,
      bonusMinutesToday: 0,
      timerState: 'normal',
    });
  });

  it('guarantees full extension even when todaySeconds already exceeds dailyLimitMinutes', () => {
    // Simulate a reload where todaySeconds=2100s (35m) was stored but bonus was 0 and limit=15m
    useAppStore.setState({
      todaySeconds: 2100,
      bonusMinutesToday: 0,
      timerState: 'resting',
    });

    useAppStore.getState().extendEyeCareTime(10);

    const afterExtend = useAppStore.getState();
    const totalLimitSec =
      (afterExtend.profile.dailyLimitMinutes + afterExtend.bonusMinutesToday) * 60;
    expect(afterExtend.timerState).toBe('normal');
    expect(totalLimitSec - afterExtend.todaySeconds).toBeGreaterThanOrEqual(600);

    // Next tick MUST stay 'normal' instead of immediately re-triggering 'resting'!
    useAppStore.getState().tickTimer();
    expect(useAppStore.getState().timerState).toBe('normal');
  });

  it('persists bonusMinutesToday in localStorage and resets cleanly', () => {
    useAppStore.setState({ todaySeconds: 900, bonusMinutesToday: 0, timerState: 'resting' });
    useAppStore.getState().extendEyeCareTime(20);

    const bonusKey = Object.keys(window.localStorage).find((k) =>
      k.startsWith('starry-timer-bonus:'),
    );
    expect(bonusKey).toBeDefined();
    expect(Number(window.localStorage.getItem(bonusKey!))).toBe(20);

    useAppStore.getState().resetTodayTimer();
    expect(useAppStore.getState().todaySeconds).toBe(0);
    expect(useAppStore.getState().bonusMinutesToday).toBe(0);
    expect(Number(window.localStorage.getItem(bonusKey!))).toBe(0);
  });
});
