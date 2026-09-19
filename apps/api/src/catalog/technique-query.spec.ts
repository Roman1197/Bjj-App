import { techniqueQuerySchema } from '@bjj/shared';

describe('techniqueQuerySchema', () => {
  it('defaults to showing locked content, because locked items drive upgrades', () => {
    const parsed = techniqueQuerySchema.parse({});
    expect(parsed.playableOnly).toBe(false);
    expect(parsed.limit).toBe(20);
    expect(parsed.sort).toBe('newest');
  });

  it('treats playableOnly=false as false', () => {
    // Regression: z.coerce.boolean() maps the STRING "false" to true, which silently hid
    // every paid technique from the catalog.
    expect(techniqueQuerySchema.parse({ playableOnly: 'false' }).playableOnly).toBe(false);
    expect(techniqueQuerySchema.parse({ playableOnly: '0' }).playableOnly).toBe(false);
    expect(techniqueQuerySchema.parse({ playableOnly: 'no' }).playableOnly).toBe(false);
  });

  it('treats playableOnly=true as true', () => {
    expect(techniqueQuerySchema.parse({ playableOnly: 'true' }).playableOnly).toBe(true);
    expect(techniqueQuerySchema.parse({ playableOnly: '1' }).playableOnly).toBe(true);
  });

  it('coerces limit from a query string and caps it', () => {
    expect(techniqueQuerySchema.parse({ limit: '5' }).limit).toBe(5);
    expect(() => techniqueQuerySchema.parse({ limit: '500' })).toThrow();
  });

  it('rejects an unknown technique type instead of ignoring it', () => {
    expect(() => techniqueQuerySchema.parse({ type: 'FLYING_ARMBAR_OF_DOOM' })).toThrow();
  });
});
