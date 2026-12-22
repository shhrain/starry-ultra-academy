import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: 'stories-of-the-starry-sky',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
}
