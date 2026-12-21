import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { verifyMetaSignature } from '@/lib/adapters/messaging';

/**
 * Vérification du webhook par Meta Developers (GET)
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || 'omniflow_verify_token_change_me';
  if (mode === 'subscribe' && token === expectedToken && challenge) {
    return new Response(challenge, { status: 200 });
  }
  return NextResponse.json({ error: 'Webhook verification failed' }, { status: 403 });
}

/**
 * Réception des messages entrants WhatsApp Cloud API (POST)
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-hub-signature-256');
  if (!verifyMetaSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const orgId = process.env.DEFAULT_ORGANIZATION_ID;
  if (!orgId || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    // On répond 200 à Meta pour éviter les boucles de retry tant que l'org n'est pas renseignée
    console.warn('[webhooks/whatsapp] DEFAULT_ORGANIZATION_ID ou SUPABASE_SERVICE_ROLE_KEY non configuré');
    return NextResponse.json({ received: true, persisted: false });
  }

  try {
    const supabase = createAdminSupabaseClient();
    const entries = Array.isArray(payload.entry) ? payload.entry : [];

    for (const entry of entries) {
      const changes = Array.isArray(entry.changes) ? entry.changes : [];
      for (const change of changes) {
        const value = change?.value || {};
        const contacts = Array.isArray(value.contacts) ? value.contacts : [];
        const messages = Array.isArray(value.messages) ? value.messages : [];
        if (!messages.length) continue;

        // Assurer l'existence d'un canal WhatsApp pour cette organisation
        const { data: existingChannel } = await supabase
          .from('channels')
          .select('id')
          .eq('organization_id', orgId)
          .eq('type', 'whatsapp')
          .limit(1)
          .maybeSingle();

        let channelId = existingChannel?.id as string | undefined;
        if (!channelId) {
          const { data: createdChannel, error: chErr } = await supabase
            .from('channels')
            .insert({
              organization_id: orgId,
              type: 'whatsapp',
              name: 'WhatsApp Cloud API',
              status: 'connected',
            })
            .select('id')
            .single();
          if (chErr) throw chErr;
          channelId = createdChannel.id;
        }

        for (const msg of messages) {
          const fromPhone = String(msg.from || '').trim();
          const body = msg.text?.body || msg.caption || `[${msg.type || 'message'}]`;
          const waProfile = contacts.find((c: any) => c.wa_id === fromPhone);
          const contactName = waProfile?.profile?.name || fromPhone || 'Client WhatsApp';

          // Trouver ou créer le contact
          const { data: existingContact } = await supabase
            .from('contacts')
            .select('id')
            .eq('organization_id', orgId)
            .eq('phone', fromPhone)
            .limit(1)
            .maybeSingle();

          let contactId = existingContact?.id as string | undefined;
          if (!contactId) {
            const { data: newContact, error: cErr } = await supabase
              .from('contacts')
              .insert({
                organization_id: orgId,
                full_name: contactName,
                phone: fromPhone,
              })
              .select('id')
              .single();
            if (cErr) throw cErr;
            contactId = newContact.id;
          }

          // Trouver ou créer la conversation
          const { data: existingConv } = await supabase
            .from('conversations')
            .select('id, unread_count')
            .eq('organization_id', orgId)
            .eq('channel_id', channelId)
            .eq('contact_id', contactId)
            .neq('status', 'resolved')
            .order('last_message_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          let conversationId = existingConv?.id as string | undefined;
          const nowIso = new Date().toISOString();
          if (!conversationId) {
            const { data: newConv, error: cvErr } = await supabase
              .from('conversations')
              .insert({
                organization_id: orgId,
                channel_id: channelId,
                contact_id: contactId,
                status: 'open',
                priority: 'normal',
                unread_count: 1,
                last_message_preview: body.slice(0, 140),
                last_message_at: nowIso,
              })
              .select('id')
              .single();
            if (cvErr) throw cvErr;
            conversationId = newConv.id;
          } else {
            await supabase
              .from('conversations')
              .update({
                unread_count: (existingConv?.unread_count ?? 0) + 1,
                last_message_preview: body.slice(0, 140),
                last_message_at: nowIso,
              })
              .eq('id', conversationId);
          }

          // Insérer le message entrant
          await supabase.from('messages').insert({
            organization_id: orgId,
            conversation_id: conversationId,
            sender_type: 'contact',
            body,
            external_message_id: msg.id || null,
          });
        }
      }
    }

    return NextResponse.json({ received: true, persisted: true });
  } catch (err) {
    console.error('[webhooks/whatsapp]', err);
    return NextResponse.json({ error: 'Erreur ingestion webhook WhatsApp' }, { status: 500 });
  }
}
