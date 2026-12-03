/**
 * Turns the refusal from `POST /api/auth/two-factor/enable` into something a person can act on.
 *
 * Better Auth answers a refusal with a JSON body (`code`, `message`) and a 4xx status, not a thrown
 * error, so the reason only survives if the caller reads `result.error.code`. The page's
 * `hasPassword` prop is a server render; it can be out of date by the time the button is pressed
 * (the password may have been set in another tab), which is why `refresh` exists.
 *
 * Pure function: no network, no React, so it can be tested.
 */

export type TwoFactorEnableFailure = {
  /** Sentence to show under the form. */
  message: string;
  /** True when the page should re-fetch, because its account state is stale. */
  refresh: boolean;
};

export function twoFactorEnableFailure(
  error: { code?: string } | null | undefined,
  opts: { hasPassword: boolean },
): TwoFactorEnableFailure {
  switch (error?.code) {
    case 'INVALID_PASSWORD':
      // The server asks for a password only when a credential exists. If the page never showed the
      // field, the account gained one after the render — re-fetch so the person can enter it.
      return opts.hasPassword
        ? {
            message:
              'That password is not the one on this account. Check it and try again, or reset it from the sign-in page.',
            refresh: false,
          }
        : {
            message: 'This account has a password now. Reload the page and enter it to continue.',
            refresh: true,
          };
    case 'TOTP_ALREADY_ENABLED':
      return {
        message: 'Two-factor is already on for this account. Reload the page to manage it.',
        refresh: true,
      };
    default:
      return {
        message: 'We could not start two-factor setup. Try again in a moment.',
        refresh: false,
      };
  }
}
