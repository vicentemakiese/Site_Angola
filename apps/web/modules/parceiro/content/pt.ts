export const parceiroCopyPt = {
  title: 'Área do Parceiro',
  subtitle:
    'Atalhos para patrimónios, activação, planos e contratos. Os módulos existentes permanecem a fonte de verdade.',
  patrimonios: 'Os meus patrimónios',
  patrimoniosHint: 'Inventário, fichas e estado de publicação.',
  ativar: 'Activar património',
  ativarHint: 'Registar um novo imóvel, hotel, motel, alojamento ou condomínio.',
  planos: 'Planos Parceiro',
  planosHint: 'Ofertas e condições comerciais já publicadas.',
  contratos: 'Contratos',
  contratosHint: 'Minutas e formalizações ligadas aos seus patrimónios.',
  forbidden: 'Esta área exige a permissão properties.manage.',
} as const;

type DeepStringify<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepStringify<T[K]>;
};

export type ParceiroCopy = DeepStringify<typeof parceiroCopyPt>;
