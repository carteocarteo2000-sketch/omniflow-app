import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { whatsappCloudAdapter } from '@/lib/adapters/messaging';

const SendSchema = z.object({
  conversationId: z.string().uuid(),
  body: z.string().min(1).max(4000),
});

export async function POST(req: Request) {
  try {
    const parsed = SendSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });

    const { conversationId, body } = parsed.data;
    const { data: conv, error: cvErr } = await supabase
      .from('conversations')
      .select('id, organization_id, channel_id, contact_id, channels(type), contacts(phone)')
      .eq('id', conversationId)
      .single();

    if (cvErr || !conv) {
      return NextResponse.json({ error: 'Conversation introuvable.' }, { status: 404 });
    }

    const channelType = (conv as any).channels?.type || 'web_chat';
    const recipientPhone = (conv as any).contacts?.phone || '';

    let externalResult = { externalMessageId: `msg_${Date.now()}`, status: 'sent' as const, error: undefined as string | undefined };
    if (channelType === 'whatsapp' && recipientPhone) {
      externalResult = (await whatsappCloudAdapter.sendMessage({
        organizationId: conv.organization_id,
        channelType: 'whatsapp',
        externalThreadId: recipientPhone,
        body,
      })) as typeof externalResult;
    }

    const { data: msg, error: mErr } = await supabase
      .from('messages')
      .insert({
        organization_id: conv.organization_id,
        conversation_id: conv.id,
        sender_type: 'agent',
        sender_id: user.id,
        body,
        external_message_id: externalResult.externalMessageId || null,
      })
      .select('*')
      .single();

    if (mErr) throw mErr;

    await supabase
      .from('conversations')
      .update({
        last_message_preview: body.slice(0, 140),
        last_message_at: new Date().toISOString(),
        unread_count: 0,
      })
      .eq('id', conv.id);

    return NextResponse.json({ message: msg, delivery: externalResult });
  } catch (err) {
    console.error('[api/messages/send]', err);
    return NextResponse.json({ error: 'Erreur lors de l’envoi du message.' }, { status: 500 });
  }
}
