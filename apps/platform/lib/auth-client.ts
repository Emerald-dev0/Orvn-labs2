'use client';

import { createAuthClient } from 'better-auth/react';
import { magicLinkClient, twoFactorClient } from 'better-auth/client/plugins';

/**
 * Browser-side auth.
 *
 * The first touch is a magic link: an email link cannot be phished out of a form, and it proves
 * the address before the account exists. From then on the account signs in with a password and,
 * for privileged accounts, a second factor (TOTP). The magic link stays as a recovery path.
 *
 * When a password sign-in needs a second factor, Better Auth sends the browser to
 * `twoFactorPage` to complete the challenge.
 */
export const authClient = createAuthClient({
  plugins: [magicLinkClient(), twoFactorClient({ twoFactorPage: '/two-factor/verify' })],
});