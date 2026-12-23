import { NextResponse } from 'next/server';
import bundledHanziStrokes from '@/data/hanziStrokes.json';
import {
  AZURE_DEFAULT_ROLE_VOICES,
  DEFAULT_ROLE_VOICES,
  GEMINI_DEFAULT_ROLE_VOICES,
} from '@/lib/audio/voiceCatalog';

export const runtime = 'nodejs';

export async function GET() {
  const provider = (process.env.TTS_PROVIDER || 'edge').toLowerCase();

  let ttsReady = true;
  let ttsLabel = '微软 Edge 神经网络语音（免 Key 默认）';
  if (provider === 'gemini') {
    ttsReady = Boolean(process.env.GEMINI_API_KEY);
    ttsLabel = `Google Gemini TTS (${process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts'})`;
  } else if (provider === 'dashscope') {
    ttsReady = Boolean(process.env.DASHSCOPE_API_KEY);
    ttsLabel = `阿里云百炼 (${process.env.DASHSCOPE_TTS_MODEL || 'qwen3-tts-flash'})`;
  } else if (provider === 'openai') {
    ttsReady = Boolean(process.env.TTS_API_KEY);
    ttsLabel = `OpenAI 兼容 TTS (${process.env.TTS_MODEL || 'tts-1'})`;
  } else if (provider === 'azure') {
    ttsReady = Boolean(process.env.AZURE_SPEECH_KEY);
    ttsLabel = `Azure Speech (${process.env.AZURE_SPEECH_REGION || 'eastasia'})`;
  }

  const defaultVoices =
    provider === 'gemini'
      ? {
          hero: process.env.GEMINI_VOICE_HERO || GEMINI_DEFAULT_ROLE_VOICES.hero,
          guide: process.env.GEMINI_VOICE_GUIDE || GEMINI_DEFAULT_ROLE_VOICES.guide,
          english: process.env.GEMINI_VOICE_ENGLISH || GEMINI_DEFAULT_ROLE_VOICES.english,
        }
      : provider === 'azure'
        ? {
            hero: process.env.AZURE_VOICE_HERO || AZURE_DEFAULT_ROLE_VOICES.hero,
            guide: process.env.AZURE_VOICE_GUIDE || AZURE_DEFAULT_ROLE_VOICES.guide,
            english: process.env.AZURE_VOICE_ENGLISH || AZURE_DEFAULT_ROLE_VOICES.english,
          }
        : {
            hero: process.env.DASHSCOPE_VOICE_HERO || DEFAULT_ROLE_VOICES.hero,
            guide: process.env.DASHSCOPE_VOICE_GUIDE || DEFAULT_ROLE_VOICES.guide,
            english: process.env.DASHSCOPE_VOICE_ENGLISH || DEFAULT_ROLE_VOICES.english,
          };

  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  const localHanziDataReady = Boolean(
    (bundledHanziStrokes as Record<string, unknown>)['日'],
  );

  return NextResponse.json({
    ok: true,
    capabilities: {
      tts: {
        provider,
        label: ttsLabel,
        configured: ttsReady,
        fallbackAvailable: true,
        defaultVoices,
      },
      supabase: {
        configured: supabaseConfigured,
        mode: supabaseConfigured ? 'cloud-ready' : 'local-first',
      },
      hanziStrokeData: {
        localReady: localHanziDataReady,
      },
    },
    timestamp: new Date().toISOString(),
  });
}
