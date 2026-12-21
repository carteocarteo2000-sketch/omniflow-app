'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

const CHANNELS = [
  { id: 'whatsapp', name: 'WhatsApp Cloud API', status: 'Prêt (webhook actif)', desc: 'Collez l’URL ci-dessous dans Meta Developers → WhatsApp → Configuration.' },
  { id: 'instagram', name: 'Instagram DM', status: 'À configurer', desc: 'Utilise le même portail Meta Developers que WhatsApp.' },
  { id: 'messenger', name: 'Messenger', status: 'À configurer', desc: 'Connexion via Page Meta et jeton d’accès.' },
  { id: 'tiktok', name: 'TikTok', status: 'À configurer', desc: 'Compte TikTok standard pour le suivi des messages.' },
  { id: 'tiktok_business', name: 'TikTok Business', status: 'Validation API requise', desc: 'Nécessite l’approbation de l’app sur TikTok for Developers.' },
  { id: 'web_chat', name: 'Site web (Widget)', status: 'Inclus', desc: 'Utilise le widget flottant présent sur la page d’accueil.' },
];

export default function IntegrationsPage() {
  const [copied, setCopied] = useState(false);
  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/webhooks/whatsapp`
      : 'https://votre-domaine.netlify.app/api/webhooks/whatsapp';

  function copyWebhook() {
    navigator.clipboard?.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="p-6 max-w-5xl space-y-6">
      <header>
        <h1 className="text-xl font-bold text-slate-900">Intégrations & Canaux</h1>
        <p className="text-xs text-slate-500">Connectez vos vrais réseaux sociaux et webhooks sécurisés.</p>
      </header>

      <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-blue-900">URL Webhook WhatsApp Cloud API</p>
          <p className="truncate font-mono text-xs text-blue-700 mt-0.5">{webhookUrl}</p>
        </div>
        <button
          type="button"
          onClick={copyWebhook}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 shrink-0"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copié' : 'Copier l’URL'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CHANNELS.map((ch) => (
          <div key={ch.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">{ch.name}</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                {ch.status}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">{ch.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
