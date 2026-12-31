# PWA e requisitos para lojas

A Kuteka continua a ser a aplicação Next.js existente. Não há app nativa paralela.

## Instalação agora

| Plataforma       | Como instalar                                     | Estado local                                                             |
| ---------------- | ------------------------------------------------- | ------------------------------------------------------------------------ |
| Android (Chrome) | Manifest + service worker + `beforeinstallprompt` | Manifest, ícones e worker servidos. Instalação nativa só no dispositivo. |
| iPhone (Safari)  | Partilhar → Adicionar ao ecrã principal           | `apple-touch-icon` 180, título Kuteka, `apple-mobile-web-app-capable`    |

O service worker guarda só estáticos e `offline.html`. Auth, API e Supabase não entram em cache. Navegação é network-first.

Push não está activo: não há chaves VAPID.

## Google Play

Quando houver autorização para loja, o caminho é Trusted Web Activity sobre `https://kutekalink.com`, sem duplicar a aplicação.

Preparar: ícone 512 maskable, screenshots de telefone, política de privacidade (`/privacidade`), classificação de conteúdo, e conta Play Console. Não publicar enquanto a PWA de produção não estiver no domínio oficial.

## Apple App Store

A App Store não aceita uma PWA por si. Uma publicação futura exige wrapper nativo (por exemplo WKWebView) sobre o mesmo site, com conta Apple Developer, ícones, screenshots e a mesma política de privacidade. Não criar esse wrapper nesta fase.
