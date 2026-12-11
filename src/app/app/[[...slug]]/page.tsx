import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import ErpShell from '@/components/erp/ErpShell';

export const dynamic = 'force-dynamic';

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
  const route = slug && slug.length > 0 ? slug.join('/') : 'dashboard';
  return <ErpShell initialRoute={route} />;
}
