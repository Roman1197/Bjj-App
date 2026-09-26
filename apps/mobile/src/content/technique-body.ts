/**
 * Turns a technique's `body` into blocks the technique screen can render.
 *
 * `body` is markdown (see the column's comment in schema.prisma). The curriculum importer
 * always writes the same shape: a `**Position:** ...` line, then numbered steps. Bodies
 * written any other way still render: numbered lines become steps and everything else a
 * paragraph. This is deliberately not a markdown renderer. Steps, labels and emphasis are all
 * the screen needs, and a markdown dependency would be far heavier than this.
 */

export interface Inline {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export type BodyBlock =
  | { kind: 'label'; label: string; value: Inline[] }
  | { kind: 'step'; number: number; text: Inline[] }
  | { kind: 'paragraph'; text: Inline[] };

const LABEL = /^\*\*([^*]+?):\*\*\s*(.+)$/;
const STEP = /^(\d+)[.)]\s+(.+)$/;
const BULLET = /^[-*]\s+(.+)$/;
const HEADING = /^#{1,6}\s+(.+)$/;

export function parseBody(body: string | null | undefined): BodyBlock[] {
  if (!body) return [];

  const blocks: BodyBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length > 0)
      blocks.push({ kind: 'paragraph', text: parseInline(paragraph.join(' ')) });
    paragraph = [];
  };

  for (const raw of body.split('\n')) {
    const line = raw.trim();
    if (line === '') {
      flush();
      continue;
    }

    const label = LABEL.exec(line);
    const step = STEP.exec(line);
    const bullet = BULLET.exec(line);
    const heading = HEADING.exec(line);

    if (label) {
      flush();
      blocks.push({ kind: 'label', label: label[1]!.trim(), value: parseInline(label[2]!) });
    } else if (step) {
      flush();
      blocks.push({ kind: 'step', number: Number(step[1]), text: parseInline(step[2]!) });
    } else if (bullet) {
      flush();
      blocks.push({ kind: 'paragraph', text: parseInline(`• ${bullet[1]!}`) });
    } else if (heading) {
      flush();
      blocks.push({ kind: 'paragraph', text: [{ text: stripEmphasis(heading[1]!), bold: true }] });
    } else {
      // Consecutive lines are one paragraph, as in markdown.
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

// **bold**, and _italic_ only between non-word characters so snake_case survives. No
// lookbehind: Hermes has only recently supported it, and the prefix group does the same job.
const EMPHASIS = /\*\*([^*]+)\*\*|(^|[^A-Za-z0-9])_([^_]+)_(?=[^A-Za-z0-9]|$)/g;

export function parseInline(text: string): Inline[] {
  const parts: Inline[] = [];
  const push = (part: Inline) => {
    if (part.text) parts.push(part);
  };

  let last = 0;
  for (const match of text.matchAll(EMPHASIS)) {
    const start = match.index ?? 0;
    if (match[1] !== undefined) {
      push({ text: text.slice(last, start) });
      push({ text: match[1], bold: true });
    } else {
      push({ text: text.slice(last, start) + (match[2] ?? '') });
      push({ text: match[3]!, italic: true });
    }
    last = start + match[0].length;
  }
  push({ text: text.slice(last) });
  return parts;
}

/** Plain text, for accessibility labels. */
export function plainText(parts: Inline[]): string {
  return parts.map((p) => p.text).join('');
}

function stripEmphasis(text: string): string {
  return plainText(parseInline(text));
}
