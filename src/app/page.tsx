'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Check,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Phone,
  BookOpen,
  X,
  Menu,
} from 'lucide-react';

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    monthly: 9,
    yearly: 7,
    sub: '1 agent · 2 canaux',
    features: ['Boîte partagée omnicanal', 'Widget de chat web', 'Contacts & CRM', 'Support e-mail'],
    popular: false,
  },
  {
    id: 'growth',
    name: 'Growth',
    monthly: 29,
    yearly: 23,
    sub: '3 agents · 4 canaux',
    features: ['Tout Starter inclus', 'WhatsApp, IG & Messenger', 'Nova IA (FAQs & brouillons)', 'Documents & conformité'],
    popular: false,
  },
  {
    id: 'business',
    name: 'Business',
    monthly: 59,
    yearly: 47,
    sub: '10 agents · 8 canaux',
    features: ['Tout Growth inclus', 'Appels & Voix (Twilio/WA)', 'TikTok & TikTok Business', 'Rapports avancés & SLA'],
    popular: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    monthly: null,
    yearly: null,
    sub: 'Agents & canaux illimités',
    features: ['Déploiement dédié', 'API & webhooks personnalisés', 'Accompagnement onboarding', 'SLA sur mesure'],
    popular: false,
  },
];

type ChatMsg = { role: 'user' | 'assistant'; content: string };

