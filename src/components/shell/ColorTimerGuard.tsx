'use client';

import React, { useEffect, useState } from 'react';
import { Eye, Sparkles, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { ttsClient } from '@/lib/audio/ttsClient';

export function ColorTimerBadge() {
  const { profile, todaySeconds, bonusMinutesToday, timerState } = useAppStore();
  const limitSeconds = (profile.dailyLimitMinutes + bonusMinutesToday) * 60;
  const remaining = Math.max(0, limitSeconds - todaySeconds);
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;

  const isWarning = timerState === 'warning';
  const isResting = timerState === 'resting';

  return (
    <div
      title="胸口护眼光之计时器"
      data-testid="color-timer-badge"
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition-colors sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-sm ${
        isResting
          ? 'border-red-400 bg-red-950/80 text-red-200'
          : isWarning
            ? 'border-amber-400 bg-amber-950/70 text-amber-200'
            : 'border-sky-400/40 bg-slate-900/75 text-sky-100'
      }`}
    >
      <span
        className={`h-3.5 w-3.5 rounded-full ${
          isResting
            ? 'timer-blink-red bg-red-500'
            : isWarning
              ? 'animate-pulse bg-amber-400 shadow-[0_0_10px_#facc15]'
              : 'bg-sky-400 shadow-[0_0_10px_#38bdf8]'
        }`}
      />
      <span className="tabular-nums">
        {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
      </span>
    </div>
  );
}

export function ColorTimerRestModal() {
  const { timerState, profile, todaySeconds, finishRestBreak, extendEyeCareTime } = useAppStore();
  const [restCountdown, setRestCountdown] = useState(20);
  const [parentAnswer, setParentAnswer] = useState('');
  const [parentError, setParentError] = useState('');
  const [extendMinutes, setExtendMinutes] = useState(10);
  const [showParentUnlock, setShowParentUnlock] = useState(false);

  useEffect(() => {
    if (timerState !== 'resting') {
      setRestCountdown(20);
      setShowParentUnlock(false);
      setParentAnswer('');
      setParentError('');
      setExtendMinutes(10);
      return;
    }
    const id = window.setInterval(() => {
      setRestCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerState]);

  if (timerState !== 'resting') return null;

  const expectedCode = profile.parentPin ? profile.parentPin : '56';
  const studiedMinutes = Math.max(1, Math.round(todaySeconds / 60));

  const handleParentExtend = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = parentAnswer.trim();
    if (cleaned === expectedCode) {
      setParentError('');
      extendEyeCareTime(extendMinutes);
      void ttsClient.speakHero(`家长已为光之计时器充能 ${extendMinutes} 分钟，我们继续探险吧！`);
    } else {
      setParentError(
        profile.parentPin ? '家长 PIN 码不对哦，请重新输入' : '答案不对哦，提示：7 × 8 = 56',
      );
    }
  };

  return (
    <div
      data-testid="eye-rest-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4 backdrop-blur-md"
    >
      <div className="cosmic-card w-full max-w-xl rounded-3xl p-6 text-center sm:p-8">
        <div className="mx-auto mb-3 flex justify-center">
          <UltraCharacterImage
            characterId="tiga"
            pose="encourage"
            customAvatar={profile.customHeroAvatar}
            size={132}
          />
        </div>
        <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-red-500/20 px-4 py-1 text-xs font-bold text-red-300 sm:text-sm">
          <Eye className="h-4 w-4" />
          光之计时器闪烁中 · 护眼能量补充
        </div>
        <h2 className="mb-2 text-xl font-extrabold text-amber-300 sm:text-2xl">
          光之战士该休息眼睛啦！
        </h2>
        <p className="mb-5 text-sm leading-relaxed text-slate-200 sm:mb-6 sm:text-base">
          今天已经专注学习了 <span className="font-black text-amber-200">{studiedMinutes} 分钟</span>，非常棒！
          现在请站起来看看窗外的绿树或远处，喝一口温水，等能量充满后再出发吧。
        </p>

        {restCountdown > 0 ? (
          <div className="mb-5 rounded-2xl bg-slate-900/80 p-4">
            <div className="text-xs text-sky-300">20秒远眺护眼倒计时</div>
            <div className="mt-1 text-4xl font-black tabular-nums text-emerald-400">
              {restCountdown} 秒
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={finishRestBreak}
            className="kid-btn mb-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-sky-400 px-6 py-4 text-lg font-black text-slate-950 shadow-lg sm:text-xl"
          >
            <Sparkles className="h-6 w-6" />
            我看完远处啦！能量满格继续出发 (+10分钟)
          </button>
        )}

        <div className="mt-2">
          {!showParentUnlock ? (
            <button
              type="button"
              data-testid="open-parent-extend-btn"
              onClick={() => setShowParentUnlock(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-800/80 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              家长提前续时
            </button>
          ) : (
            <form
              onSubmit={handleParentExtend}
              className="mt-3 flex flex-col items-center gap-3 rounded-2xl border border-sky-400/30 bg-slate-900/80 p-3.5"
            >
              {/* Choose extension duration */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {[10, 20, 30].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setExtendMinutes(m)}
                    className={`rounded-xl px-3 py-1 text-xs font-black transition-all ${
                      extendMinutes === m
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    +{m} 分钟
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-sm font-bold text-slate-200">
                  {profile.parentPin ? '家长 PIN 码：' : '家长验证：7 × 8 ='}
                </span>
                <input
                  type={profile.parentPin ? 'password' : 'text'}
                  inputMode="numeric"
                  autoFocus
                  value={parentAnswer}
                  onChange={(e) => {
                    setParentAnswer(e.target.value.replace(/[^\d]/g, ''));
                    if (parentError) setParentError('');
                  }}
                  data-testid="parent-extend-input"
                  className="w-24 rounded-xl border border-sky-400/50 bg-slate-950 px-3 py-1.5 text-center text-base font-black text-white"
                  placeholder={profile.parentPin ? '4位PIN' : '56'}
                />
                <button
                  type="submit"
                  data-testid="parent-extend-submit"
                  className="kid-btn rounded-xl bg-sky-400 px-4 py-1.5 text-sm font-black text-slate-950 hover:bg-sky-300"
                >
                  确认续时 +{extendMinutes}分
                </button>
              </div>

              {parentError && (
                <div className="text-xs font-bold text-rose-400">{parentError}</div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
