import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';
import bundledHanziStrokes from '@/data/hanziStrokes.json';

export const runtime = 'nodejs';

const SINGLE_CJK_CHAR = /^[\u4E00-\u9FFF]$/;
const STROKES_MAP = bundledHanziStrokes as Record<string, unknown>;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ char: string }> },
) {
  const { char: rawParam } = await context.params;
  const char = decodeURIComponent(rawParam).trim();

  if (!SINGLE_CJK_CHAR.test(char)) {
    return NextResponse.json({ error: 'Invalid Chinese character' }, { status: 400 });
  }

  // 1. Fast zero-IO lookup from bundled curriculum stroke data (works everywhere including Vercel Serverless)
  if (STROKES_MAP[char]) {
    return NextResponse.json(STROKES_MAP[char], {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=2592000, immutable',
      },
    });
  }

  // 2. Fallback to local node_modules/hanzi-writer-data for additional characters
  try {
    const filePath = path.join(process.cwd(), 'node_modules', 'hanzi-writer-data', `${char}.json`);
    const content = await fs.readFile(filePath, 'utf-8');
    return new NextResponse(content, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=2592000, immutable',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Stroke data not found' }, { status: 404 });
  }
}