export default function LandingPage() {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content: 'Bonjour ! Je suis Nova IA. Posez-moi une question sur les tarifs, WhatsApp, TikTok ou la mise en ligne.',
    },
  ]);

  async function handleChatSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || chatLoading) return;
    const nextHistory: ChatMsg[] = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    try {
      const res = await fetch('/api/nova/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: messages.slice(-8) }),
      });
      const data = await res.json();
      setMessages([
        ...nextHistory,
        { role: 'assistant', content: data.reply || 'Je reviens vers vous rapidement.' },
      ]);
    } catch {
      setMessages([
        ...nextHistory,
        { role: 'assistant', content: 'Connexion serveur momentanément indisponible. Réessayez dans un instant.' },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* NAVBAR PUBLIQUE */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white font-bold text-sm">
                O
              </span>
              <span className="text-lg font-extrabold tracking-tight">omniflow</span>
            </Link>
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
              <a href="#produit" className="hover:text-slate-900">Produit</a>
              <a href="#canaux" className="hover:text-slate-900">Canaux</a>
              <a href="#tarifs" className="hover:text-slate-900">Tarifs</a>
              <a href="#centre-aide" className="hover:text-slate-900">Centre d&apos;aide</a>
            </nav>
          </div>

          <div className="hidden lg:flex items-center gap-2.5">
            <Link href="/login" className="px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-slate-900">
              Se connecter
            </Link>
            <Link href="/signup" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
              Créer un compte
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-700"
            aria-label="Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
              <a href="#produit" onClick={() => setMenuOpen(false)}>Produit</a>
              <a href="#canaux" onClick={() => setMenuOpen(false)}>Canaux</a>
              <a href="#tarifs" onClick={() => setMenuOpen(false)}>Tarifs</a>
            </div>
            <div className="flex flex-col gap-2 pt-2 border-t border-slate-200">
              <Link href="/login" className="rounded-lg border border-slate-300 py-2 text-center text-sm font-semibold">Se connecter</Link>
              <Link href="/signup" className="rounded-lg bg-blue-600 py-2 text-center text-sm font-semibold text-white">Créer un compte</Link>
            </div>
          </div>
        )}
      </header>

      {/* HERO */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-16 pb-20 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
          <Sparkles className="h-3.5 w-3.5" />
          Nouveau : Nova IA + WhatsApp Cloud API connectés
        </span>
        <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-tight">
          L&apos;outil de support client moderne pour votre entreprise
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg text-slate-600">
          Votre agent <strong>Nova IA</strong>, tous vos canaux (WhatsApp, Instagram, Messenger, TikTok, TikTok Business), vos appels et votre centre d&apos;aide réunis au même endroit.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/signup" className="w-full sm:w-auto rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
            Démarrer l&apos;essai gratuit (14 jours)
          </Link>
          <Link href="/login" className="w-full sm:w-auto rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 hover:bg-slate-50">
            Accéder à mon espace
          </Link>
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 font-medium">
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-500" />Multi-tenant & RLS Supabase</span>
          <span className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4 text-blue-600" />Appels Voix & WhatsApp</span>
          <span className="inline-flex items-center gap-1.5"><BookOpen className="h-4 w-4 text-slate-500" />Centre d&apos;aide 24/7</span>
        </div>
      </section>

      {/* PRODUIT & CANAUX */}
      <section id="produit" className="border-y border-slate-200 bg-slate-50/70 py-16">
        <div id="canaux" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Tout votre support omnicanal en un seul endroit
          </h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { title: 'Nova IA connecté', desc: 'Route serveur /api/nova/chat compatible Gemini API et OpenAI.' },
              { title: 'WhatsApp Cloud API', desc: 'Webhook entrant et envoi sortant officiel directement reliés à Supabase.' },
              { title: 'TikTok & TikTok Business', desc: 'Vos deux canaux TikTok gérés côte à côte depuis la même équipe.' },
              { title: 'Sécurité multi-tenant', desc: 'Rôles Owner / Admin / Agent et isolation stricte RLS par organisation.' },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TARIFS */}
      <section id="tarifs" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Des forfaits flexibles pour les équipes en croissance
          </h2>
          <p className="mt-3 text-slate-600">
            Paiements acceptés : Stripe, Paystack, Flutterwave et Mobile Money.
          </p>
          <div className="mt-5 inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`rounded-lg px-3.5 py-1.5 ${billing === 'monthly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              Mensuel
            </button>
            <button
              type="button"
              onClick={() => setBilling('yearly')}
              className={`rounded-lg px-3.5 py-1.5 ${billing === 'yearly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              Annuel (-20 %)
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {PLANS.map((p) => (
            <div
              key={p.id}
              className={`relative flex flex-col justify-between p-6 border-b sm:border-b-0 sm:border-r last:border-r-0 border-slate-200 ${
                p.popular ? 'bg-blue-50/40 border-t-4 border-t-blue-600' : ''
              }`}
            >
              {p.popular && (
                <span className="absolute right-4 top-4 -rotate-3 rounded-md border border-slate-900 bg-white px-2 py-0.5 text-[10px] font-extrabold text-slate-900">
                  PLUS POPULAIRE
                </span>
              )}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{p.name}</p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">
                    {p.monthly === null ? 'Sur devis' : `$${billing === 'yearly' ? p.yearly : p.monthly}`}
                  </span>
                  {p.monthly !== null && <span className="text-xs text-slate-500">/mois</span>}
                </div>
                <p className="mt-1 text-xs text-slate-500">{p.sub}</p>
                <ul className="mt-5 space-y-2 text-xs text-slate-700">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="h-4 w-4 shrink-0 text-blue-600" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/signup"
                className={`mt-7 block w-full rounded-xl py-2.5 text-center text-xs font-semibold ${
                  p.popular
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'border border-slate-300 bg-white text-slate-900 hover:bg-slate-50'
                }`}
              >
                Choisir {p.name}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer id="centre-aide" className="bg-slate-950 py-10 text-center text-xs text-slate-400">
        © 2026 OmniFlow · Plateforme omnicanal multi-tenant Next.js 15 & Supabase.
      </footer>

      {/* BOUTON FLOTTANT « DISCUTER AVEC NOUS » CONNECTE A /api/nova/chat */}
      <button
        type="button"
        onClick={() => setChatOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-blue-700"
      >
        <MessageCircle className="h-5 w-5" />
        <span>Discuter avec nous</span>
      </button>

      {chatOpen && (
        <div className="fixed bottom-20 right-4 sm:right-5 z-50 w-[calc(100vw-2rem)] sm:w-[360px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-blue-600 p-4 text-white">
            <div>
              <p className="text-sm font-semibold">OmniFlow · Nova IA</p>
              <p className="text-[11px] text-blue-100">Connecté à /api/nova/chat</p>
            </div>
            <button type="button" onClick={() => setChatOpen(false)} aria-label="Fermer">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="h-64 overflow-y-auto bg-slate-50 p-3 space-y-2 text-xs">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {chatLoading && <p className="text-[11px] text-slate-400">Nova IA réfléchit…</p>}
          </div>
          <form onSubmit={handleChatSubmit} className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Écrivez un message..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={chatLoading}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
              aria-label="Envoyer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
