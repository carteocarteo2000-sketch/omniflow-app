import { createServerSupabaseClient } from '@/lib/supabase/server';

export default async function InboxPage() {
  const supabase = await createServerSupabaseClient();
  const { data: conversations } = await supabase
    .from('conversations')
    .select('id, status, last_message_preview, last_message_at, unread_count')
    .order('last_message_at', { ascending: false })
    .limit(50);

  return (
    <div className="grid h-screen grid-cols-1 lg:grid-cols-[300px_1fr_280px] bg-white">
      <section className="border-r border-surface-border flex flex-col">
        <div className="h-14 px-4 flex items-center justify-between border-b border-surface-border">
          <h1 className="text-sm font-semibold text-slate-900">Boîte unifiée</h1>
          <span className="text-xs text-slate-500">{conversations?.length ?? 0}</span>
        </div>
        <div className="p-3 text-xs text-slate-500 border-b border-surface-border flex gap-2">
          <span className="px-2 py-1 rounded bg-slate-100 text-slate-900 font-medium">Toutes</span>
          <span className="px-2 py-1 rounded hover:bg-slate-50">Ouvertes</span>
          <span className="px-2 py-1 rounded hover:bg-slate-50">Non assignées</span>
        </div>
        <div className="flex-1 overflow-y-auto p-4 text-sm text-slate-500">
          {conversations && conversations.length > 0 ? (
            <ul className="space-y-2">
              {conversations.map((c) => (
                <li key={c.id} className="rounded-md border border-surface-border p-3">
                  <p className="font-medium text-slate-900 truncate">{c.last_message_preview ?? 'Nouvelle conversation'}</p>
                  <p className="text-xs text-slate-500 mt-1">{c.status}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p>Aucune conversation pour cette organisation.</p>
          )}
        </div>
      </section>

      <section className="border-r border-surface-border flex flex-col bg-surface-muted/40">
        <div className="h-14 px-4 flex items-center border-b border-surface-border bg-white">
          <p className="text-sm font-medium text-slate-500">Sélectionnez une conversation</p>
        </div>
        <div className="flex-1 flex items-center justify-center p-6 text-sm text-slate-400">
          Le fil de discussion, les notes internes et l’éditeur de réponse s’afficheront ici (Phase 2).
        </div>
      </section>

      <aside className="hidden lg:flex flex-col bg-white">
        <div className="h-14 px-4 flex items-center border-b border-surface-border">
          <p className="text-sm font-semibold text-slate-900">Profil client</p>
        </div>
        <div className="p-4 text-xs text-slate-500">
          Coordonnées, canaux connectés, attributs personnalisés et notes internes.
        </div>
      </aside>
    </div>
  );
}
