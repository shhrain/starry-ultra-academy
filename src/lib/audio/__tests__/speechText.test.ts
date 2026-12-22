import { describe, expect, it } from 'vitest';
import { detectDashScopeLanguage, normalizeForSpeech } from '../speechText';
import { ALLOWED_DASHSCOPE_VOICES, DEFAULT_ROLE_VOICES } from '../voiceCatalog';

describe('speechText normalization & language detection', () => {
  it('strips emojis and turns visual separators into natural pauses', () => {
    const out = normalizeForSpeech('⚡ 光之国 · 奥特曼大百科 🌟', 'hero');
    expect(out).toBe('光之国，奥特曼大百科');
  });

  it('converts math equations into natural spoken Chinese', () => {
    const out = normalizeForSpeech('算一算：3 + 2 = ? 还有 8 - 3 = 5', 'hero');
    expect(out).toBe('算一算：3加2 等于几呢？还有 8减3 等于 5');
  });

  it('keeps pure English clean and detects language accurately', () => {
    expect(normalizeForSpeech('🍎 A! Apple! Look at the star!', 'english')).toBe(
      'A! Apple! Look at the star!',
    );
    expect(detectDashScopeLanguage('Hello little hero!', 'english')).toBe('English');
    expect(detectDashScopeLanguage('M78星云的光之国', 'hero')).toBe('Auto');
    expect(detectDashScopeLanguage('用小手指画出大写字母 A 吧！', 'guide')).toBe('Auto');
    expect(detectDashScopeLanguage('迪迦奥特曼守护地球！', 'hero')).toBe('Chinese');
  });

  it('includes all default voices in the DashScope allowlist', () => {
    expect(ALLOWED_DASHSCOPE_VOICES.has(DEFAULT_ROLE_VOICES.hero)).toBe(true);
    expect(ALLOWED_DASHSCOPE_VOICES.has(DEFAULT_ROLE_VOICES.guide)).toBe(true);
    expect(ALLOWED_DASHSCOPE_VOICES.has(DEFAULT_ROLE_VOICES.english)).toBe(true);
  });
});
