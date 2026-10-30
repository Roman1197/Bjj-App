import { displayNameFrom } from './social-name';

describe('displayNameFrom', () => {
  it('joins the parts Apple sends', () => {
    expect(displayNameFrom({ givenName: 'Ana', familyName: 'Souza' })).toBe('Ana Souza');
    expect(displayNameFrom({ givenName: 'Ana', middleName: 'Maria', familyName: 'Souza' })).toBe(
      'Ana Maria Souza',
    );
  });

  it('is undefined on a repeat sign-in, when Apple sends no name', () => {
    expect(displayNameFrom(null)).toBeUndefined();
    expect(displayNameFrom({ givenName: null, familyName: null })).toBeUndefined();
  });

  it('falls back to the nickname', () => {
    expect(displayNameFrom({ nickname: 'Tank' })).toBe('Tank');
  });

  it('drops a name the API would reject, rather than failing the sign-in', () => {
    expect(displayNameFrom({ givenName: 'J' })).toBeUndefined();
    expect(displayNameFrom({ givenName: '   ' })).toBeUndefined();
  });

  it('cuts a long name to 60 characters', () => {
    const name = displayNameFrom({ givenName: 'A'.repeat(50), familyName: 'B'.repeat(50) });
    expect(name).toHaveLength(60);
  });

  it('collapses stray whitespace', () => {
    expect(displayNameFrom({ givenName: ' Ana ', familyName: '  Souza' })).toBe('Ana Souza');
  });
});
