import type { ExperienceMode } from '@/modules/shell/role-experience';

export type KaiAnswer = {
  reply: string;
  href: string;
  label: string;
};

const MEMORY_KEY = 'kuteka.kai.lastAsk';
const WORKER_KEY = 'kuteka.kai.worker';

type Route = {
  keys: string[];
  href: (mode: ExperienceMode) => string;
  label: string;
  reply: string;
};

const ROUTES: Route[] = [
  {
    keys: ['visita', 'visitar'],
    href: (mode) =>
      mode === 'certified_agent'
        ? '/app/agente#visitas'
        : mode === 'patrimonial_partner' || mode === 'client_partner'
          ? '/app/patrimonios'
          : '/app/habitacao?vista=visitas',
    label: 'Abrir visitas',
    reply:
      'Os pedidos de visita estão em Habitação. Se for agente, o mesmo assunto está no seu cockpit.',
  },
  {
    keys: ['reembolso', 'devolver', 'estorno'],
    href: () => '/app/financeiro',
    label: 'Abrir reembolsos',
    reply: 'O reembolso trata-se no financeiro, não numa página vazia.',
  },
  {
    keys: ['prestador', 'empresa', 'serviço', 'servico', 'agencia', 'banco', 'imobiliari'],
    href: (mode) =>
      mode === 'service_provider' ? '/app/servicos/area' : '/app/servicos/tornar-se',
    label: 'Registar prestador',
    reply:
      'Empresa, agência imobiliária, banco, condomínio, construção e ofícios da casa registam-se no mesmo pedido. Fica pendente até aprovação. Não publico a ficha daqui.',
  },
  {
    keys: ['avaliar', 'avaliação', 'avaliacao', 'reputação', 'reputacao'],
    href: () => '/app/confianca',
    label: 'Abrir avaliações',
    reply:
      'A avaliação abre depois de um contrato concluído. As demonstrações não contam como reputação.',
  },
  {
    keys: ['localizacao', 'localização', 'morada', 'mapa', 'coordenada'],
    href: (mode) =>
      mode === 'patrimonial_partner' || mode === 'client_partner' || mode === 'founder'
        ? '/app/patrimonios/novo'
        : '/app/habitacao/explorar',
    label: 'Abrir localização',
    reply:
      'A localização confirma-se no formulário do património. Eu interpreto o sítio e o OpenStreetMap sugere. Não invento coordenadas.',
  },
  {
    keys: ['imóvel', 'imovel', 'casa', 'publicar', 'anúncio', 'anuncio'],
    href: (mode) =>
      mode === 'patrimonial_partner' || mode === 'client_partner' || mode === 'founder'
        ? '/app/patrimonios/novo'
        : '/app/habitacao/explorar',
    label: 'Ir para casas',
    reply:
      'Quem tem património regista o imóvel, mesmo que ainda não esteja livre. Quem procura, explora.',
  },
  {
    keys: ['contrato'],
    href: () => '/app/contratos',
    label: 'Abrir contratos',
    reply: 'Os contratos estão no seu hub. Não crio um contrato daqui.',
  },
  {
    keys: ['mensagem', 'chat', 'conversa'],
    href: () => '/app/mensagens',
    label: 'Abrir mensagens',
    reply: 'As conversas da Kuteka estão na caixa de mensagens.',
  },
  {
    keys: ['pagamento', 'cobrança', 'cobranca', 'renda', 'factura', 'fatura'],
    href: () => '/app/financeiro',
    label: 'Abrir financeiro',
    reply: 'A cobrança só anda se estiver aberta nas definições. O caminho é o financeiro.',
  },
  {
    keys: ['contabilista', 'fecho'],
    href: () => '/app/contabilista',
    label: 'Abrir contabilista',
    reply: 'O contabilista lê e prepara o fecho. Não movimenta dinheiro.',
  },
  {
    keys: ['escala', 'cargo', 'deleg'],
    href: () => '/app/admin#escalacoes',
    label: 'Abrir escalações',
    reply: 'Quem foi escalado aceita ou recusa no painel de administração.',
  },
];

