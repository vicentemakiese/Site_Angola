-- Recuperado da branch origin/cursor/provider-network-accountant-pages (0060_growth_without_rewrite.sql).
-- Renumerado para nao colidir com 0052-0054 de Dezembro. Nao aplicar remotamente nesta auditoria.
-- Crescimento sem reescrever a aplicação.
-- Não cria disco e não põe um tecto de contas.
-- O feed passa a procurar pela data e pelo id, e estes índices mantêm isso rápido.

create index if not exists properties_public_feed_idx
  on public.properties (created_at desc, id desc)
  where deleted_at is null and status = 'active' and is_demo = false;

create index if not exists properties_future_feed_idx
  on public.properties (expected_available_on asc, id asc)
  where deleted_at is null and is_demo = false and expected_available_on is not null;

create index if not exists property_interests_feed_idx
  on public.property_interests (created_at desc, id desc);

create index if not exists profiles_created_feed_idx
  on public.profiles (created_at desc)
  where deleted_at is null;
