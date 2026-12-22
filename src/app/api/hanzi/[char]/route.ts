import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';

export const runtime = 'nodejs';

const SINGLE_CJK_CHAR = /^[\u4E00-\u9FFF]$/;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ char: string }> },
) {
  const { char: rawParam } = await context.params;
  const char = decodeURIComponent(rawParam).trim();

  if (!SINGLE_CJK_CHAR.test(char)) {
    return NextResponse.json({ error: 'Invalid Chinese character' }, { status: 400 });
  }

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