const PRIORITIES: Record<ExperienceMode, [KaiAnswer, KaiAnswer]> = {
  founder: [
    {
      reply: 'Primeira: ver o que está parado e quem pode continuar sem si.',
      href: '/app/processos',
      label: 'Abrir a primeira',
    },
    {
      reply:
        'Segunda: confirmar o que está aberto ou fechado na plataforma. A cobrança só anda se a ligar.',
      href: '/app/fundador?tab=operacao',
      label: 'Abrir a segunda',
    },
  ],
  super_administrator: [
    {
      reply: 'Primeira: tratar escalações abertas. Aceitar ou recusar não apaga o rasto.',
      href: '/app/admin#escalacoes',
      label: 'Abrir a primeira',
    },
    {
      reply: 'Segunda: ler a fila de publicação e as pessoas. Não mexe em dinheiro daqui.',
      href: '/app/admin',
      label: 'Abrir a segunda',
    },
  ],
  administrator: [
    {
      reply: 'Primeira: escalações que esperam o seu cargo.',
      href: '/app/admin#escalacoes',
      label: 'Abrir a primeira',
    },
    {
      reply: 'Segunda: fila de trabalho e utilizadores. Parceiro só conta com casa publicada.',
      href: '/app/admin/utilizadores',
      label: 'Abrir a segunda',
    },
  ],
  supervisor: [
    {
      reply: 'Primeira: o que o dia tem parado. Escala, não decide no lugar do administrador.',
      href: '/app/admin#escalacoes',
      label: 'Abrir a primeira',
    },
    {
      reply: 'Segunda: confiança pendente. Não aprova o definitivo.',
      href: '/app/confianca/revisao',
      label: 'Abrir a segunda',
    },
  ],
  accountant: [
    {
      reply: 'Primeira: ler o financeiro e preparar o fecho. Não movimenta dinheiro.',
      href: '/app/contabilista',
      label: 'Abrir a primeira',
    },
    {
      reply: 'Segunda: documentos à espera do parecer.',
      href: '/app/aprovacoes',
      label: 'Abrir a segunda',
    },
  ],
  certified_agent: [
    {
      reply: 'Primeira: pedidos de visita por aceitar.',
      href: '/app/agente#visitas',
      label: 'Abrir a primeira',
    },
    {
      reply: 'Segunda: imóveis que já lhe estão atribuídos.',
      href: '/app/agente',
      label: 'Abrir a segunda',
    },
  ],
  service_provider: [
    {
      reply: 'Primeira: pedidos de serviço na sua área.',
      href: '/app/servicos/area',
      label: 'Abrir a primeira',
    },
    {
      reply: 'Segunda: mensagens com quem pediu o serviço.',
      href: '/app/mensagens',
      label: 'Abrir a segunda',
    },
  ],
  patrimonial_partner: [
    {
      reply: 'Primeira: casas em seu nome. Sem casa publicada, ainda não conta como parceiro.',
      href: '/app/patrimonios',
      label: 'Abrir a primeira',
    },
    {
      reply: 'Segunda: interesses e visitas sobre essas casas.',
      href: '/app/mensagens',
      label: 'Abrir a segunda',
    },
  ],
  client_partner: [
    {
      reply: 'Primeira: a casa que procura ou a casa que publicou.',
      href: '/app/habitacao',
      label: 'Abrir a primeira',
    },
    {
      reply: 'Segunda: mensagens desse processo.',
      href: '/app/mensagens',
      label: 'Abrir a segunda',
    },
  ],
  client: [
    {
      reply: 'Primeira: o pedido de visita, se já escolheu um dia.',
      href: '/app/habitacao?vista=visitas',
      label: 'Abrir a primeira',
    },
    {
      reply: 'Segunda: continuar a procura, se ainda não há visita.',
      href: '/app/habitacao/explorar',
      label: 'Abrir a segunda',
    },
  ],
};

function priorityAnswer(mode: ExperienceMode, text: string): KaiAnswer {
  const pair = PRIORITIES[mode] ?? PRIORITIES.client;
  const second = text.includes('segunda') || text.includes('2');
  const chosen = second ? pair[1] : pair[0];
  const founderNote =
    mode === 'founder' ? ' Founder e Co-Founder usam a mesma ordem. Não há uma lista à parte.' : '';
  return {
    reply: `${pair[0].reply} ${pair[1].reply}${founderNote} Não invento uma terceira tarefa.`,
    href: chosen.href,
    label: chosen.label,
  };
}

function isPrivateAsk(text: string): boolean {
  const blocked = [
    'quem tem casa',
    'quem tem o imovel',
    'de quem e a casa',
    'de quem e o imovel',
    'proprietario de',
    'lista de donos',
    'quem e o dono',
    'quanto ganha',
    'ganha quanto',
    'quanto recebe',
    'salario',
    'rendimento de',
    'comissao de',
    'lucro de',
    'iban',
    'nif de',
    'telefone de',
    'email de',
    'morada de',
    'endereco de',
    'senha',
    'password',
    'token',
  ];
  return blocked.some((item) => text.includes(item));
}

