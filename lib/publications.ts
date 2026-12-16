import {
  getPaperDisplayTitle,
  type RummerlabPaper,
} from '@/lib/rummerlab-papers';
import type { RummerlabScholarPublication } from '@/lib/rummerlab-scholar';

export interface PublicationListItem {
  id: string;
  title: string;
  authors: string;
  venue: string;
  year: number | null;
  kind: 'journal' | 'book';
  doiUrl?: string;
  pdfUrl?: string;
  publisherUrl?: string;
  citations?: number;
}

const BOOK_VENUE_PATTERN =
  /\b(press|encyclopedia|encyclopaedia|edition|handbook|methods in|fish physiology)\b/i;

export const normalizeDoi = (value: string | undefined): string => {
  if (!value) {
    return '';
  }

  return value
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
    .toLowerCase();
};

export const plainText = (value: string | undefined): string => {
  if (!value) {
    return '';
  }

  return value
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
};

export const normalizeTitle = (value: string | undefined): string => {
  if (!value) {
    return '';
  }

  return plainText(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
};

export const toSafeHttpUrl = (value: string | undefined): string | undefined => {
  if (!value) {
    return undefined;
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
};

export const toRummerlabPdfUrl = (value: string | undefined): string | undefined => {
  const safe = toSafeHttpUrl(value);
  if (!safe) {
    return undefined;
  }

  const parsed = new URL(safe);
  if (parsed.hostname !== 'rummerlab.com' && parsed.hostname !== 'www.rummerlab.com') {
    return undefined;
  }
  if (!parsed.pathname.startsWith('/papers/')) {
    return undefined;
  }
  return safe;
};

export const toDoiUrl = (value: string | undefined): string | undefined => {
  const doi = normalizeDoi(value);
  if (!doi || /[<>"'\s]/.test(doi) || doi.includes('javascript:')) {
    return undefined;
  }
  return `https://doi.org/${encodeURI(doi)}`;
};

const paperYear = (paper: RummerlabPaper): number | null =>
  typeof paper.year === 'number' ? paper.year : null;

const scholarYear = (publication: RummerlabScholarPublication): number | null => {
  const raw = publication.bib.pub_year;
  const parsed = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

const paperAuthors = (paper: RummerlabPaper): string =>
  paper.authors?.filter(Boolean).join(', ') ?? '';

const scholarAuthors = (publication: RummerlabScholarPublication): string =>
  publication.bib.authors_standardised?.trim() ||
  publication.bib.author?.replace(/\s+and\s+/gi, ', ') ||
  '';

const paperVenue = (paper: RummerlabPaper): string =>
  paper.journal?.trim() || paper.book?.trim() || '';

const scholarVenue = (publication: RummerlabScholarPublication): string =>
  publication.bib.journal?.trim() || publication.bib.publisher?.trim() || '';

const isUsableScholarPublication = (publication: RummerlabScholarPublication): boolean => {
  return Boolean(
    publication.doi ||
      publication.pub_url ||
      publication.bib.pub_year ||
      publication.bib.journal ||
      publication.bib.publisher ||
      publication.bib.citation,
  );
};

const isBookPublication = (
  paper: RummerlabPaper | undefined,
  publication: RummerlabScholarPublication | undefined,
): boolean => {
  if (paper?.book) {
    return true;
  }
  if (paper?.journal) {
    return false;
  }

  const venue = publication ? scholarVenue(publication) : '';
  const citation = publication?.bib.citation ?? '';
  return BOOK_VENUE_PATTERN.test(venue) || /\bin:\s/i.test(citation);
};

const paperScore = (paper: RummerlabPaper): number => {
  let score = 0;
  if (paper.title) score += 4;
  if (paper.doi) score += 2;
  if (paper.scholar_pub_id) score += 2;
  if (paper.authors?.length) score += 1;
  score += Math.min(paper.filename.length, 80) / 80;
  return score;
};

export const dedupeRummerlabPapers = (papers: RummerlabPaper[]): RummerlabPaper[] => {
  const chosen = new Map<string, RummerlabPaper>();

  for (const paper of papers) {
    const key =
      paper.scholar_pub_id?.trim() ||
      normalizeDoi(paper.doi) ||
      normalizeTitle(getPaperDisplayTitle(paper)) ||
      paper.filename;
    const existing = chosen.get(key);
    if (!existing || paperScore(paper) > paperScore(existing)) {
      chosen.set(key, paper);
    }
  }

  return [...chosen.values()];
};

const indexPapers = (papers: RummerlabPaper[]) => {
  const byScholarId = new Map<string, RummerlabPaper>();
  const byDoi = new Map<string, RummerlabPaper>();
  const byTitle = new Map<string, RummerlabPaper>();

  for (const paper of papers) {
    if (paper.scholar_pub_id) {
      byScholarId.set(paper.scholar_pub_id, paper);
    }
    const doi = normalizeDoi(paper.doi);
    if (doi && !byDoi.has(doi)) {
      byDoi.set(doi, paper);
    }
    const title = normalizeTitle(getPaperDisplayTitle(paper));
    if (title && !byTitle.has(title)) {
      byTitle.set(title, paper);
    }
  }

  return { byScholarId, byDoi, byTitle };
};

const findMatchingPaper = (
  publication: RummerlabScholarPublication,
  indexes: ReturnType<typeof indexPapers>,
  usedFilenames: Set<string>,
): RummerlabPaper | undefined => {
  const candidates = [
    indexes.byScholarId.get(publication.author_pub_id),
    indexes.byDoi.get(normalizeDoi(publication.doi)),
    indexes.byTitle.get(normalizeTitle(publication.bib.title)),
  ];

  return candidates.find((paper) => paper && !usedFilenames.has(paper.filename));
};

const toListItem = (
  publication: RummerlabScholarPublication | undefined,
  paper: RummerlabPaper | undefined,
): PublicationListItem => {
  const title =
    plainText(publication?.bib.title) ||
    (paper ? plainText(getPaperDisplayTitle(paper)) : '') ||
    'Untitled publication';
  const year = publication ? scholarYear(publication) : paper ? paperYear(paper) : null;
  const doiUrl = toDoiUrl(publication?.doi || paper?.doi);
  const pdfUrl = toRummerlabPdfUrl(paper?.url);
  const publisherUrl = toSafeHttpUrl(publication?.pub_url);

  return {
    id: publication?.author_pub_id || paper?.filename || title,
    title,
    authors: plainText(publication ? scholarAuthors(publication) : paper ? paperAuthors(paper) : ''),
    venue: plainText(
      publication
        ? scholarVenue(publication) || (paper ? paperVenue(paper) : '')
        : paper
          ? paperVenue(paper)
          : '',
    ),
    year,
    kind: isBookPublication(paper, publication) ? 'book' : 'journal',
    doiUrl,
    pdfUrl,
    publisherUrl: publisherUrl && publisherUrl !== doiUrl ? publisherUrl : undefined,
    citations:
      typeof publication?.num_citations === 'number' && publication.num_citations > 0
        ? publication.num_citations
        : undefined,
  };
};

const comparePublications = (a: PublicationListItem, b: PublicationListItem): number => {
  const yearDiff = (b.year ?? 0) - (a.year ?? 0);
  if (yearDiff !== 0) {
    return yearDiff;
  }
  return a.title.localeCompare(b.title);
};

export const buildPublicationList = (
  papers: RummerlabPaper[],
  publications: RummerlabScholarPublication[],
): PublicationListItem[] => {
  const uniquePapers = dedupeRummerlabPapers(papers);
  const indexes = indexPapers(uniquePapers);
  const usedFilenames = new Set<string>();
  const items: PublicationListItem[] = [];

  for (const publication of publications) {
    if (!isUsableScholarPublication(publication)) {
      continue;
    }
    const paper = findMatchingPaper(publication, indexes, usedFilenames);
    if (paper) {
      usedFilenames.add(paper.filename);
    }
    items.push(toListItem(publication, paper));
  }

  for (const paper of uniquePapers) {
    if (!usedFilenames.has(paper.filename)) {
      items.push(toListItem(undefined, paper));
    }
  }

  return items.sort(comparePublications);
};

export const splitPublicationsByKind = (
  items: PublicationListItem[],
): { journalArticles: PublicationListItem[]; bookChapters: PublicationListItem[] } => ({
  journalArticles: items.filter((item) => item.kind === 'journal'),
  bookChapters: items.filter((item) => item.kind === 'book'),
});
