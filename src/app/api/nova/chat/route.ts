import { NextResponse } from 'next/server';
import { z } from 'zod';

const ChatRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(12)
    .optional(),
  orgContext: z.string().max(1500).optional(),
});

const SYSTEM_PROMPT = `Tu es Nova IA, l'assistant virtuel d'OmniFlow (plateforme SaaS de support client omnicanal multi-tenant : WhatsApp, Instagram, Messenger, TikTok, TikTok Business, Email, Widget web et Appels Voix).
Réponds en français de façon claire, chaleureuse et concise.
Tarifs OmniFlow : Starter $9/mois (1 agent, 2 canaux), Growth $29/mois (3 agents, 4 canaux), Business $59/mois (10 agents, 8 canaux, populaire), Enterprise sur devis. Paiements : Stripe, Paystack, Flutterwave et Mobile Money.
Si tu ne connais pas une information spécifique, invite poliment l'utilisateur à contacter un agent humain ou à demander une démo.`;

function localFallback(message: string): string {
  const q = message.toLowerCase();
  if (q.includes('tarif') || q.includes('prix') || q.includes('plan')) {
    return 'Nos forfaits démarrent à $9/mois (Starter), $29/mois (Growth) et $59/mois (Business), avec -20 % en annuel. Paiements par Stripe, Paystack, Flutterwave et Mobile Money.';
  }
  if (q.includes('whatsapp') || q.includes('instagram') || q.includes('messenger')) {
    return 'OmniFlow connecte WhatsApp Cloud API, Instagram et Messenger via le portail Meta Developers. Configurez WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID et WHATSAPP_VERIFY_TOKEN dans vos variables d’environnement.';
  }
  if (q.includes('tiktok')) {
    return 'OmniFlow gère TikTok et TikTok Business côte à côte dans la boîte de réception partagée.';
  }
  return 'Nova IA est prêt ! Pour activer les réponses IA génératives complètes, ajoutez GEMINI_API_KEY (ou OPENAI_API_KEY) dans vos variables d’environnement serveur.';
}

export async function POST(req: Request) {
  try {
    const parsed = ChatRequestSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
    }

    const { message, history = [], orgContext } = parsed.data;
    const systemPrompt = orgContext ? `${SYSTEM_PROMPT}\n\nContexte organisation :\n${orgContext}` : SYSTEM_PROMPT;

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const contents = [
        ...history.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        { role: 'user', parts: [{ text: message }] },
      ];

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { temperature: 0.4, maxOutputTokens: 512 },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) return NextResponse.json({ reply, provider: 'gemini' });
      }
    }

    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
      const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            ...history.map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: message },
          ],
          temperature: 0.4,
          max_tokens: 512,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const reply = data?.choices?.[0]?.message?.content;
        if (reply) return NextResponse.json({ reply, provider: 'openai' });
      }
    }

    return NextResponse.json({ reply: localFallback(message), provider: 'fallback' });
  } catch (err) {
    console.error('[nova/chat]', err);
    return NextResponse.json({ error: 'Erreur serveur Nova IA.' }, { status: 500 });
  }
}
