import { NextRequest, NextResponse } from 'next/server';
import { Communicate } from 'edge-tts-universal';
import type { VoiceRole } from '@/types/curriculum';
import {
  ALLOWED_AZURE_VOICES,
  ALLOWED_DASHSCOPE_VOICES,
  ALLOWED_GEMINI_VOICES,
  AZURE_DEFAULT_ROLE_VOICES,
  DEFAULT_ROLE_VOICES,
  GEMINI_DEFAULT_ROLE_VOICES,
  getAzureVoicePreset,
} from '@/lib/audio/voiceCatalog';
import { detectDashScopeLanguage, normalizeForSpeech } from '@/lib/audio/speechText';

export const runtime = 'nodejs';
export const maxDuration = 20;

interface TtsRequestBody {
  text?: string;
  voiceRole?: VoiceRole;
  voice?: string;
  rate?: number;
}

const EDGE_VOICES: Record<VoiceRole, { voice: string; defaultPitch: string }> = {
  hero: { voice: 'zh-CN-YunxiNeural', defaultPitch: '+2Hz' },
  guide: { voice: 'zh-CN-XiaoyiNeural', defaultPitch: '+4Hz' },
  english: { voice: 'en-US-AnaNeural', defaultPitch: '+0Hz' },
};

const OPENAI_VOICES: Record<VoiceRole, string> = {
  hero: 'onyx',
  guide: 'nova',
  english: 'shimmer',
};

const DASHSCOPE_VOICES: Record<VoiceRole, string> = {
  hero: process.env.DASHSCOPE_VOICE_HERO || DEFAULT_ROLE_VOICES.hero,
  guide: process.env.DASHSCOPE_VOICE_GUIDE || DEFAULT_ROLE_VOICES.guide,
  english: process.env.DASHSCOPE_VOICE_ENGLISH || DEFAULT_ROLE_VOICES.english,
};

const AZURE_VOICES: Record<VoiceRole, string> = {
  hero: process.env.AZURE_VOICE_HERO || AZURE_DEFAULT_ROLE_VOICES.hero,
  guide: process.env.AZURE_VOICE_GUIDE || AZURE_DEFAULT_ROLE_VOICES.guide,
  english: process.env.AZURE_VOICE_ENGLISH || AZURE_DEFAULT_ROLE_VOICES.english,
};

const GEMINI_VOICES: Record<VoiceRole, string> = {
  hero: process.env.GEMINI_VOICE_HERO || GEMINI_DEFAULT_ROLE_VOICES.hero,
  guide: process.env.GEMINI_VOICE_GUIDE || GEMINI_DEFAULT_ROLE_VOICES.guide,
  english: process.env.GEMINI_VOICE_ENGLISH || GEMINI_DEFAULT_ROLE_VOICES.english,
};

function resolveDashScopeVoice(role: VoiceRole, requestedVoice?: string): string {
  if (requestedVoice && ALLOWED_DASHSCOPE_VOICES.has(requestedVoice)) {
    return requestedVoice;
  }
  return DASHSCOPE_VOICES[role] ?? DEFAULT_ROLE_VOICES.guide;
}

function resolveAzureVoice(role: VoiceRole, requestedVoice?: string): string {
  if (requestedVoice && ALLOWED_AZURE_VOICES.has(requestedVoice)) {
    return requestedVoice;
  }
  return AZURE_VOICES[role] ?? AZURE_DEFAULT_ROLE_VOICES.guide;
}

function resolveGeminiVoice(role: VoiceRole, requestedVoice?: string): string {
  if (requestedVoice && ALLOWED_GEMINI_VOICES.has(requestedVoice)) {
    return requestedVoice;
  }
  return GEMINI_VOICES[role] ?? GEMINI_DEFAULT_ROLE_VOICES.guide;
}

const EDGE_TIMEOUT_MS = 2200;
const GOOGLE_TIMEOUT_MS = 3000;
const CIRCUIT_COOLDOWN_MS = 180_000;
let edgeCircuitOpenUntil = 0;
let googleCircuitOpenUntil = 0;
let geminiRateLimitUntil = 0;

