export type KaiLocationHint = {
  query: string;
  reply: string;
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s,.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Interprets a partner place description into a search phrase.
 * Never returns coordinates, invented streets, or property facts.
 */
export function interpretLocationAsk(input: string): KaiLocationHint {
  const raw = input.trim();
  if (raw.length < 3) {
    return {
      query: '',
      reply:
        'Escreva a morada, o município, a zona ou o nome do sítio. Eu só organizo o pedido. Não invento coordenadas nem uma morada.',
    };
  }

  const text = normalize(raw);
  const blocked = ['iban', 'nif', 'telefone', 'email', 'senha', 'password', 'proprietario'];
  if (blocked.some((item) => text.includes(item))) {
    return {
      query: '',
      reply:
        'Não uso dados privados de pessoas. Indique só o sítio do imóvel: morada, município, zona ou nome do lugar.',
    };
  }

  return {
    query: raw,
    reply: `Vou pedir ao OpenStreetMap sugestões verificáveis para «${raw}». Escolha uma sugestão ou marque o mapa. Eu não invento latitude, longitude nem a morada.`,
  };
}
