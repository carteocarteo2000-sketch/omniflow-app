export type MemberRole = 'owner' | 'admin' | 'agent';
export type AgentAvailability = 'online' | 'busy' | 'offline';
export type PlanCode = 'starter' | 'growth' | 'business' | 'enterprise';
export type ChannelType = 'whatsapp' | 'instagram' | 'messenger' | 'email' | 'web_chat' | 'tiktok';
export type ChannelStatus = 'connected' | 'disconnected' | 'error' | 'pending_approval';
export type ConversationStatus = 'open' | 'pending' | 'resolved';
export type MessageSenderType = 'contact' | 'agent' | 'system' | 'note';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  country: string;
  currency: string;
  timezone: string;
  status: 'active' | 'suspended' | 'archived';
  created_at: string;
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: MemberRole;
  availability: AgentAvailability;
  created_at: string;
}

export interface Conversation {
  id: string;
  organization_id: string;
  channel_id: string;
  contact_id: string;
  assignee_id: string | null;
  status: ConversationStatus;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  unread_count: number;
  last_message_preview: string | null;
  last_message_at: string;
}
