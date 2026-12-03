import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { mustUseTwoFactor } from '../lib/account-security';

const root = path.resolve(__dirname, '..');

describe('two-factor requirement (D01 amended 2026-12-01)', () => {
  const original = process.env.ADMIN_EMAILS;
  afterEach(() => {
    if (original === undefined) delete process.env.ADMIN_EMAILS;
    else process.env.ADMIN_EMAILS = original;
  });

  it('requires a second factor for operators and workspace owners only', () => {
    process.env.ADMIN_EMAILS = 'ops@orvnlabs.com';
    expect(mustUseTwoFactor({ email: 'ops@orvnlabs.com', role: null })).toBe(true);
    expect(mustUseTwoFactor({ email: 'owner@deal.example', role: 'owner' })).toBe(true);
    expect(mustUseTwoFactor({ email: 'editor@deal.example', role: 'editor' })).toBe(false);
    expect(mustUseTwoFactor({ email: 'viewer@deal.example', role: 'viewer' })).toBe(false);
  });

  it('does not treat a non-allowlisted address as privileged without an owner role', () => {
    process.env.ADMIN_EMAILS = '';
    expect(mustUseTwoFactor({ email: 'anyone@deal.example', role: null })).toBe(false);
    expect(mustUseTwoFactor({ email: 'anyone@deal.example', role: 'editor' })).toBe(false);
  });
});

describe('password + two-factor schema', () => {
  const authSchema = readFileSync(path.join(root, 'db/auth-schema.ts'), 'utf8');
  const migration = readFileSync(
    path.join(root, 'db/migrations/0010_password_two_factor.sql'),
    'utf8',
  );

  it('defines the two_factor table and the user flag in the Drizzle schema', () => {
    expect(authSchema).toContain("pgTable('two_factor'");
    expect(authSchema).toContain('two_factor_enabled');
    expect(authSchema).toContain('backup_codes');
  });

  it('adds both in migration 0010', () => {
    expect(migration).toContain('two_factor_enabled');
    expect(migration).toContain('CREATE TABLE "two_factor"');
  });
});