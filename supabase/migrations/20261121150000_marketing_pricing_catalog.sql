-- Public marketing pricing snapshot. Browser roles remain blocked from this
-- privileged configuration; checkout and invoices must continue to read their
-- authoritative server-side prices from this record.
alter table public.pricing_configuration
  add column if not exists marketing_plans jsonb not null default '{}'::jsonb,
  add column if not exists performance_partnership jsonb not null default '{}'::jsonb;

update public.pricing_configuration
set marketing_plans = jsonb_build_object(
  'currency', 'ZAR',
  'starter', jsonb_build_object('monthly_minor', 199900, 'ad_min_minor', 150000, 'ad_recommended_minor', 300000, 'ad_max_minor', 300000, 'website_setup_minor', 249900, 'website_required', false, 'minimum_months', 3, 'videos', 3, 'campaigns', 1),
  'growth', jsonb_build_object('monthly_minor', 399900, 'ad_min_minor', 300000, 'ad_recommended_minor', 500000, 'ad_max_minor', 750000, 'website_setup_minor', 349900, 'website_required', false, 'minimum_months', 3, 'videos', 6, 'campaigns', 2),
  'premium', jsonb_build_object('monthly_minor', 749900, 'ad_min_minor', 750000, 'ad_recommended_minor', 1000000, 'ad_max_minor', 2000000, 'website_setup_minor', 499900, 'website_required', true, 'minimum_months', 3, 'videos', 12, 'campaigns', 3)
),
performance_partnership = jsonb_build_object('currency', 'ZAR', 'monthly_minor', 119900, 'commission_per_sale_minor', 100000, 'minimum_months', 3, 'videos', 2, 'campaigns', 1),
updated_at = now()
where singleton;
