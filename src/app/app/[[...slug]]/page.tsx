import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import ErpShell from '@/components/erp/ErpShell';

export const dynamic = 'force-dynamic';

const KNOWN_TOP_ROUTES = new Set([
  'dashboard', 'cms', 'superadmin', 'branches', 'centers', 'members', 'savings',
  'loans', 'collections', 'dps', 'fdr', 'shares', 'investments', 'insurance',
  'expenses', 'bank', 'external_loans', 'reports', 'staff', 'sms', 'store',
  'office', 'settings', 'billing', 'support',
]);

export default async function AppCatchAllPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }
  const { slug } = await params;
  if (!slug || slug.length === 0) {
    redirect(`/app/${user.tenant_slug}/dashboard`);
  }

  // If URL is /app/dashboard or /app/cms (no tenant prefix), redirect cleanly to /app/[tenant_slug]/...
  if (KNOWN_TOP_ROUTES.has(slug[0])) {
    redirect(`/app/${user.tenant_slug}/${slug.join('/')}`);
  }

  // Otherwise slug[0] is the tenant slug (e.g. "shapla", "padma") and slug.slice(1) is the module route!
  const tenantSlugInUrl = slug[0];
  const innerRoute = slug.length > 1 ? slug.slice(1).join('/') : 'dashboard';

  if (tenantSlugInUrl !== user.tenant_slug && !user.is_platform_admin) {
    redirect(`/app/${user.tenant_slug}/${innerRoute}`);
  }

  return <ErpShell initialRoute={innerRoute} tenantSlug={user.tenant_slug} />;
}
