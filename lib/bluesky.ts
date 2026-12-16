import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { unstable_cache } from 'next/cache';

export interface BlueskyPost {
  text: string;
  repostText?: string;
  createdAt: string;
  uri: string;
  cid: string;
  indexedAt: string;
  replyCount: number;
  repostCount: number;
  likeCount: number;
  isRepost: boolean;
  author: {
    handle: string;
    did: string;
  };
  originalUri?: string;
  aspectRatio?: {
    width: number;
    height: number;
  };
  embed?: {
    images?: Array<{
      thumb: string;
      fullsize: string;
      alt: string;
    }>;
    external?: {
      uri: string;
      title: string;
      description: string;
      thumb?: string;
    };
    video?: {
      thumb?: string;
      uri: string;
      title?: string;
    };
  };
  extractedUrl?: string;
}

interface BlueskyCacheFile {
  posts?: BlueskyPost[];
}

interface FacetFeature {
  $type: string;
  uri?: string;
}

interface Facet {
  features?: FacetFeature[];
}

interface PostRecord {
  reply?: unknown;
  text?: string;
  facets?: Facet[];
  createdAt?: string;
}

interface FeedImage {
  thumb: string;
  fullsize: string;
  alt?: string;
}

interface FeedEmbed {
  $type?: string;
  images?: FeedImage[];
  external?: {
    uri: string;
    title: string;
    description: string;
    thumb?: string;
  };
  media?: FeedEmbed;
  playlist?: string;
  thumbnail?: string;
  alt?: string;
  aspectRatio?: {
    width: number;
    height: number;
  };
}

interface FeedItem {
  reason?: { $type?: string };
  post: {
    uri: string;
    cid: string;
    indexedAt: string;
    replyCount?: number;
    repostCount?: number;
    likeCount?: number;
    author: { handle: string; did: string };
    record: PostRecord;
    embed?: FeedEmbed;
  };
}

const ACTOR = 'physiologyfish.bsky.social';
const PUBLIC_FEED_URL = 'https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed';
const CACHE_PATH = path.join(process.cwd(), 'data', 'bluesky-posts.json');
const HOME_FEED_LIMIT = 20;

const extractUrl = (text: string, facets?: Facet[]): string | undefined => {
  if (facets?.length) {
    for (const facet of facets) {
      for (const feature of facet.features ?? []) {
        if (feature.$type === 'app.bsky.richtext.facet#mention') continue;
        if (feature.$type === 'app.bsky.richtext.facet#link' && feature.uri) {
          if (feature.uri.includes('bsky.social') || feature.uri.includes('bsky.app')) {
            continue;
          }
          return feature.uri;
        }
      }
    }
  }

  const matches = text.match(/(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/[^\s]*)?/g);
  let url = matches?.[0];
  if (!url) return undefined;
  if (url.includes('bsky.app') || url.includes('.bsky.social')) return undefined;
  if (!url.startsWith('http')) url = `https://${url}`;
  try {
    new URL(url);
    return url;
  } catch {
    return undefined;
  }
};

const mapLiveFeedItem = (item: FeedItem): BlueskyPost | null => {
  const record = item.post.record ?? {};
  if (record.reply) return null;

  const embed = item.post.embed;
  const mediaEmbed =
    embed?.$type === 'app.bsky.embed.recordWithMedia#view'
      ? embed.media
      : embed;
  const text = record.text || '';
  const isRepost = item.reason?.$type === 'app.bsky.feed.defs#reasonRepost';

  let external;
  if (mediaEmbed?.external?.uri) {
    const uri = mediaEmbed.external.uri;
    if (!uri.includes('.bsky.social') && !uri.includes('bsky.app')) {
      external = {
        uri,
        title: mediaEmbed.external.title,
        description: mediaEmbed.external.description,
        thumb: mediaEmbed.external.thumb,
      };
    }
  }

  let video;
  if (mediaEmbed?.$type === 'app.bsky.embed.video#view' && mediaEmbed.playlist) {
    video = {
      thumb: mediaEmbed.thumbnail,
      uri: mediaEmbed.playlist,
      title: mediaEmbed.alt || 'Video',
    };
  }

  const aspectRatio = mediaEmbed?.aspectRatio ?? embed?.aspectRatio;
  const extractedUrl = external?.uri || extractUrl(text, record.facets);

  return {
    text,
    createdAt: record.createdAt || item.post.indexedAt,
    uri: item.post.uri,
    cid: item.post.cid,
    indexedAt: item.post.indexedAt,
    replyCount: item.post.replyCount || 0,
    repostCount: item.post.repostCount || 0,
    likeCount: item.post.likeCount || 0,
    isRepost,
    author: {
      handle: item.post.author.handle,
      did: item.post.author.did,
    },
    ...(aspectRatio ? { aspectRatio } : {}),
    ...(mediaEmbed?.images || external || video
      ? {
          embed: {
            ...(mediaEmbed?.images
              ? {
                  images: mediaEmbed.images.map((image) => ({
                    thumb: image.thumb,
                    fullsize: image.fullsize,
                    alt: image.alt || '',
                  })),
                }
              : {}),
            ...(external ? { external } : {}),
            ...(video ? { video } : {}),
          },
        }
      : {}),
    ...(extractedUrl ? { extractedUrl } : {}),
  };
};

