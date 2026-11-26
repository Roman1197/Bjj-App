import { EmailLocale } from '@bjj/shared';
import { hashCode, newCode, resetEmail, sameHash } from './password-reset.service';

describe('password reset codes', () => {
  it('are six digits, leading zeros kept', () => {
    for (let i = 0; i < 200; i++) expect(newCode()).toMatch(/^\d{6}$/);
  });

  it('are hashed per user, so one code cannot be checked against another account', () => {
    const a = hashCode('secret', 'user-a', '123456');
    expect(sameHash(a, hashCode('secret', 'user-a', '123456'))).toBe(true);
    expect(sameHash(a, hashCode('secret', 'user-b', '123456'))).toBe(false);
    expect(sameHash(a, hashCode('other-secret', 'user-a', '123456'))).toBe(false);
    expect(sameHash(a, hashCode('secret', 'user-a', '123457'))).toBe(false);
  });

  it('compare safely when a hash is malformed', () => {
    expect(sameHash('abcd', 'ab')).toBe(false);
  });

  it('are emailed in every language the app speaks, with the code in subject and body', () => {
    for (const locale of EmailLocale.options) {
      const mail = resetEmail(locale, '042917');
      expect(mail.subject).toContain('042917');
      expect(mail.text).toContain('042917');
    }
  });
});
