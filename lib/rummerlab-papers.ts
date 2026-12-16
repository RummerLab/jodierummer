export interface RummerlabPaper {
  filename: string;
  name: string;
  year: number | null;
  url: string;
  title?: string;
  authors?: string[];
  journal?: string;
  book?: string;
  doi?: string;
  abstract?: string;
  published?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  scholar_pub_id?: string;
  detailUrl?: string;
}

interface RummerlabPapersPage {
  total?: number;
  limit?: number;
  papers?: unknown[];
}

export const RUMMERLAB_ORIGIN = 'https://rummerlab.com';
export const DEFAULT_FEATURED_LIMIT = 5;
export const JODIE_SCHOLAR_ID = 'ynWS968AAAAJ';

const PAPERS_REVALIDATE_SECONDS = 3600;
const HTML_TAG_BODY_PATTERN = /^\/?[a-z][a-z0-9:_-]*(?:\s[^<>]*)?\/?$/i;

const HTML_ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&lt;': '<',
  '&gt;': '>',
};

export const stripHtmlTags = (value: string): string => {
  let result = '';
  let index = 0;

  while (index < value.length) {
    if (value[index] === '<') {
      const closeIndex = value.indexOf('>', index + 1);
      if (closeIndex !== -1) {
        const tagBody = value.slice(index + 1, closeIndex);
        if (HTML_TAG_BODY_PATTERN.test(tagBody)) {
          index = closeIndex + 1;
          continue;
        }
      }
    }
    result += value[index];
    index += 1;
  }

  return result;
};

export const plainText = (value: string | undefined): string => {
  if (!value) {
    return '';
  }

  return stripHtmlTags(value)
    .replace(
      /&(?:nbsp|amp|quot|#39|apos|lt|gt);/gi,
      (entity) => HTML_ENTITIES[entity.toLowerCase()] ?? entity,
    )
    .replace(/\s+/g, ' ')
    .trim();
};

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

export const isRummerlabPaper = (value: unknown): value is RummerlabPaper => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const paper = value as Partial<RummerlabPaper>;
  return (
    isNonEmptyString(paper.filename) &&
    isNonEmptyString(paper.name) &&
    isNonEmptyString(paper.url) &&
    (paper.year === null || typeof paper.year === 'number' || paper.year === undefined)
  );
};

const fetchPapersJson = async (path: string): Promise<RummerlabPapersPage | null> => {
  try {
    const response = await fetch(`${RUMMERLAB_ORIGIN}${path}`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: PAPERS_REVALIDATE_SECONDS },
    });

    if (!response.ok) {
      console.error(`Failed to fetch RummerLab papers: ${response.status} ${response.statusText}`);
      return null;
    }

    return (await response.json()) as RummerlabPapersPage;
  } catch (error) {
    console.error('Error fetching RummerLab papers:', error);
    return null;
  }
};

const asPapers = (page: RummerlabPapersPage | null): RummerlabPaper[] => {
  if (!page || !Array.isArray(page.papers)) {
    return [];
  }
  return page.papers.filter(isRummerlabPaper);
};

export const getRummerlabPapers = async (): Promise<RummerlabPaper[]> => {
  return asPapers(await fetchPapersJson('/api/papers'));
};

export const getRummerlabFeaturedPapers = async (
  limit = DEFAULT_FEATURED_LIMIT,
): Promise<RummerlabPaper[]> => {
  const parsedLimit = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : DEFAULT_FEATURED_LIMIT;
  const featured = asPapers(
    await fetchPapersJson(`/api/papers/featured?limit=${encodeURIComponent(String(parsedLimit))}`),
  );

  if (featured.length > 0) {
    return featured.slice(0, parsedLimit);
  }

  const papers = await getRummerlabPapers();
  return papers.slice(0, parsedLimit);
};

export const findRummerlabPaper = (
  papers: RummerlabPaper[],
  filenameIncludes: string,
): RummerlabPaper | undefined => {
  const needle = filenameIncludes.toLowerCase();
  return papers.find((paper) => paper.filename.toLowerCase().includes(needle));
};

export const getPaperDisplayTitle = (paper: RummerlabPaper): string =>
  plainText(paper.title?.trim() || paper.name);
