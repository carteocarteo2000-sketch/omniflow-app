'use client';

import { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';

type Msg = { role: 'user' | 'assistant'; content: string; provider?: string };

export default function NovaPage() {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'assistant',
      content: 'Bienvenue dans le Playground Nova IA connecté à /api/nova/chat. Posez une question pour tester votre configuration Gemini ou OpenAI.',
    },
  ]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    const next: Msg[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/nova/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: messages.slice(-10) }),
      });
      const data = await res.json();
      setMessages([
        ...next,
        { role: 'assistant', content: data.reply || 'Aucune réponse.', provider: data.provider },
      ]);
    } catch {
      setMessages([...next, { role: 'assistant', content: 'Erreur réseau lors de l’appel à /api/nova/chat.' }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col p-6 max-w-4xl">
      <header className="mb-4">
        <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <Sparkles className="h-5 w-5 text-blue-600" />
          Nova IA · Playground réel
        </h1>
        <p className="text-xs text-slate-500">
          Ajoutez <code>GEMINI_API_KEY</code> ou <code>OPENAI_API_KEY</code> dans vos variables d’environnement pour activer le modèle génératif.
        </p>
      </header>

      <div className="flex-1 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                m.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-800'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
              {m.provider && (
                <p className="mt-1 text-[10px] opacity-70">Source : {m.provider}</p>
              )}
            </div>
          </div>
        ))}
        {loading && <p className="text-xs text-slate-400">Génération en cours…</p>}
      </div>

      <form onSubmit={send} className="mt-3 flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Testez Nova IA..."
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Envoyer
        </button>
      </form>
    </div>
  );
}
