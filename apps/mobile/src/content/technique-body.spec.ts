import { parseBody, parseInline, plainText } from './technique-body';

describe('parseBody', () => {
  it('reads the shape the curriculum importer writes', () => {
    const body = [
      '**Position:** Mount, bottom',
      '',
      '1. Trap their wrist on one side.',
      '2. Plant both feet and bridge.',
      '3. Follow them over.',
    ].join('\n');

    expect(parseBody(body)).toEqual([
      { kind: 'label', label: 'Position', value: [{ text: 'Mount, bottom' }] },
      { kind: 'step', number: 1, text: [{ text: 'Trap their wrist on one side.' }] },
      { kind: 'step', number: 2, text: [{ text: 'Plant both feet and bridge.' }] },
      { kind: 'step', number: 3, text: [{ text: 'Follow them over.' }] },
    ]);
  });

  it('renders nothing for an empty body', () => {
    expect(parseBody(null)).toEqual([]);
    expect(parseBody('')).toEqual([]);
    expect(parseBody('\n\n')).toEqual([]);
  });

  it('keeps bodies written by hand readable', () => {
    const body = [
      '## Setup',
      'Break their posture',
      'with your legs.',
      '',
      '- Keep the elbows in',
    ].join('\n');
    expect(parseBody(body)).toEqual([
      { kind: 'paragraph', text: [{ text: 'Setup', bold: true }] },
      { kind: 'paragraph', text: [{ text: 'Break their posture with your legs.' }] },
      { kind: 'paragraph', text: [{ text: '• Keep the elbows in' }] },
    ]);
  });

  it('keeps the author’s step numbers', () => {
    expect(parseBody('4) Last step').map((b) => b.kind === 'step' && b.number)).toEqual([4]);
  });
});

describe('parseInline', () => {
  it('reads bold and italic emphasis', () => {
    expect(parseInline('Trap the arm _and_ the leg on the **same** side.')).toEqual([
      { text: 'Trap the arm ' },
      { text: 'and', italic: true },
      { text: ' the leg on the ' },
      { text: 'same', bold: true },
      { text: ' side.' },
    ]);
  });

  it('leaves underscores inside words alone', () => {
    expect(plainText(parseInline('see snake_case_names here'))).toBe('see snake_case_names here');
    expect(parseInline('see snake_case_names here')).toHaveLength(1);
  });

  it('reads emphasis at the start of the text', () => {
    expect(parseInline('_Never_ jump.')).toEqual([
      { text: 'Never', italic: true },
      { text: ' jump.' },
    ]);
  });
});
