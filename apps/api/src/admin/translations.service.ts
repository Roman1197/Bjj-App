import { Injectable } from '@nestjs/common';
import {
  ContentLocale,
  type AdminPage,
  type AdminTranslationRow,
  type TranslationInput,
  type TranslationQuery,
} from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from './audit.service';

const LOCALES = ContentLocale.options;

/** One English text and the places it appears. */
export interface SourceText {
  source: string;
  where: string[];
}

/**
 * Gathers texts in order, merging repeats: the same "Closed Guard" is a position name and a
 * drill title, and it needs translating once.
 */
export class SourceCollector {
  private readonly byText = new Map<string, SourceText>();

  add(text: string | null | undefined, where: string): void {
    const source = text?.trim();
    if (!source) return;
    const existing = this.byText.get(source);
    if (existing) {
      if (existing.where.length < 5 && !existing.where.includes(where)) existing.where.push(where);
    } else {
      this.byText.set(source, { source, where: [where] });
    }
  }

  list(): SourceText[] {
    return [...this.byText.values()];
  }
}

@Injectable()
export class TranslationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Every piece of English content the app shows, from the database as it is now. */
  async sources(): Promise<SourceText[]> {
    const [techniques, positions, programs, drills] = await Promise.all([
      this.prisma.technique.findMany({
        where: { deletedAt: null },
        orderBy: { name: 'asc' },
        select: { name: true, summary: true, keyDetails: true, commonMistakes: true },
      }),
      this.prisma.position.findMany({
        orderBy: { sortOrder: 'asc' },
        select: { name: true, description: true },
      }),
      this.prisma.program.findMany({
        orderBy: { title: 'asc' },
        select: {
          title: true,
          subtitle: true,
          description: true,
          modules: {
            orderBy: { sortOrder: 'asc' },
            select: {
              title: true,
              summary: true,
              lessons: { orderBy: { sortOrder: 'asc' }, select: { title: true, notes: true } },
            },
          },
        },
      }),
      this.prisma.drill.findMany({
        orderBy: [{ kind: 'asc' }, { sortOrder: 'asc' }],
        select: { title: true, steps: true },
      }),
    ]);

    const c = new SourceCollector();
    for (const t of techniques) {
      c.add(t.name, `Technique · ${t.name}`);
      c.add(t.summary, `Technique · ${t.name} · summary`);
      t.keyDetails.forEach((d) => c.add(d, `Technique · ${t.name} · key detail`));
      t.commonMistakes.forEach((d) => c.add(d, `Technique · ${t.name} · mistake`));
    }
    for (const p of positions) {
      c.add(p.name, `Position · ${p.name}`);
      c.add(p.description, `Position · ${p.name} · description`);
    }
    for (const p of programs) {
      c.add(p.title, `Program · ${p.title}`);
      c.add(p.subtitle, `Program · ${p.title} · subtitle`);
      c.add(p.description, `Program · ${p.title} · description`);
      for (const m of p.modules) {
        c.add(m.title, `Program · ${p.title} · module`);
        c.add(m.summary, `Program · ${p.title} · ${m.title}`);
        for (const l of m.lessons) {
          c.add(l.title, `Program · ${p.title} · lesson`);
          c.add(l.notes, `Program · ${p.title} · ${l.title} · notes`);
        }
      }
    }
    for (const d of drills) {
      c.add(d.title, `Drill · ${d.title}`);
      const steps = Array.isArray(d.steps) ? (d.steps as Array<{ caption?: unknown }>) : [];
      steps.forEach((s, i) =>
        c.add(
          typeof s.caption === 'string' ? s.caption : null,
          `Drill · ${d.title} · step ${i + 1}`,
        ),
      );
    }
    return c.list();
  }

  private async table(): Promise<Map<string, Partial<Record<ContentLocale, string>>>> {
    const rows = await this.prisma.contentTranslation.findMany({
      select: { locale: true, source: true, text: true },
    });
    const table = new Map<string, Partial<Record<ContentLocale, string>>>();
    for (const r of rows) {
      const entry = table.get(r.source) ?? {};
      entry[r.locale as ContentLocale] = r.text;
      table.set(r.source, entry);
    }
    return table;
  }

  async list(query: TranslationQuery): Promise<AdminPage<AdminTranslationRow>> {
    const [sources, table] = await Promise.all([this.sources(), this.table()]);
    const q = query.q?.toLowerCase();
    const rows = sources
      .map((s): AdminTranslationRow => {
        const t = table.get(s.source) ?? {};
        return {
          ...s,
          translations: Object.fromEntries(
            LOCALES.map((l) => [l, t[l] ?? null]),
          ) as AdminTranslationRow['translations'],
        };
      })
      .filter((r) => !query.missing || r.translations[query.missing] === null)
      .filter(
        (r) =>
          !q ||
          r.source.toLowerCase().includes(q) ||
          r.where.some((w) => w.toLowerCase().includes(q)) ||
          Object.values(r.translations).some((t) => t?.toLowerCase().includes(q)),
      );
    const start = (query.page - 1) * query.pageSize;
    return {
      items: rows.slice(start, start + query.pageSize),
      total: rows.length,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async missingCounts(): Promise<{ total: number; missing: Record<ContentLocale, number> }> {
    const [sources, table] = await Promise.all([this.sources(), this.table()]);
    const missing = Object.fromEntries(
      LOCALES.map((l) => [l, sources.filter((s) => !table.get(s.source)?.[l]).length]),
    ) as Record<ContentLocale, number>;
    return { total: sources.length, missing };
  }

  /** An empty text removes the translation, so the app falls back to the English. */
  async save(actorId: string, input: TranslationInput): Promise<void> {
    const where = { locale_source: { locale: input.locale, source: input.source } };
    if (!input.text) {
      await this.prisma.contentTranslation.deleteMany({
        where: { locale: input.locale, source: input.source },
      });
    } else {
      await this.prisma.contentTranslation.upsert({
        where,
        create: { locale: input.locale, source: input.source, text: input.text },
        update: { text: input.text },
      });
    }
    await this.audit.record(
      actorId,
      input.text ? 'translation.save' : 'translation.delete',
      `translation:${input.locale}`,
      {
        source: input.source.slice(0, 200),
      },
    );
  }

  /** What the app downloads: every translation for one language, keyed by the English. */
  async forLocale(locale: ContentLocale): Promise<Record<string, string>> {
    const rows = await this.prisma.contentTranslation.findMany({
      where: { locale },
      select: { source: true, text: true },
    });
    return Object.fromEntries(rows.map((r) => [r.source, r.text]));
  }
}
