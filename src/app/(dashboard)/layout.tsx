import { Sidebar } from '@/components/layout/Sidebar';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabaseClient();
  const { data: orgs } = await supabase
    .from('organizations')
    .select('name')
    .limit(1);

  const orgName = orgs?.[0]?.name ?? 'Mon organisation';

  return (
    <div className="flex min-h-screen bg-surface-muted">
      <Sidebar orgName={orgName} />
      <main className="flex-1 min-w-0 overflow-y-auto">{children}</main>
    </div>
  );
}
