import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');

/**
 * Two-factor is withdrawn for now (founder instruction, 2026-12-04). The plugin, screens and gate
 * are gone, but the database columns from migration 0010 stay so it can return without a
 * destructive migration. This test pins that: no code reads the second factor, and the columns
 * still exist for when it comes back.
 */
describe('two-factor is withdrawn, not removed from the database', () => {
  const authSchema = readFileSync(path.join(root, 'db/auth-schema.ts'), 'utf8');
  const migration = readFileSync(
    path.join(root, 'db/migrations/0010_password_two_factor.sql'),
    'utf8',
  );
  const authConfig = readFileSync(path.join(root, 'lib/auth.ts'), 'utf8');
  const accountSecurity = readFileSync(path.join(root, 'lib/account-security.ts'), 'utf8');

  it('no longer loads the Better Auth two-factor plugin', () => {
    expect(authConfig).not.toContain('twoFactor(');
    expect(authConfig).not.toContain("'/two-factor/verify'");
  });

  it('no longer forces a second factor in the account-security gate', () => {
    expect(accountSecurity).not.toContain('mustUseTwoFactor');
    expect(accountSecurity).not.toContain('isTwoFactorEnabled');
  });

  it('keeps the two_factor table and the user flag for a later return', () => {
    expect(authSchema).toContain("pgTable('two_factor'");
    expect(authSchema).toContain('two_factor_enabled');
    expect(authSchema).toContain('backup_codes');
    expect(migration).toContain('two_factor_enabled');
    expect(migration).toContain('CREATE TABLE "two_factor"');
  });
});
