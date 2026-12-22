import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ULTRAMAN_ENCYCLOPEDIA } from '@/data/ultramanEncyclopedia';
import { CHARACTER_AUDIO_SPECS, COLOR_TIMER_SFX_URL } from '../characterVoiceBank';

describe('Built-in Ultraman & Kaiju static voice bank', () => {
  const publicDir = path.resolve(process.cwd(), 'public');

  it('provides a unique battle line and existing static audio file for all 16 characters', () => {
    const lines = new Set<string>();
    for (const entry of ULTRAMAN_ENCYCLOPEDIA) {
      const spec = CHARACTER_AUDIO_SPECS[entry.id];
      expect(spec, `Missing audio spec for ${entry.id}`).toBeDefined();
      expect(spec.battleLine.length).toBeGreaterThan(6);
      lines.add(spec.battleLine);

      const voicePath = path.join(publicDir, spec.voiceUrl.replace(/^\//, ''));
      expect(fs.existsSync(voicePath), `Missing static file ${voicePath}`).toBe(true);
      const buf = fs.readFileSync(voicePath);
      expect(buf.length).toBeGreaterThan(50_000);
      // Verify RFC WAV header RIFF/data chunk sizes are exact (never 0x7FFFFFFF streaming placeholder!)
      const riffSize = buf.readUInt32LE(4);
      expect(riffSize).toBe(buf.length - 8);
      const dataIdx = buf.indexOf(Buffer.from('data'));
      expect(dataIdx).toBeGreaterThan(0);
      expect(buf.readUInt32LE(dataIdx + 4)).toBe(buf.length - (dataIdx + 8));
      expect(spec.voiceDurationMs).toBeGreaterThanOrEqual(3500);

      if (spec.tokusatsuSfxUrl) {
        const sfxPath = path.join(publicDir, spec.tokusatsuSfxUrl.replace(/^\//, ''));
        expect(fs.existsSync(sfxPath), `Missing tokusatsu SFX ${sfxPath}`).toBe(true);
        expect(fs.statSync(sfxPath).size).toBeGreaterThan(10_000);
      }
    }
    expect(lines.size).toBe(ULTRAMAN_ENCYCLOPEDIA.length);
  });

  it('bundles the authentic Color Timer SFX file', () => {
    const timerPath = path.join(publicDir, COLOR_TIMER_SFX_URL.replace(/^\//, ''));
    expect(fs.existsSync(timerPath)).toBe(true);
    expect(fs.statSync(timerPath).size).toBeGreaterThan(30_000);
  });
});
