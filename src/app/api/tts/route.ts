import { NextRequest, NextResponse } from 'next/server';
import { Communicate } from 'edge-tts-universal';
import type { VoiceRole } from '@/types/curriculum';

export const runtime = 'nodejs';

interface TtsRequestBody {
  text?: string;
  voiceRole?: VoiceRole;
  rate?: number; // 0.7 .. 1.3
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
  hero: process.env.DASHSCOPE_VOICE_HERO || 'Ethan',
  guide: process.env.DASHSCOPE_VOICE_GUIDE || 'Cherry',
  english: process.env.DASHSCOPE_VOICE_ENGLISH || 'Serena',
};

function sanitizeText(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 360);
}

function toEdgeRate(rate: number): string {
  const clamped = Math.max(0.7, Math.min(1.3, rate));
  const pct = Math.round((clamped - 1) * 100);
  return pct >= 0 ? `+${pct}%` : `${pct}%`;
}

const EDGE_TIMEOUT_MS = 3200;
const CIRCUIT_COOLDOWN_MS = 60_000;
let edgeCircuitOpenUntil = 0;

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

async function synthesizeEdge(text: string, role: VoiceRole, rate: number): Promise<Buffer> {
  if (Date.now() < edgeCircuitOpenUntil) {
    throw new Error('Edge TTS circuit open; using client browser fallback');
  }

  const preset = EDGE_VOICES[role] ?? EDGE_VOICES.guide;
  const run = async (): Promise<Buffer> => {
    const communicate = new Communicate(text, {
      voice: preset.voice,
      rate: toEdgeRate(rate),
      pitch: preset.defaultPitch,
      connectionTimeout: EDGE_TIMEOUT_MS - 400,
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

async function synthesizeDashScope(
  text: string,
  role: VoiceRole,
): Promise<{ buffer: Buffer; mimeType: string }> {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  if (!apiKey) {
    throw new Error('DASHSCOPE_API_KEY is not configured');
  }
  const model = process.env.DASHSCOPE_TTS_MODEL || 'qwen3-tts-flash';
  const voice = DASHSCOPE_VOICES[role] ?? DASHSCOPE_VOICES.guide;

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
        input: {
          text,
          voice,
        },
      }),
      signal: AbortSignal.timeout(10000),
    },
  );

  if (!res.ok) {
    throw new Error(`DashScope TTS HTTP ${res.status}`);
  }

  const json = (await res.json()) as {
    output?: { audio?: { url?: string; data?: string } };
  };

  if (json.output?.audio?.data) {
    return {
      buffer: Buffer.from(json.output.audio.data, 'base64'),
      mimeType: 'audio/wav',
    };
  }

  if (json.output?.audio?.url) {
    const audioRes = await fetch(json.output.audio.url, { signal: AbortSignal.timeout(10000) });
    if (!audioRes.ok) {
      throw new Error(`DashScope audio fetch failed: ${audioRes.status}`);
    }
    const arr = await audioRes.arrayBuffer();
    return {
      buffer: Buffer.from(arr),
      mimeType: audioRes.headers.get('content-type') || 'audio/wav',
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
  if (!apiKey) {
    throw new Error('TTS_API_KEY is not configured');
  }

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
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error(`OpenAI-compatible TTS HTTP ${res.status}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function synthesizeAzure(text: string, role: VoiceRole, rate: number): Promise<Buffer> {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION || 'eastasia';
  if (!key) {
    throw new Error('AZURE_SPEECH_KEY is not configured');
  }
  const preset = EDGE_VOICES[role] ?? EDGE_VOICES.guide;
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const ssml = `<speak version='1.0' xml:lang='${role === 'english' ? 'en-US' : 'zh-CN'}'><voice name='${preset.voice}'><prosody rate='${toEdgeRate(rate)}'>${escaped}</prosody></voice></speak>`;

  const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': key,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
    },
    body: ssml,
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error(`Azure Speech HTTP ${res.status}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TtsRequestBody;
    const text = sanitizeText(body.text ?? '');
    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    const role: VoiceRole =
      body.voiceRole === 'hero' || body.voiceRole === 'english' ? body.voiceRole : 'guide';
    const rate = typeof body.rate === 'number' && Number.isFinite(body.rate) ? body.rate : 0.95;
    const provider = (process.env.TTS_PROVIDER || 'edge').toLowerCase();

    let audioBuffer: Buffer;
    let mimeType = 'audio/mpeg';

    if (provider === 'dashscope' && process.env.DASHSCOPE_API_KEY) {
      const res = await synthesizeDashScope(text, role);
      audioBuffer = res.buffer;
      mimeType = res.mimeType;
    } else if (provider === 'openai' && process.env.TTS_API_KEY) {
      audioBuffer = await synthesizeOpenAiCompatible(text, role, rate);
    } else if (provider === 'azure' && process.env.AZURE_SPEECH_KEY) {
      audioBuffer = await synthesizeAzure(text, role, rate);
    } else {
      audioBuffer = await synthesizeEdge(text, role, rate);
    }

    return new NextResponse(new Uint8Array(audioBuffer), {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Cache-Control': 'public, max-age=604800, immutable',
        'X-TTS-Provider': provider,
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
