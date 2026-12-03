import { describe, expect, it } from 'vitest';
import { twoFactorEnableFailure } from '../lib/two-factor-messages';

/**
 * The 400 from POST /api/auth/two-factor/enable is `INVALID_PASSWORD` in practice (Better Auth
 * returns it as a response, not a throw), and the page's `hasPassword` can be older than the
 * account. These cases are the difference between "try again" and "reload, there is a password now".
 */
describe('two-factor enable failure', () => {
  it('names a wrong password when the page knew the account has one', () => {
    const failure = twoFactorEnableFailure({ code: 'INVALID_PASSWORD' }, { hasPassword: true });
    expect(failure.refresh).toBe(false);
    expect(failure.message).toMatch(/not the one on this account/i);
  });

  it('asks for a reload when the account gained a password after the render', () => {
    const failure = twoFactorEnableFailure({ code: 'INVALID_PASSWORD' }, { hasPassword: false });
    expect(failure.refresh).toBe(true);
    expect(failure.message).toMatch(/reload/i);
  });

  it('refreshes an already-enrolled account instead of offering setup again', () => {
    const failure = twoFactorEnableFailure({ code: 'TOTP_ALREADY_ENABLED' }, { hasPassword: true });
    expect(failure.refresh).toBe(true);
    expect(failure.message).toMatch(/already on/i);
  });

  it('falls back to a neutral sentence for anything else', () => {
    for (const error of [null, undefined, {}, { code: 'SOMETHING_NEW' }]) {
      const failure = twoFactorEnableFailure(error, { hasPassword: true });
      expect(failure.refresh).toBe(false);
      expect(failure.message).toMatch(/try again in a moment/i);
    }
  });
});