export const getCachedBlueskyPosts = async (): Promise<BlueskyPost[]> => {
  try {
    const raw = await readFile(CACHE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as BlueskyCacheFile;
    return Array.isArray(parsed.posts) ? parsed.posts : [];
  } catch (error) {
    console.error('Error reading Bluesky cache:', error);
    return [];
  }
};

const fetchLiveBlueskyPosts = async (): Promise<BlueskyPost[]> => {
  const url = new URL(PUBLIC_FEED_URL);
  url.searchParams.set('actor', ACTOR);
  url.searchParams.set('limit', String(HOME_FEED_LIMIT));
  url.searchParams.set('filter', 'posts_no_replies');

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`Bluesky feed request failed: ${response.status}`);
  }

  const page = (await response.json()) as { feed?: FeedItem[] };
  return (page.feed ?? [])
    .map(mapLiveFeedItem)
    .filter((post): post is BlueskyPost => post !== null);
};

const isLocalBlueskyAsset = (value?: string): value is string =>
  typeof value === 'string' && value.startsWith('/images/bluesky/');

const preserveCachedMedia = (
  livePost: BlueskyPost,
  cachedPost?: BlueskyPost,
): BlueskyPost => {
  if (!livePost.embed || !cachedPost?.embed) return livePost;

  const cachedImages = cachedPost.embed.images;
  const images = livePost.embed.images?.map((image, index) => {
    const cachedImage = cachedImages?.[index];
    if (!cachedImage) return image;
    return {
      ...image,
      thumb: isLocalBlueskyAsset(cachedImage.thumb) ? cachedImage.thumb : image.thumb,
      fullsize: isLocalBlueskyAsset(cachedImage.fullsize)
        ? cachedImage.fullsize
        : image.fullsize,
    };
  });

  const external = livePost.embed.external
    ? {
        ...livePost.embed.external,
        thumb: isLocalBlueskyAsset(cachedPost.embed.external?.thumb)
          ? cachedPost.embed.external.thumb
          : livePost.embed.external.thumb,
      }
    : undefined;

  const video = livePost.embed.video
    ? {
        ...livePost.embed.video,
        thumb: isLocalBlueskyAsset(cachedPost.embed.video?.thumb)
          ? cachedPost.embed.video.thumb
          : livePost.embed.video.thumb,
      }
    : undefined;

  return {
    ...livePost,
    embed: {
      ...livePost.embed,
      ...(images ? { images } : {}),
      ...(external ? { external } : {}),
      ...(video ? { video } : {}),
    },
  };
};

const mergeLiveWithCache = (
  live: BlueskyPost[],
  cached: BlueskyPost[],
): BlueskyPost[] => {
  const merged = new Map<string, BlueskyPost>();
  for (const post of cached) {
    merged.set(post.uri, post);
  }
  for (const post of live) {
    merged.set(post.uri, preserveCachedMedia(post, merged.get(post.uri)));
  }

  return [...merged.values()].toSorted(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
};

export const getBlueskyPosts = unstable_cache(
  async (): Promise<BlueskyPost[]> => {
    const cached = await getCachedBlueskyPosts();

    try {
      const live = await fetchLiveBlueskyPosts();
      return mergeLiveWithCache(live, cached).slice(0, HOME_FEED_LIMIT);
    } catch (error) {
      console.error('Error fetching live Bluesky posts:', error);
      return cached.slice(0, HOME_FEED_LIMIT);
    }
  },
  ['bluesky-posts'],
  {
    revalidate: 86400,
    tags: ['bluesky'],
  },
);