function privateRefusal(): KaiAnswer {
  return {
    reply:
      'Não digo quem tem casa, quanto alguém ganha, nem dados de pessoas ou da empresa. Isso não é público. Posso explicar a Kuteka, o registo de uma empresa e o caminho de um processo.',
    href: '/app',
    label: 'Ficar na entrada',
  };
}
function asksWhatKutekaIs(text: string): boolean {
  const about = text.includes('kuteka') || text.includes('plataforma');
  const ask =
    text.includes('que e') ||
    text.includes('explica') ||
    text.includes('quem e') ||
    text.includes('para que') ||
    text.includes('o que faz');
  return about && ask;
}

function asksPriority(text: string): boolean {
  return (
    text.includes('prior') ||
    text.includes('tarefa') ||
    text.includes('primeira') ||
    text.includes('segunda') ||
    text.includes('o que faco') ||
    text.includes('que devo')
  );
}
function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function answerKai(question: string, mode: ExperienceMode): KaiAnswer {
  const text = normalize(question);
  if (isPrivateAsk(text)) return privateRefusal();
  if (asksPriority(text)) return priorityAnswer(mode, text);
  if (text.includes('atualiza') || text.includes('novidade') || text.includes('o que mudou')) {
    return {
      reply:
        'O que está activo: empresa e agência registam-se e esperam aprovação; parceiro só conta com casa publicada; a visita tem dia e a hora combina-se por mensagem; a cobrança só anda se for aberta no painel; eu oriento e não decido. Não leio dados privados.',
      href: '/app/fundador?tab=operacao',
      label: 'Ver a abertura',
    };
  }
  if (asksWhatKutekaIs(text)) {
    return {
      reply:
        'A Kuteka é a plataforma de património, confiança e habitação. Uma pessoa procura casa ou publica a sua, pede visita, segue o contrato e avalia quando o contrato termina. Parceiro é quem já publicou uma casa em seu nome. Empresa, agência, banco e ofícios da casa registam-se e esperam aprovação. A equipa trata governação. Eu oriento e sugiro. Não decido, não revelo dados privados e não mexo em dinheiro.',
      href: '/app',
      label: 'Ir à entrada',
    };
  }
  if (text.includes('desempenho')) {
    const worker = recallWorkerPerformance();
    if (worker) {
      return {
        reply: worker.reply,
        href: '/app/admin/utilizadores',
        label: 'Voltar à pessoa',
      };
    }
    return {
      reply:
        'Abra Pessoas, toque no trabalhador e volte a perguntar o desempenho. Eu leio imóveis, visitas e escalações visíveis. Não invento uma nota.',
      href: '/app/admin/utilizadores',
      label: 'Abrir pessoas',
    };
  }
  const hit = ROUTES.find((route) => route.keys.some((key) => text.includes(normalize(key))));
  if (!hit) {
    return {
      reply:
        'Dentro da Kuteka eu levo-o ao sítio certo. Pode perguntar o que é a Kuteka, ou dizer visita, casa, prestador, contrato, avaliação, mensagem, reembolso ou desempenho.',
      href: '/app',
      label: 'Ficar na entrada',
    };
  }
  return {
    reply: hit.reply,
    href: hit.href(mode),
    label: hit.label,
  };
}

export function rememberWorkerPerformance(input: { name: string; reply: string }): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(
    WORKER_KEY,
    JSON.stringify({ name: input.name.slice(0, 80), reply: input.reply.slice(0, 700) }),
  );
}

export function recallWorkerPerformance(): { name: string; reply: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(WORKER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { name?: string; reply?: string };
    if (!parsed.name || !parsed.reply) return null;
    return { name: parsed.name, reply: parsed.reply };
  } catch {
    return null;
  }
}

export function rememberKaiAsk(question: string, answer: KaiAnswer): void {
  if (typeof window === 'undefined') return;
  const payload = {
    question: question.trim().slice(0, 180),
    ...answer,
    at: new Date().toISOString(),
  };
  window.localStorage.setItem(MEMORY_KEY, JSON.stringify(payload));
}

export function recallKaiAsk(): (KaiAnswer & { question: string }) | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MEMORY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      question?: string;
      reply?: string;
      href?: string;
      label?: string;
    };
    if (!parsed.question || !parsed.reply || !parsed.href || !parsed.label) return null;
    return {
      question: parsed.question,
      reply: parsed.reply,
      href: parsed.href,
      label: parsed.label,
    };
  } catch {
    return null;
  }
}
