import { createServerSupabaseClient } from '@/lib/supabase/server';

export default async function OverviewPage() {
  const supabase = await createServerSupabaseClient();

  const [totalRes, openRes, unassignedRes, resolvedRes] = await Promise.all([
    supabase.from('conversations').select('id', { count: 'exact', head: true }),
    supabase.from('conversations').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    supabase.from('conversations').select('id', { count: 'exact', head: true }).is('assignee_id', null),
    supabase.from('conversations').select('id', { count: 'exact', head: true }).eq('status', 'resolved'),
  ]);

  const stats = [
    { label: 'Conversations totales', value: totalRes.count ?? 0 },
    { label: 'Ouvertes', value: openRes.count ?? 0 },
    { label: 'Non attribuées', value: unassignedRes.count ?? 0 },
    { label: 'Résolues', value: resolvedRes.count ?? 0 },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-6xl">
      <header className="mb-6">
        <h1 className="text-xl font-semibold text-slate-900">Vue d’ensemble</h1>
        <p className="text-sm text-slate-500">Indicateurs temps réel isolés par organisation (RLS Supabase).</p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-surface-border bg-white p-4">
            <p className="text-xs font-medium text-slate-500">{s.label}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{s.value}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 rounded-lg border border-surface-border bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Activité récente</h2>
        <p className="mt-2 text-sm text-slate-500">
          Aucune conversation synchronisée pour le moment. Connectez WhatsApp, Instagram, Messenger, Email ou le widget web en Phase 3.
        </p>
      </section>
    </div>
  );
}
