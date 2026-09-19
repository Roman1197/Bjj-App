import { isPlayable, isVisible, unlocksAt, type ReleaseFields } from './content-access';

const NOW = new Date('2026-10-08T12:00:00Z');
const past = (days: number) => new Date(NOW.getTime() - days * 86_400_000);
const future = (days: number) => new Date(NOW.getTime() + days * 86_400_000);

function content(overrides: Partial<ReleaseFields> = {}): ReleaseFields {
  return {
    accessTier: 'FREE',
    publishedAt: past(30),
    earlyAccessFrom: null,
    earlyAccessTier: 'ELITE',
    ...overrides,
  };
}

describe('content release rules', () => {
  describe('published content', () => {
    it('is visible and playable to everyone when FREE', () => {
      const item = content();
      expect(isVisible(item, 'FREE', NOW)).toBe(true);
      expect(isPlayable(item, 'FREE', NOW)).toBe(true);
    });

    it('is visible but not playable below the required tier', () => {
      const item = content({ accessTier: 'PRO' });
      // Visible-but-locked is intentional: the lock badge is the conversion surface.
      expect(isVisible(item, 'FREE', NOW)).toBe(true);
      expect(isPlayable(item, 'FREE', NOW)).toBe(false);
      expect(isPlayable(item, 'PRO', NOW)).toBe(true);
      expect(isPlayable(item, 'ELITE', NOW)).toBe(true);
    });
  });

  describe('unpublished content', () => {
    it('is hidden from everyone, including ELITE, with no early-access window', () => {
      const item = content({ publishedAt: future(7) });
      expect(isVisible(item, 'ELITE', NOW)).toBe(false);
      expect(isPlayable(item, 'ELITE', NOW)).toBe(false);
    });

    it('is hidden when it has never been published at all', () => {
      const item = content({ publishedAt: null });
      expect(isVisible(item, 'ELITE', NOW)).toBe(false);
    });
  });

  describe('early access window', () => {
    const drop = content({
      accessTier: 'PRO',
      publishedAt: future(7), // opens to PRO in a week
      earlyAccessFrom: past(1), // ELITE got it yesterday
      earlyAccessTier: 'ELITE',
    });

    it('opens the drop to the early-access tier', () => {
      expect(isVisible(drop, 'ELITE', NOW)).toBe(true);
      expect(isPlayable(drop, 'ELITE', NOW)).toBe(true);
    });

    it('keeps the drop hidden from tiers below the early-access tier', () => {
      expect(isVisible(drop, 'PRO', NOW)).toBe(false);
      expect(isVisible(drop, 'FREE', NOW)).toBe(false);
    });

    it('does not open the drop before the early-access window starts', () => {
      const notYet = content({ ...drop, earlyAccessFrom: future(1) });
      expect(isVisible(notYet, 'ELITE', NOW)).toBe(false);
    });

    it('opens to the normal tier once publishedAt passes', () => {
      const shipped = content({ ...drop, publishedAt: past(1) });
      expect(isPlayable(shipped, 'PRO', NOW)).toBe(true);
      expect(isPlayable(shipped, 'FREE', NOW)).toBe(false);
    });
  });

  describe('unlocksAt (countdown shown to the user)', () => {
    it('returns the publish date when the only thing missing is time', () => {
      const item = content({ accessTier: 'PRO', publishedAt: future(3), earlyAccessFrom: past(1) });
      expect(unlocksAt(item, 'ELITE', NOW)).toBeNull(); // ELITE can already play it
      const pending = content({ accessTier: 'FREE', publishedAt: future(3) });
      expect(unlocksAt(pending, 'FREE', NOW)).toBe(future(3).toISOString());
    });

    it('returns null when the block is the tier, not the clock', () => {
      // Nothing to count down to — the user needs to upgrade, so show the paywall instead.
      const item = content({ accessTier: 'ELITE', publishedAt: past(1) });
      expect(unlocksAt(item, 'FREE', NOW)).toBeNull();
    });

    it('returns null for content already playable', () => {
      expect(unlocksAt(content(), 'FREE', NOW)).toBeNull();
    });
  });
});
