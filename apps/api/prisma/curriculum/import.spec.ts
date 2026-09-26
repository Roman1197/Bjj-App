import type { ExistingTechnique } from './import';
import { authoredFields, planRecord, plainText } from './import';
import type { CurriculumRecord } from './parse';

const record: CurriculumRecord = {
  file: 'white-belt-03-passing-top-control.md',
  belt: 'white',
  batch: 3,
  number: 7,
  name: 'Knee Cut Pass',
  slug: 'knee-cut-pass',
  type: 'PASS',
  level: 'FUNDAMENTAL',
  ruleset: 'BOTH',
  positionSlug: 'half-guard',
  positionText: 'Half guard, top',
  steps: ['Win the underhook.', 'Slide the knee.', 'Settle.'],
  goldenRule: 'Win the upper body before you cut.',
};

/** A row exactly as the curriculum would have written it. */
function row(overrides: Partial<ExistingTechnique> = {}): ExistingTechnique {
  const { positionSlug, ...fields } = authoredFields(record);
  return {
    id: 'id-1',
    slug: record.slug,
    ...fields,
    positionSlug,
    status: 'DRAFT',
    publishedAt: null,
    tagSlugs: ['curriculum', 'white-belt'],
    ...overrides,
  };
}

describe('planRecord', () => {
  it('creates missing techniques with every authored field', () => {
    const plan = planRecord(record, null, false);
    expect(plan.action).toBe('create');
    expect(plan.write).toEqual(authoredFields(record));
    expect(plan.publish).toBe(false);
  });

  it('creates published techniques only for belts being published', () => {
    expect(planRecord(record, null, true).publish).toBe(true);
  });

  describe('rows the curriculum created', () => {
    it('leaves an identical row alone', () => {
      expect(planRecord(record, row(), false).action).toBe('unchanged');
    });

    it('writes only the fields that changed', () => {
      const plan = planRecord(
        { ...record, steps: [...record.steps, 'A fourth step.'] },
        row(),
        false,
      );
      expect(plan.action).toBe('update');
      expect(Object.keys(plan.write)).toEqual(['body']);
    });

    it('publishes a draft when its belt is published', () => {
      expect(planRecord(record, row({ status: 'DRAFT' }), true).publish).toBe(true);
    });

    it('never touches a row that is already published, archived or in review', () => {
      for (const status of ['PUBLISHED', 'ARCHIVED', 'IN_REVIEW'] as const) {
        expect(planRecord(record, row({ status }), true)).toMatchObject({
          action: 'unchanged',
          publish: false,
        });
      }
    });

    it('moves the belt tag when a record moves belts', () => {
      const plan = planRecord({ ...record, belt: 'blue', level: 'INTERMEDIATE' }, row(), false);
      expect(plan).toMatchObject({ addBeltTag: true, removeBeltTags: ['white-belt'] });
      expect(plan.write).toEqual({ level: 'INTERMEDIATE' });
    });
  });

  describe('rows the curriculum did not create', () => {
    // The seed's demonstration knee cut: INTERMEDIATE, its own key details, no body, no tags.
    const seeded = row({
      level: 'INTERMEDIATE',
      keyDetails: ['Kill the underhook battle first'],
      body: null,
      status: 'PUBLISHED',
      tagSlugs: [],
    });

    it('fills empty fields and keeps everything else as it is', () => {
      const plan = planRecord(record, seeded, true);
      expect(plan.action).toBe('fill');
      expect(Object.keys(plan.write)).toEqual(['body']);
      expect(plan.kept.map((k) => k.field)).toEqual(['level', 'keyDetails']);
      expect(plan.kept[0]).toEqual({
        field: 'level',
        database: 'INTERMEDIATE',
        curriculum: 'FUNDAMENTAL',
      });
    });

    it('adds the belt tag but never publishes or claims the row', () => {
      const plan = planRecord(record, seeded, true);
      expect(plan).toMatchObject({ publish: false, addBeltTag: true, removeBeltTags: [] });
    });

    it('does nothing once the gaps are filled', () => {
      const filled = { ...seeded, body: authoredFields(record).body, tagSlugs: ['white-belt'] };
      expect(planRecord(record, filled, true).action).toBe('unchanged');
    });
  });
});

describe('plainText', () => {
  it('strips the emphasis golden rules use, since keyDetails is shown as plain text', () => {
    expect(plainText('Trap the arm _and_ the leg on the **same** side.')).toBe(
      'Trap the arm and the leg on the same side.',
    );
  });

  it('leaves underscores inside words alone', () => {
    expect(plainText('snake_case_name')).toBe('snake_case_name');
  });

  it('is what authoredFields writes to keyDetails', () => {
    const fields = authoredFields({ ...record, goldenRule: 'Posture _is_ the defense.' });
    expect(fields.keyDetails).toEqual(['Posture is the defense.']);
  });
});
