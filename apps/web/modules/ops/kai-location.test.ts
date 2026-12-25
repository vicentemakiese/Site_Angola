import { describe, expect, it } from 'vitest';
import { interpretLocationAsk } from './kai-location';

describe('KAI location interpretation', () => {
  it('asks for a place and never invents coordinates', () => {
    const empty = interpretLocationAsk('  ');
    expect(empty.query).toBe('');
    expect(empty.reply.toLowerCase()).toContain('não invento');
    expect(empty.reply).not.toMatch(/-?\d+\.\d+/);
  });

  it('keeps the partner text as the map query', () => {
    const hint = interpretLocationAsk('Talatona, município de Belas');
    expect(hint.query).toBe('Talatona, município de Belas');
    expect(hint.reply).toContain('OpenStreetMap');
    expect(hint.reply).not.toMatch(/-8\.\d+/);
  });

  it('refuses private personal data', () => {
    const hint = interpretLocationAsk('telefone de João');
    expect(hint.query).toBe('');
    expect(hint.reply.toLowerCase()).toContain('privados');
  });
});
