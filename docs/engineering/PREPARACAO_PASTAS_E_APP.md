# Preparação — pastas e aplicativo

Estado: relatório apenas. Nada foi movido. A aplicação não foi criada. O site público não foi publicado a partir deste passo.

Data de referência: 27 de Setembro de 2026.
Branch de trabalho: `cursor/provider-network-accountant-pages`.
Repositório: `EduardoZ121/Site_Angola`.
Endereço público: https://kutekalink.com

O documento de recomendações pede, antes de qualquer mudança de pastas: estrutura actual, problemas, proposta, ficheiros afectados, riscos, dependências, estratégia e forma de voltar atrás. Este ficheiro é esse relatório. Não é autorização para executar.

## 1. Estrutura actual (não alterar)

| Pasta                         | Função real                                                                                   | Pode mover-se agora?                                                      |
| ----------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `apps/web`                    | Plataforma que as pessoas usam                                                                | Não. Os imports e a pré-visualização dependem deste caminho.              |
| `apps/landing` e `apps/admin` | Outras apps do monorepo                                                                       | Não, até se provar que nada as importa.                                   |
| `packages/*`                  | Bibliotecas partilhadas (`ui`, `shared`, `auth`, `config`, `database`, `types`, `validation`) | Não. Mudar o nome parte o build.                                          |
| `supabase/migrations`         | História da base, incluindo 0060, 0061 e 0062                                                 | Não. O nome e a ordem são a história.                                     |
| `prebuilt/web-out`            | Cópia estática que `npm run build` publica                                                    | Não apagar. O deploy não reconstrói o Next; copia esta pasta para `dist`. |
| `legacy`                      | Site antigo                                                                                   | Não apagar neste passo. O fluxo antigo ainda conhece partes deste sítio.  |
| `docs`                        | Documentação                                                                                  | Pode receber documentos novos. Não serve para esconder código.            |

O comando de publicação está em `.github/workflows/deploy.yml`. Só corre em `main`. Faz `npm run build`, que executa `scripts/copy-prebuilt-dist.mjs`, e envia `dist` para o GitHub Pages com o domínio `kutekalink.com`.

## 2. Problemas encontrados

- `main` local e `origin/main` divergiram: 13 commits só no remoto e 256 só no local. Fundir ou publicar `main` agora pode substituir o site ou perder trabalho remoto.
- Esta branch não tinha cópia no GitHub. O trabalho recente só existia na máquina de trabalho.
- `prebuilt/web-out` acumulou 46 pastas antigas de compilação. São peso, não são a plataforma. Apagá-las agora seria limpeza, e a limpeza fica para depois de um deploy de prova.
- O ficheiro `prebuilt/web-out/CNAME` tinha desaparecido da cópia de trabalho. Foi reposto a partir do último commit, com o valor `kutekalink.com`. O script de cópia ignora o CNAME de propósito, porque o fluxo de publicação escreve o domínio. Mesmo assim, o ficheiro não deve sair do repositório.
- Não há segundo código de aplicativo. Criar uma pasta `app-mobile` agora seria outro sistema.

## 3. Proposta (não executada)

Não renomear nem mover as pastas que o build usa. A organização segura é esta guia, mais um índice no README quando o Founder autorizar, sem mudar caminhos.

A aplicação futura é o mesmo `apps/web` no mesmo endereço. Não se cria outra base nem outro repositório. O ícone nas lojas fica para quando existir conta de programador. Até lá, as pessoas entram por https://kutekalink.com.

## 4. O que um aval posterior pode autorizar, em separado

1. Publicar a branch, depois de a rever, sem mexer em `main` enquanto os 13 commits remotos não forem lidos.
2. Escrever o guia de directorias no README. Continua sem mover ficheiros.
3. Mais tarde, e só com contas das lojas, preparar o ícone a partir deste site. Continua sem segundo sistema.

O que este relatório não autoriza: mover `apps`, `packages`, `supabase`, `prebuilt` ou `legacy`; apagar as 46 compilações antigas; abrir a Play Store ou a App Store; fazer deploy de `main`.

## 5. Como voltar atrás

O ponto de regresso é o commit de checkpoint nesta branch, anterior a qualquer movimento de pastas. Se uma experiência futura partir um import, volta-se a esse commit. Não se recupera com uma pasta nova ao lado.

O domínio público não muda enquanto `main` não for publicado. A base remota já tem as migrações 0061 e 0062. Voltar o código atrás não apaga essas tabelas. Isso é seguro: a categoria de empresa e a equipa do supervisor ficam na base mesmo que o ecrã antigo volte.

## 6. Aplicativo — o que já existe e o que falta

Já existe e não deve ser refeito:

- Nome Kuteka e endereço https://kutekalink.com
- Privacidade em https://kutekalink.com/privacidade
- Contacto contacto@kutekalink.com
- O mesmo código e a mesma base

Ainda falta, e por isso a aplicação de loja não está pronta para ser criada:

- Conta Google Play (25 dólares, uma vez) e, se for iPhone, conta Apple (99 dólares por ano)
- Decisão explícita de publicar nas lojas
- Não existe manifesto de instalação nem projecto de loja. Não foi criado neste passo, de propósito
