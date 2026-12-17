import type { CommissionEnquiry, EnquiryStatus, EnquiryType } from '../types/database';
import { assertSupabaseConfigured, supabase } from './supabase';

export interface SubmitEnquiryInput {
  name: string;
  email: string;
  subject?: string;
  message: string;
  enquiry_type: EnquiryType;
  artwork_id?: string | null;
  website?: string; // Honeypot field
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function submitEnquiry(input: SubmitEnquiryInput): Promise<{ ok: boolean }> {
  assertSupabaseConfigured();

  const name = input.name.trim();
  const email = input.email.trim();
  const subject = input.subject?.trim() || '';
  const message = input.message.trim();

  if (!name) {
    throw new Error('Please provide your name.');
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Please provide a valid email address.');
  }
  if (message.length < 10) {
    throw new Error('Please write a message of at least 10 characters.');
  }
  if (message.length > 10000) {
    throw new Error('Message must be 10,000 characters or fewer.');
  }

  const { data, error } = await supabase.functions.invoke('submit-enquiry', {
    body: {
      name,
      email,
      subject: subject || undefined,
      message,
      enquiry_type: input.enquiry_type,
      artwork_id: input.artwork_id || null,
      website: input.website ?? '',
    },
  });

  if (error) {
    throw new Error(error.message || 'Unable to submit your enquiry right now. Please try again.');
  }

  if (!data?.ok) {
    throw new Error(data?.error || 'Your enquiry could not be processed. Please review your details.');
  }

  return { ok: true };
}

const ENQUIRY_COLUMNS =
  'id, name, email, subject, message, enquiry_type, artwork_id, status, created_at';

/** Admin-only: fetch enquiries with optional related artwork */
export async function fetchEnquiriesAdmin(): Promise<CommissionEnquiry[]> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('commission_enquiries')
    .select(`${ENQUIRY_COLUMNS}, artwork:artworks(id, title, slug)`)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as CommissionEnquiry[];
}

export async function updateEnquiryStatusAdmin(
  id: string,
  status: EnquiryStatus
): Promise<CommissionEnquiry> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('commission_enquiries')
    .update({ status })
    .eq('id', id)
    .select(`${ENQUIRY_COLUMNS}, artwork:artworks(id, title, slug)`)
    .single();

  if (error) throw new Error(error.message);
  return data as unknown as CommissionEnquiry;
}

export async function deleteEnquiryAdmin(id: string): Promise<void> {
  assertSupabaseConfigured();
  const { error } = await supabase.from('commission_enquiries').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
