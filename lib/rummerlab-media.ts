import { RUMMERLAB_ORIGIN } from '@/lib/rummerlab-papers';

export interface RummerlabMediaSource {
  name: string;
  url?: string;
  title?: string;
}

export interface RummerlabMediaItem {
  type: 'article' | 'interview' | 'podcast' | 'press';
  source: string;
  title: string;
  description: string;
  url?: string;
  date: string;
  sources?: RummerlabMediaSource[];
  image?: {
    url: string;
    alt: string;
  };
}

interface RummerlabMediaPage {
  total?: number;
  media?: RummerlabMediaItem[];
}

const MEDIA_SITE = 'jodierummer';
const MEDIA_REVALIDATE_SECONDS = 86400;

const isMediaItem = (value: unknown): value is RummerlabMediaItem => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const item = value as Partial<RummerlabMediaItem>;
  return (
    typeof item.type === 'string' &&
    typeof item.source === 'string' &&
    typeof item.title === 'string' &&
    typeof item.description === 'string' &&
    typeof item.date === 'string'
  );
};

export const getRummerlabMediaForSite = async (): Promise<RummerlabMediaItem[]> => {
  try {
    const response = await fetch(
      `${RUMMERLAB_ORIGIN}/api/media?site=${encodeURIComponent(MEDIA_SITE)}`,
      {
        headers: { Accept: 'application/json' },
        next: { revalidate: MEDIA_REVALIDATE_SECONDS },
      },
    );

    if (!response.ok) {
      console.error(
        `Failed to fetch RummerLab media: ${response.status} ${response.statusText}`,
      );
      return [];
    }

    const page = (await response.json()) as RummerlabMediaPage;
    if (!page || !Array.isArray(page.media)) {
      return [];
    }

    return page.media.filter(isMediaItem);
  } catch (error) {
    console.error('Error fetching RummerLab media:', error);
    return [];
  }
};

export const formatMediaDate = (isoDate: string): string => {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

export const isAudioMediaUrl = (url: string): boolean => {
  return /\.(m4a|mp3|aac|wav|ogg)(\?|#|$)/i.test(url);
};

/** Prefer same-origin paths for assets hosted on this site. */
export const toSiteMediaHref = (url: string): string => {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'jodierummer.com' || parsed.hostname === 'www.jodierummer.com') {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    return url;
  }

  return url;
};

export const getMediaOutletLinks = (
  item: RummerlabMediaItem,
): RummerlabMediaSource[] => {
  const primary: RummerlabMediaSource = {
    name: item.source,
    url: item.url,
    title: item.title,
  };
  const outlets = [primary, ...(item.sources ?? [])];
  const seen = new Set<string>();

  return outlets.filter((outlet) => {
    if (!outlet.url) {
      return false;
    }
    const key = `${outlet.name}::${outlet.url}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
};
