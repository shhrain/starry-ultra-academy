import { describe, expect, it } from 'vitest';
import { ULTRAMAN_ENCYCLOPEDIA } from '@/data/ultramanEncyclopedia';
import { getMoveTheme } from '../moveThemes';

describe('Ultraman & Kaiju signature move archetypes', () => {
  it('assigns a unique bespoke visual archetype to every single one of the 16 characters', () => {
    const archetypes = ULTRAMAN_ENCYCLOPEDIA.map((e) => getMoveTheme(e).archetype);
    const unique = new Set(archetypes);
    expect(ULTRAMAN_ENCYCLOPEDIA.length).toBe(16);
    expect(unique.size).toBe(ULTRAMAN_ENCYCLOPEDIA.length);
  });

  it('gives all 5 homepage partner Ultramen completely different visual archetypes', () => {
    const partners = ['tiga', 'zero', 'z', 'taro', 'blazar'];
    const archetypes = partners.map((id) => {
      const entry = ULTRAMAN_ENCYCLOPEDIA.find((e) => e.id === id)!;
      return getMoveTheme(entry).archetype;
    });
    expect(new Set(archetypes).size).toBe(5);
  });
});
