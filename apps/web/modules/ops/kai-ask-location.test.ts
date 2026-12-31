import { describe, expect, it } from 'vitest';
import { answerKai } from './kai-ask';

describe('KAI location answers', () => {
  it('sends a partner to the property form without inventing coordinates', () => {
    const answer = answerKai('Como confirmo a localização no mapa?', 'patrimonial_partner');
    expect(answer.href).toBe('/app/patrimonios/novo');
    expect(answer.reply).toContain('OpenStreetMap');
    expect(answer.reply).not.toMatch(/-?\d+\.\d+/);
  });
});
