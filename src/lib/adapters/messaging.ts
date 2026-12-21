import crypto from 'node:crypto';
import type { ChannelType } from '@/types/database';

export interface OutboundMessageInput {
  organizationId: string;
  channelType: ChannelType;
  externalThreadId: string;
  body: string;
  attachments?: Array<{ url: string; mimeType: string; name?: string }>;
}

export interface OutboundMessageResult {
  externalMessageId: string;
  status: 'queued' | 'sent' | 'failed';
  error?: string;
}

export interface MessagingEngineAdapter {
  readonly name: string;
  sendMessage(input: OutboundMessageInput): Promise<OutboundMessageResult>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean;
}

export function verifyMetaSignature(rawBody: string, signatureHeader: string | null): boolean {
  const appSecret = process.env.META_APP_SECRET;
  if (!appSecret) return true; // En mode test sans secret configuré
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) return false;

  const expected =
    'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody, 'utf8').digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
  } catch {
    return false;
  }
}

export const whatsappCloudAdapter: MessagingEngineAdapter = {
  name: 'whatsapp-cloud-api',

  verifyWebhookSignature: verifyMetaSignature,

  async sendMessage(input: OutboundMessageInput): Promise<OutboundMessageResult> {
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    if (!token || !phoneNumberId) {
      return {
        externalMessageId: `local_${Date.now()}`,
        status: 'queued',
        error: 'WHATSAPP_ACCESS_TOKEN ou WHATSAPP_PHONE_NUMBER_ID non configuré (message enregistré localement).',
      };
    }

    const recipient = input.externalThreadId.replace(/[^\d]/g, '');
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'text',
        text: { preview_url: false, body: input.body },
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        externalMessageId: '',
        status: 'failed',
        error: data?.error?.message || `Erreur WhatsApp Cloud API (${res.status})`,
      };
    }

    return {
      externalMessageId: data?.messages?.[0]?.id || `wa_${Date.now()}`,
      status: 'sent',
    };
  },
};
