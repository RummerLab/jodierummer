import { JODIE_SCHOLAR_ID, RUMMERLAB_ORIGIN } from '@/lib/rummerlab-papers';

export interface RummerlabScholarBib {
  title?: string;
  author?: string;
  authors_standardised?: string;
  journal?: string;
  publisher?: string;
  pub_year?: number | string;
  volume?: string;
  number?: string;
  pages?: string;
  abstract?: string;
  citation?: string;
}

export interface RummerlabScholarPublication {
  author_pub_id: string;
  bib: RummerlabScholarBib;
  doi?: string;
  doi_link?: string;
  pub_url?: string;
  num_citations?: number;
}

interface RummerlabScholarPublicationsPage {
  total?: number;
  limit?: number;
  offset?: number;
  publications?: unknown[];
}

const SCHOLAR_REVALIDATE_SECONDS = 3600;
const SCHOLAR_PUBLICATIONS_LIMIT = 200;
const MAX_SCHOLAR_PAGES = 20;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object';

const isScholarPublication = (value: unknown): value is RummerlabScholarPublication => {
  if (!isRecord(value) || typeof value.author_pub_id !== 'string' || !isRecord(value.bib)) {
    return false;
  }
  return typeof value.bib.title === 'string' && value.bib.title.trim().length > 0;
};

const fetchScholarJson = async (path: string): Promise<unknown> => {
  try {
    const response = await fetch(`${RUMMERLAB_ORIGIN}${path}`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: SCHOLAR_REVALIDATE_SECONDS },
    });

    if (!response.ok) {
      console.error(`Failed to fetch RummerLab Scholar data: ${response.status} ${response.statusText}`);
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching RummerLab Scholar data:', error);
    return null;
  }
};

export const getRummerlabScholarPublications = async (): Promise<RummerlabScholarPublication[]> => {
  const publications: RummerlabScholarPublication[] = [];
  let offset = 0;

  for (let pageIndex = 0; pageIndex < MAX_SCHOLAR_PAGES; pageIndex += 1) {
    const page = (await fetchScholarJson(
      `/api/scholar/${encodeURIComponent(JODIE_SCHOLAR_ID)}/publications?limit=${SCHOLAR_PUBLICATIONS_LIMIT}&offset=${offset}`,
    )) as RummerlabScholarPublicationsPage | null;

    if (!page || !Array.isArray(page.publications) || page.publications.length === 0) {
      break;
    }

    publications.push(...page.publications.filter(isScholarPublication));
    offset += page.publications.length;

    if (
      (typeof page.total === 'number' && offset >= page.total) ||
      page.publications.length < SCHOLAR_PUBLICATIONS_LIMIT
    ) {
      break;
    }
  }

  return publications;
};
