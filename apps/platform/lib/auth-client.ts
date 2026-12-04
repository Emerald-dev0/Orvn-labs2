'use client';

import { createAuthClient } from 'better-auth/react';
import { magicLinkClient } from 'better-auth/client/plugins';

/**
 * Browser-side auth.
 *
 * The first touch is a magic link: an email link cannot be phished out of a form, and it proves
 * the address before the account exists. From then on the account signs in with a password.
 * The magic link stays as a recovery path.
 */
export const authClient = createAuthClient({
  plugins: [magicLinkClient()],
});
