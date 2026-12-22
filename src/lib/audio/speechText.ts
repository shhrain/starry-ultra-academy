import type { VoiceRole } from '@/types/curriculum';

const EMOJI_AND_SYMBOLS_RE = /[\p{Extended_Pictographic}\uFE0E\uFE0F\u200D\u20E3]/gu;

/**
 * Clean UI emojis, decorative bullets, and raw math symbols into natural spoken text
 * so neural TTS engines produce fluid human cadence without awkward pauses or symbol artifacts.
 */
export function normalizeForSpeech(raw: string, role: VoiceRole): string {
  let text = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(EMOJI_AND_SYMBOLS_RE, ' ');

  if (role !== 'english') {
    // Convert math expressions into natural spoken Chinese
    text = text
      .replace(/(\d+)\s*\+\s*(\d+)/g, '$1加$2')
      .replace(/(\d+)\s*[-−－]\s*(\d+)/g, '$1减$2')
      .replace(/(\d+)\s*[×xX*]\s*(\d+)/g, '$1乘以$2')
      .replace(/(\d+)\s*÷\s*(\d+)/g, '$1除以$2')
      .replace(/=\s*[？?]/g, '等于几呢？')
      .replace(/=/g, '等于')
      // Natural breathing pauses for visual separators
      .replace(/[·•|｜/／]+/g, '，')
      .replace(/[—–]{2,}/g, '，')
      // Strip decorative brackets that flatten intonation
      .replace(/[「」『』【】]/g, '')
      .replace(/[（(]\s*[)）]/g, '');
  } else {
    text = text
      .replace(/[·•|｜/／]+/g, ', ')
      .replace(/[「」『』【】]/g, '');
  }

  return text
    .replace(/\s+/g, ' ')
    .replace(/\s*([，。！？；：、])\s*/g, '$1')
    .replace(/([，。！？,.!?])\s*\1+/g, '$1')
    .replace(/^[，,、\s]+/, '')
    .trim()
    .slice(0, 600);
}

/**
 * Pick DashScope language_type dynamically:
 * - Mixed Chinese + English (e.g. "M78星云", "大写字母 A") -> 'Auto' so English tokens sound natural
 * - Pure English -> 'English'
 * - Pure Chinese -> 'Chinese'
 */
export function detectDashScopeLanguage(text: string, role: VoiceRole): 'Chinese' | 'English' | 'Auto' {
  const hasCjk = /[\u4E00-\u9FFF]/.test(text);
  const hasLatin = /[A-Za-z]/.test(text);

  if (hasCjk && hasLatin) return 'Auto';
  if (role === 'english' && !hasCjk) return 'English';
  if (!hasCjk && hasLatin) return 'English';
  return 'Chinese';
}
