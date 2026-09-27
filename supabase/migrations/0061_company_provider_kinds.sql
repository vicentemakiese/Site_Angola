-- Empresas da casa: agência, banco, condomínio e construção.
alter table public.service_providers drop constraint if exists service_providers_category_check;
alter table public.service_providers
  add constraint service_providers_category_check
  check (category in (
    'cleaning', 'moving', 'painting', 'plumbing', 'electricity',
    'gardening', 'security', 'renovation', 'internet', 'insurance', 'other',
    'agency', 'bank', 'condo', 'construction'
  ));
