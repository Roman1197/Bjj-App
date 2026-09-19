import {
  isPlayable,
  isPlayableWithPurchase,
  isVisible,
  unlocksAt,
  type ReleaseFields,
} from './content-access';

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
      expect(isVisible(item, NOW)).toBe(true);
      expect(isPlayable(item, 'FREE', NOW)).toBe(true);
    });

    it('is visible but not playable below the required tier', () => {
      const item = content({ accessTier: 'PRO' });
      // Visible-but-locked is intentional: the lock badge is the conversion surface.
      expect(isVisible(item, NOW)).toBe(true);
      expect(isPlayable(item, 'FREE', NOW)).toBe(false);
      expect(isPlayable(item, 'PRO', NOW)).toBe(true);
      expect(isPlayable(item, 'ELITE', NOW)).toBe(true);
    });

    it('ignores earlyAccessTier once published', () => {
      // The window is over; PRO must not be held out by a leftover ELITE early-access tier.
      const item = content({ accessTier: 'PRO', publishedAt: past(1), earlyAccessFrom: past(14) });
      expect(isPlayable(item, 'PRO', NOW)).toBe(true);
    });
  });

  describe('unpublished content with no early-access window', () => {
    it('is hidden from everyone, including ELITE', () => {
      // Scheduling a release privately stays the default: no earlyAccessFrom, no teaser.
      const item = content({ publishedAt: future(7) });
      expect(isVisible(item, NOW)).toBe(false);
      expect(isPlayable(item, 'ELITE', NOW)).toBe(false);
    });

    it('is hidden when it has never been published at all', () => {
      expect(isVisible(content({ publishedAt: null }), NOW)).toBe(false);
    });
  });

  describe('early access window', () => {
    // The drop from docs/MONETIZATION.md: announced now, ELITE plays it now, PRO waits a week.
    const drop = content({
      accessTier: 'PRO',
      publishedAt: future(7),
      earlyAccessFrom: past(1),
      earlyAccessTier: 'ELITE',
    });

    it('lets the early-access tier play it immediately', () => {
      expect(isVisible(drop, NOW)).toBe(true);
      expect(isPlayable(drop, 'ELITE', NOW)).toBe(true);
    });

    it('ANNOUNCES it to lower tiers — visible, locked, countdown', () => {
      // This is the scarcity mechanic. Hiding the drop from PRO would remove the only reason
      // to upgrade to ELITE, and no countdown could ever render.
      expect(isVisible(drop, NOW)).toBe(true);
      expect(isPlayable(drop, 'PRO', NOW)).toBe(false);
      expect(unlocksAt(drop, 'PRO', NOW)).toBe(future(7).toISOString());
    });

    it('shows FREE users the paywall, not a countdown', () => {
      // A FREE user needs PRO regardless of the date, so waiting does not help them.
      expect(isVisible(drop, NOW)).toBe(true);
      expect(isPlayable(drop, 'FREE', NOW)).toBe(false);
      expect(unlocksAt(drop, 'FREE', NOW)).toBeNull();
    });

    it('stays hidden before the window opens', () => {
      const notYet = content({ ...drop, earlyAccessFrom: future(1) });
      expect(isVisible(notYet, NOW)).toBe(false);
      expect(isPlayable(notYet, 'ELITE', NOW)).toBe(false);
    });

    it('opens to the normal tier once publishedAt passes', () => {
      const shipped = content({ ...drop, publishedAt: past(1) });
      expect(isPlayable(shipped, 'PRO', NOW)).toBe(true);
      expect(isPlayable(shipped, 'FREE', NOW)).toBe(false);
      expect(unlocksAt(shipped, 'PRO', NOW)).toBeNull();
    });

    it('treats an early-access tier at or below the viewer as playable', () => {
      const proEarly = content({
        accessTier: 'PRO',
        publishedAt: future(7),
        earlyAccessFrom: past(1),
        earlyAccessTier: 'PRO',
      });
      expect(isPlayable(proEarly, 'PRO', NOW)).toBe(true);
      expect(isPlayable(proEarly, 'ELITE', NOW)).toBe(true);
    });
  });

  describe('unlocksAt', () => {
    it('returns null for content already playable', () => {
      expect(unlocksAt(content(), 'FREE', NOW)).toBeNull();
    });

    it('returns null when the block is the tier, not the clock', () => {
      expect(unlocksAt(content({ accessTier: 'ELITE', publishedAt: past(1) }), 'FREE', NOW)).toBeNull();
    });
  });
});

describe('isPlayableWithPurchase', () => {
  const drop = content({
    accessTier: 'PRO',
    publishedAt: future(7),
    earlyAccessFrom: past(1),
    earlyAccessTier: 'ELITE',
  });

  it('lets a buyer past the tier gate on published content', () => {
    const paid = content({ accessTier: 'PRO', publishedAt: past(1) });
    expect(isPlayableWithPurchase(paid, 'FREE', false, NOW)).toBe(false);
    expect(isPlayableWithPurchase(paid, 'FREE', true, NOW)).toBe(true);
  });

  it('does NOT let a purchase jump an early-access window', () => {
    // The window is what ELITE is paying for; a program buyer waits for publication.
    expect(isPlayableWithPurchase(drop, 'FREE', true, NOW)).toBe(false);
    expect(isPlayableWithPurchase(drop, 'PRO', true, NOW)).toBe(false);
    expect(isPlayableWithPurchase(drop, 'ELITE', false, NOW)).toBe(true);
  });

  it('opens to the buyer once the content publishes', () => {
    const shipped = content({ ...drop, publishedAt: past(1) });
    expect(isPlayableWithPurchase(shipped, 'FREE', true, NOW)).toBe(true);
  });

  it('never exposes content that is not visible at all', () => {
    const scheduled = content({ publishedAt: future(7), earlyAccessFrom: null });
    expect(isPlayableWithPurchase(scheduled, 'ELITE', true, NOW)).toBe(false);
  });

  it('matches isPlayable when there is no purchase', () => {
    for (const tier of ['FREE', 'PRO', 'ELITE'] as const) {
      expect(isPlayableWithPurchase(drop, tier, false, NOW)).toBe(isPlayable(drop, tier, NOW));
    }
  });
});