// Lightweight in-memory LRU cache on warm serverless containers (0ms hit!)
const MEMORY_CACHE_LIMIT = 150;
const memoryCache = new Map<
  string,
  { buffer: Buffer; mimeType: string; provider: string; voice: string }
>();

function getCached(key: string) {
  const hit = memoryCache.get(key);
  if (!hit) return null;
  memoryCache.delete(key);
  memoryCache.set(key, hit);
  return hit;
}

function setCached(
  key: string,
  value: { buffer: Buffer; mimeType: string; provider: string; voice: string },
) {
  if (memoryCache.size >= MEMORY_CACHE_LIMIT) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, value);
}

function toEdgeRate(rate: number): string {
  const clamped = Math.max(0.7, Math.min(1.3, rate));
  const pct = Math.round((clamped - 1) * 100);
  return pct >= 0 ? `+${pct}%` : `${pct}%`;
}

async function withHardTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function splitTextForShortTts(text: string, maxLen = 135): string[] {
  if (text.length <= maxLen) return [text];
  const segments = text.split(/(?<=[。！？!?；;,.，])/);
  const chunks: string[] = [];
  let current = '';
  for (const seg of segments) {
    if ((current + seg).length <= maxLen) {
      current += seg;
    } else {
      if (current.trim()) chunks.push(current.trim());
      if (seg.length > maxLen) {
        for (let i = 0; i < seg.length; i += maxLen) {
          chunks.push(seg.slice(i, i + maxLen));
        }
        current = '';
      } else {
        current = seg;
      }
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.slice(0, 5);
}

async function synthesizeEdge(text: string, role: VoiceRole, rate: number): Promise<Buffer> {
  if (Date.now() < edgeCircuitOpenUntil) {
    throw new Error('Edge TTS circuit open');
  }

  const preset = EDGE_VOICES[role] ?? EDGE_VOICES.guide;
  const run = async (): Promise<Buffer> => {
    const communicate = new Communicate(text, {
      voice: preset.voice,
      rate: toEdgeRate(rate),
      pitch: preset.defaultPitch,
      connectionTimeout: EDGE_TIMEOUT_MS - 300,
    });

    const chunks: Buffer[] = [];
    for await (const chunk of communicate.stream()) {
      if (chunk.type === 'audio' && chunk.data) {
        chunks.push(Buffer.from(chunk.data));
      }
    }
    if (chunks.length === 0) {
      throw new Error('Edge TTS returned empty audio');
    }
    return Buffer.concat(chunks);
  };

  try {
    return await withHardTimeout(run(), EDGE_TIMEOUT_MS, 'Edge TTS');
  } catch (err) {
    edgeCircuitOpenUntil = Date.now() + CIRCUIT_COOLDOWN_MS;
    throw err;
  }
}

/** Parallel chunk synthesis for low latency (~180ms total on Vercel!) */
async function synthesizeGoogleTranslateTts(text: string, role: VoiceRole): Promise<Buffer> {
  if (Date.now() < googleCircuitOpenUntil) {
    throw new Error('Google TTS circuit open');
  }

  const tl = role === 'english' ? 'en' : 'zh-CN';
  const chunks = splitTextForShortTts(text, 135);

  try {
    const buffers = await Promise.all(
      chunks.map(async (part) => {
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(part)}&tl=${tl}&client=tw-ob`;
        const res = await fetch(url, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            Referer: 'https://translate.google.com/',
          },
          signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
        });
        if (!res.ok) {
          throw new Error(`Google TTS HTTP ${res.status}`);
        }
        const arr = await res.arrayBuffer();
        if (arr.byteLength < 128) {
          throw new Error('Google TTS returned empty audio');
        }
        return Buffer.from(arr);
      }),
    );
    return Buffer.concat(buffers);
  } catch (err) {
    googleCircuitOpenUntil = Date.now() + CIRCUIT_COOLDOWN_MS;
    throw err;
  }
}

const ALLOWED_FREE_DASHSCOPE_MODELS = new Set(['qwen3-tts-flash']);

async function synthesizeDashScope(
  text: string,
  role: VoiceRole,
  requestedVoice?: string,
): Promise<{ buffer: Buffer; mimeType: string; voice: string }> {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  if (!apiKey) throw new Error('DASHSCOPE_API_KEY is not configured');

  // Hard-lock to free-tier-protected qwen3-tts-flash only (never call paid models like cosyvoice-*)
  const envModel = (process.env.DASHSCOPE_TTS_MODEL || 'qwen3-tts-flash').trim();
  const model = ALLOWED_FREE_DASHSCOPE_MODELS.has(envModel) ? envModel : 'qwen3-tts-flash';
  const voice = resolveDashScopeVoice(role, requestedVoice);
  const languageType = detectDashScopeLanguage(text, role);

  const res = await fetch(
    'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        input: { text, voice, language_type: languageType },
      }),
      signal: AbortSignal.timeout(11000),
    },
  );
  if (!res.ok) throw new Error(`DashScope TTS HTTP ${res.status}`);

  const json = (await res.json()) as {
    output?: { audio?: { url?: string; data?: string } };
  };

  if (json.output?.audio?.data) {
    return {
      buffer: Buffer.from(json.output.audio.data, 'base64'),
      mimeType: 'audio/wav',
      voice,
    };
  }
  if (json.output?.audio?.url) {
    const audioRes = await fetch(json.output.audio.url, { signal: AbortSignal.timeout(9000) });
    if (!audioRes.ok) throw new Error(`DashScope audio fetch HTTP ${audioRes.status}`);
    return {
      buffer: Buffer.from(await audioRes.arrayBuffer()),
      mimeType: audioRes.headers.get('content-type') || 'audio/wav',
      voice,
    };
  }
  throw new Error('DashScope TTS response missing audio payload');
}

async function synthesizeOpenAiCompatible(
  text: string,
  role: VoiceRole,
  rate: number,
): Promise<Buffer> {
  const apiKey = process.env.TTS_API_KEY;
  const baseUrl = (process.env.TTS_API_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.TTS_MODEL || 'tts-1';
  if (!apiKey) throw new Error('TTS_API_KEY is not configured');

  const res = await fetch(`${baseUrl}/audio/speech`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      input: text,
      voice: OPENAI_VOICES[role] ?? 'nova',
      speed: Math.max(0.7, Math.min(1.3, rate)),
      response_format: 'mp3',
    }),
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) throw new Error(`OpenAI TTS HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

function pcmToWav(
  pcmData: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16,
): Buffer {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16); // PCM fmt chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcmData.length, 40);

  return Buffer.concat([header, pcmData]);
}

async function synthesizeGemini(
  text: string,
  role: VoiceRole,
  requestedVoice?: string,
): Promise<{ buffer: Buffer; mimeType: string; voice: string }> {
  if (Date.now() < geminiRateLimitUntil) {
    throw new Error('Gemini TTS rate-limit cooldown active');
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not configured');

  const model = (process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts').trim();
  const voiceName = resolveGeminiVoice(role, requestedVoice);
  const styledPrompt =
    role === 'english'
      ? `Say cheerfully and clearly for a 5-year-old child: ${text}`
      : role === 'hero'
        ? `用热情阳光、充满鼓励感的年轻奥特曼英雄口吻自然朗读：${text}`
        : `用温柔亲切、富有童趣的幼儿园绘本老师口吻自然朗读：${text}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: styledPrompt }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      }),
      signal: AbortSignal.timeout(14000),
    },
  );

  if (res.status === 429) {
    // Respect free-tier RPM limit cleanly for 25s while falling back to backup TTS
    geminiRateLimitUntil = Date.now() + 25_000;
    throw new Error('Gemini TTS HTTP 429 (free-tier rate limit)');
  }
  if (!res.ok) {
    const errSnippet = await res.text().catch(() => '');
    throw new Error(`Gemini TTS HTTP ${res.status}: ${errSnippet.slice(0, 140)}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { mimeType?: string; data?: string };
        }>;
      };
    }>;
  };

  const inline = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
  if (!inline?.data) {
    throw new Error('Gemini TTS response missing inlineData audio');
  }

  const rawBuf = Buffer.from(inline.data, 'base64');
  if (rawBuf.byteLength < 128) {
    throw new Error('Gemini TTS returned empty audio');
  }

  const mime = (inline.mimeType || 'audio/L16;codec=pcm;rate=24000').toLowerCase();
  if (mime.includes('pcm') || mime.includes('l16')) {
    const rateMatch = mime.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? Number.parseInt(rateMatch[1], 10) || 24000 : 24000;
    return {
      buffer: pcmToWav(rawBuf, sampleRate, 1, 16),
      mimeType: 'audio/wav',
      voice: voiceName,
    };
  }

  return {
    buffer: rawBuf,
    mimeType: inline.mimeType || 'audio/wav',
    voice: voiceName,
  };
}

function buildAzureSsml(params: {
  text: string;
  voiceName: string;
  lang: string;
  rate: number;
  style?: string;
}): string {
  const escaped = params.text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
  const rateStr = toEdgeRate(params.rate);

  if (params.style) {
    return `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xmlns:mstts='https://www.w3.org/2001/mstts' xml:lang='${params.lang}'><voice name='${params.voiceName}'><mstts:express-as style='${params.style}' styledegree='1.15'><prosody rate='${rateStr}'>${escaped}</prosody></mstts:express-as></voice></speak>`;
  }

  return `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${params.lang}'><voice name='${params.voiceName}'><prosody rate='${rateStr}'>${escaped}</prosody></voice></speak>`;
}

async function synthesizeAzure(
  text: string,
  role: VoiceRole,
  rate: number,
  requestedVoice?: string,
): Promise<{ buffer: Buffer; mimeType: string; voice: string }> {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = (process.env.AZURE_SPEECH_REGION || 'eastasia').trim();
  if (!key) throw new Error('AZURE_SPEECH_KEY is not configured');

  const voiceName = resolveAzureVoice(role, requestedVoice);
  const preset = getAzureVoicePreset(voiceName);
  const lang =
    preset?.azureLang ||
    (voiceName.startsWith('en-US')
      ? 'en-US'
      : voiceName.startsWith('zh-HK')
        ? 'zh-HK'
        : voiceName.startsWith('zh-TW')
          ? 'zh-TW'
          : role === 'english'
            ? 'en-US'
            : 'zh-CN');

  const endpoint = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
  const requestAzure = async (ssml: string) =>
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3',
        'User-Agent': 'StarryUltraAcademy/2.0',
      },
      body: ssml,
      signal: AbortSignal.timeout(9000),
    });

  // First try expressive SSML style when supported; auto-retry plain SSML on 400
  const primarySsml = buildAzureSsml({
    text,
    voiceName,
    lang,
    rate,
    style: preset?.azureStyle,
  });
  let res = await requestAzure(primarySsml);
  if (res.status === 400 && preset?.azureStyle) {
    const plainSsml = buildAzureSsml({ text, voiceName, lang, rate });
    res = await requestAzure(plainSsml);
  }
  if (!res.ok) {
    throw new Error(`Azure Speech HTTP ${res.status}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.byteLength < 128) {
    throw new Error('Azure Speech returned empty audio');
  }
  return { buffer, mimeType: 'audio/mpeg', voice: voiceName };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TtsRequestBody;
    const role: VoiceRole =
      body.voiceRole === 'hero' || body.voiceRole === 'english' ? body.voiceRole : 'guide';
    const text = normalizeForSpeech(body.text ?? '', role);
    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    const rate = typeof body.rate === 'number' && Number.isFinite(body.rate) ? body.rate : 1.0;
    const provider = (process.env.TTS_PROVIDER || 'fast').toLowerCase();
    const resolvedVoice =
      provider === 'gemini'
        ? resolveGeminiVoice(role, body.voice)
        : provider === 'azure'
          ? resolveAzureVoice(role, body.voice)
          : provider === 'dashscope'
            ? resolveDashScopeVoice(role, body.voice)
            : role;

    const cacheKey = `${provider}:${role}:${resolvedVoice}:${toEdgeRate(rate)}:${text}`;
    const cached = getCached(cacheKey);
    if (cached) {
      return new NextResponse(new Uint8Array(cached.buffer), {
        status: 200,
        headers: {
          'Content-Type': cached.mimeType,
          'Cache-Control': 'public, max-age=604800, immutable',
          'X-TTS-Provider': `${cached.provider}-memcache`,
          'X-TTS-Voice': cached.voice,
        },
      });
    }

    let audioBuffer: Buffer;
    let mimeType = 'audio/mpeg';
    let usedProvider = provider;
    let usedVoice = resolvedVoice;

    if (provider === 'gemini' && process.env.GEMINI_API_KEY) {
      try {
        const res = await synthesizeGemini(text, role, body.voice);
        audioBuffer = res.buffer;
        mimeType = res.mimeType;
        usedProvider = 'gemini';
        usedVoice = res.voice;
      } catch (err) {
        console.warn('[TTS] Gemini TTS failed, falling back:', err instanceof Error ? err.message : err);
        if (process.env.DASHSCOPE_API_KEY) {
          try {
            const backup = await synthesizeDashScope(text, role);
            audioBuffer = backup.buffer;
            mimeType = backup.mimeType;
            usedProvider = 'dashscope-fallback';
            usedVoice = backup.voice;
          } catch {
            audioBuffer = await synthesizeGoogleTranslateTts(text, role);
            usedProvider = 'cloud-mp3-fallback';
            usedVoice = 'fallback';
          }
        } else {
          audioBuffer = await synthesizeGoogleTranslateTts(text, role);
          usedProvider = 'cloud-mp3-fallback';
          usedVoice = 'fallback';
        }
      }
    } else if (provider === 'dashscope' && process.env.DASHSCOPE_API_KEY) {
      try {
        const res = await synthesizeDashScope(text, role, body.voice);
        audioBuffer = res.buffer;
        mimeType = res.mimeType;
        usedProvider = 'dashscope';
        usedVoice = res.voice;
      } catch (err) {
        console.warn('[TTS] DashScope synthesis failed, falling back:', err instanceof Error ? err.message : err);
        // Automatic graceful fallback if 10K free tier runs out or transient timeout occurs
        audioBuffer = await synthesizeGoogleTranslateTts(text, role);
        usedProvider = 'cloud-mp3-fallback';
        usedVoice = 'fallback';
      }
    } else if (provider === 'openai' && process.env.TTS_API_KEY) {
      audioBuffer = await synthesizeOpenAiCompatible(text, role, rate);
    } else if (provider === 'azure' && process.env.AZURE_SPEECH_KEY) {
      try {
        const res = await synthesizeAzure(text, role, rate, body.voice);
        audioBuffer = res.buffer;
        mimeType = res.mimeType;
        usedProvider = 'azure';
        usedVoice = res.voice;
      } catch (err) {
        console.warn('[TTS] Azure Speech failed, falling back:', err instanceof Error ? err.message : err);
        if (process.env.DASHSCOPE_API_KEY) {
          const backup = await synthesizeDashScope(text, role);
          audioBuffer = backup.buffer;
          mimeType = backup.mimeType;
          usedProvider = 'dashscope-fallback';
          usedVoice = backup.voice;
        } else {
          audioBuffer = await synthesizeGoogleTranslateTts(text, role);
          usedProvider = 'cloud-mp3-fallback';
          usedVoice = 'fallback';
        }
      }
    } else if (provider === 'edge') {
      try {
        audioBuffer = await synthesizeGoogleTranslateTts(text, role);
        usedProvider = 'cloud-mp3';
      } catch {
        audioBuffer = await synthesizeEdge(text, role, rate);
        usedProvider = 'edge';
      }
    } else {
      try {
        audioBuffer = await synthesizeGoogleTranslateTts(text, role);
        usedProvider = 'cloud-mp3';
      } catch {
        audioBuffer = await synthesizeEdge(text, role, rate);
        usedProvider = 'edge';
      }
    }

    // Only cache genuine primary TTS output in memory (never cache fallback robotic audio!)
    if (usedProvider !== 'cloud-mp3-fallback') {
      setCached(cacheKey, {
        buffer: audioBuffer,
        mimeType,
        provider: usedProvider,
        voice: usedVoice,
      });
    }

    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Cache-Control':
          usedProvider === 'cloud-mp3-fallback'
            ? 'no-store'
            : 'public, max-age=604800, immutable',
        'X-TTS-Provider': usedProvider,
        'X-TTS-Voice': usedVoice,
      },
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'TTS synthesis unavailable';
    return NextResponse.json(
      { error: 'TTS_FALLBACK_REQUIRED', detail: reason },
      { status: 503 },
    );
  }
}
