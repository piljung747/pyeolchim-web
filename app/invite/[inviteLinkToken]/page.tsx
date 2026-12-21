import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

import { SESSION_MARKER_HEADER } from '@/features/auth';

import { InviteLinkContent } from '../_components/invite-link-content';

const INVITE_LINK_TOKEN_PATTERN = /^[0-9a-f]{32}$/;

export default async function InviteLinkPage({ params }: { params: Promise<{ inviteLinkToken: string }> }) {
  const { inviteLinkToken } = await params;
  if (!INVITE_LINK_TOKEN_PATTERN.test(inviteLinkToken)) notFound();
  const hasSessionMarker = (await headers()).get(SESSION_MARKER_HEADER) === '1';

  return <InviteLinkContent inviteLinkToken={inviteLinkToken} hasSessionMarker={hasSessionMarker} />;
}
