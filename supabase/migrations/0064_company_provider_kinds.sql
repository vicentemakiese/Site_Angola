-- Recuperado da branch origin/cursor/provider-network-accountant-pages (0061_company_provider_kinds.sql).
-- Renumerado para nao colidir com 0052-0054 de Dezembro. Nao aplicar remotamente nesta auditoria.
-- Empresas da casa: agência, banco, condomínio e construção.
alter table public.service_providers drop constraint if exists service_providers_category_check;
alter table public.service_providers
  add constraint service_providers_category_check
  check (category in (
    'cleaning', 'moving', 'painting', 'plumbing', 'electricity',
    'gardening', 'security', 'renovation', 'internet', 'insurance', 'other',
    'agency', 'bank', 'condo', 'construction'
  ));
