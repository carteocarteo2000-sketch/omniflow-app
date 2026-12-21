'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signErr } = await supabase.auth.signInWithPassword({ email, password });
      if (signErr) {
        setError(signErr.message);
        return;
      }
      router.push('/inbox');
      router.refresh();
    } catch {
      setError('Impossible de joindre Supabase. Vérifiez vos variables .env.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <Link href="/" className="text-xs font-semibold text-blue-600 hover:underline">← Retour à l&apos;accueil</Link>
        <h1 className="mt-3 text-xl font-bold text-slate-900">Se connecter à OmniFlow</h1>
        <p className="mt-1 text-xs text-slate-500">Accédez à votre boîte de réception omnicanal sécurisée.</p>

        <form onSubmit={handleLogin} className="mt-5 space-y-3.5 text-sm">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Adresse e-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@entreprise.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Mot de passe</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-slate-500">
          Nouveau sur OmniFlow ?{' '}
          <Link href="/signup" className="font-semibold text-blue-600 hover:underline">Créer un compte</Link>
        </p>
      </div>
    </div>
  );
}
