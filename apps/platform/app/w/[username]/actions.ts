'use server';

import { headers } from 'next/headers';
import { profileInquirySchema, firstIssue } from '../../../lib/validation/inquiry';
import { createProfileInquiry } from '../../../lib/inquiries';
import { getPublicSite } from '../../../lib/data/public-site';
import { consumeRateLimit, RULES, rateLimitIdentity } from '../../../lib/rate-limit';
import { sha256Hex } from '../../../lib/crypto';
import { recordAudit } from '../../../lib/audit';
import { normaliseEmail } from '../../../lib/validation/common';

export type ProfileInquiryState =
  | { status: 'idle' }
  | { status: 'sent'; email: string }
  | { status: 'error'; message: string };

/**
 * The public "Get in touch" write on a published profile. No property is attached; the workspace
 * is derived from the published username on the server, never trusted from the form. Order
 * mirrors the property inquiry path: parse, honeypot, rate limit, insert.
 */
export async function submitProfileInquiry(
  _previous: ProfileInquiryState,
  formData: FormData,
): Promise<ProfileInquiryState> {
  const username = String(formData.get('username') ?? '').trim().toLowerCase();

  const parsed = profileInquirySchema.safeParse({
    name: formData.get('name') ?? '',
    email: formData.get('email'),
    phone: formData.get('phone') ?? '',
    message: formData.get('message'),
    consent: formData.get('consent'),
    requestToken: formData.get('requestToken'),
    website: formData.get('website') ?? '',
    source: formData.get('source') ?? undefined,
  });

  if (!parsed.success) {
    return { status: 'error', message: firstIssue(parsed.error) };
  }

  const data = parsed.data;

  if (data.website) {
    return { status: 'sent', email: data.email };
  }

  const headerList = await headers();
  const forwarded = headerList.get('x-forwarded-for') ?? '';
  const ip = headerList.get('cf-connecting-ip') ?? forwarded.split(',')[0]?.trim() ?? '';
  const userAgent = headerList.get('user-agent') ?? '';

  try {
    const identity = await rateLimitIdentity([ip || 'unknown', userAgent]);
    const perVisitor = await consumeRateLimit({ ...RULES.inquirySubmit, identity });
    if (!perVisitor.allowed) {
      return {
        status: 'error',
        message: 'That is a lot of questions in a short time. Try again in a few minutes.',
      };
    }

    const perSite = await consumeRateLimit({
      ...RULES.inquiryPerProperty,
      identity: await rateLimitIdentity(['site', username, ip || 'unknown']),
    });
    if (!perSite.allowed) {
      return {
        status: 'error',
        message: 'This profile has received several questions from you recently. Try again later.',
      };
    }
  } catch (error) {
    console.error('[inquiry] rate limiter unavailable', { message: (error as Error).message });
    return {
      status: 'error',
      message: 'We could not send your message just now. Nothing was submitted; please retry.',
    };
  }

  const site = await getPublicSite(username);
  if (!site) {
    return { status: 'error', message: 'That profile is not published.' };
  }

  const dedupeKey = await sha256Hex(`profile-inquiry:${username}:${data.requestToken}`);

  try {
    const result = await createProfileInquiry({
      username,
      name: data.name || undefined,
      email: normaliseEmail(data.email),
      phone: data.phone || undefined,
      message: data.message,
      consent: true,
      source: data.source,
      dedupeKey,
      ipHash: await rateLimitIdentity(['ip', ip || 'unknown']),
    });

    await recordAudit({
      action: 'inquiry.received',
      targetType: 'inquiry',
      targetId: result.id,
      metadata: { username, duplicate: result.duplicate, source: 'profile-page' },
    });

    return { status: 'sent', email: data.email };
  } catch (error) {
    console.error('[inquiry] profile insert failed', { message: (error as Error).message });
    return {
      status: 'error',
      message: 'We could not send your message just now. Nothing was submitted; please retry.',
    };
  }
}