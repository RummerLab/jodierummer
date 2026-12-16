import { mkdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ACTOR = 'physiologyfish.bsky.social';
const API = 'https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed';
const DATA_PATH = path.join(ROOT, 'data', 'bluesky-posts.json');
const IMAGE_DIR = path.join(ROOT, 'public', 'images', 'bluesky');
const PAGE_LIMIT = 100;

const exists = async (filePath) => {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
};

const slugFromUri = (uri) => {
  const rkey = uri.split('/').pop() || 'post';
  return rkey.replace(/[^a-zA-Z0-9_-]/g, '');
};

const extensionFromContentType = (contentType, url) => {
  if (contentType?.includes('png')) return 'png';
  if (contentType?.includes('webp')) return 'webp';
  if (contentType?.includes('gif')) return 'gif';
  if (url?.includes('.png')) return 'png';
  if (url?.includes('.webp')) return 'webp';
  return 'jpg';
};

const extractUrl = (text, facets) => {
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

  const matches = text?.match(/(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/[^\s]*)?/g);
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

const downloadImage = async (url, basename) => {
  if (!url) return undefined;
  const response = await fetch(url);
  if (!response.ok) {
    console.warn(`Failed to download ${url}: ${response.status}`);
    return undefined;
  }

  const ext = extensionFromContentType(response.headers.get('content-type'), url);
  const filename = `${basename}.${ext}`;
  const dest = path.join(IMAGE_DIR, filename);
  const buffer = Buffer.from(await response.arrayBuffer());
  await writeFile(dest, buffer);
  return `/images/bluesky/${filename}`;
};

const mapFeedItem = async (item) => {
  const post = item.post;
  const record = post.record ?? {};
  const isRepost = item.reason?.$type === 'app.bsky.feed.defs#reasonRepost';
  const embed = post.embed;
  const postText = record.text || '';
  const rkey = slugFromUri(post.uri);
  const date = (record.createdAt || post.indexedAt || '').slice(0, 10) || 'undated';

  let images;
  if (embed?.images?.length) {
    images = [];
    for (const [index, image] of embed.images.entries()) {
      const localFull = await downloadImage(
        image.fullsize,
        `${date}-${rkey}-${index + 1}-full`,
      );
      const localThumb = await downloadImage(
        image.thumb,
        `${date}-${rkey}-${index + 1}-thumb`,
      );
      images.push({
        thumb: localThumb || image.thumb,
        fullsize: localFull || image.fullsize,
        alt: image.alt || '',
      });
    }
  }

  let external;
  if (embed?.external?.uri) {
    const uri = embed.external.uri;
    if (!uri.includes('.bsky.social') && !uri.includes('bsky.app')) {
      const localThumb = embed.external.thumb
        ? await downloadImage(embed.external.thumb, `${date}-${rkey}-external`)
        : undefined;
      external = {
        uri,
        title: embed.external.title || '',
        description: embed.external.description || '',
        thumb: localThumb || embed.external.thumb,
      };
    }
  }

  let video;
  if (embed?.$type === 'app.bsky.embed.video#view' && (embed.playlist || embed.uri)) {
    const localThumb = embed.thumbnail
      ? await downloadImage(embed.thumbnail, `${date}-${rkey}-video`)
      : undefined;
    video = {
      thumb: localThumb || embed.thumbnail,
      uri: embed.playlist || embed.uri,
      title: embed.alt || 'Video',
    };
  }

  const extractedUrl =
    external?.uri || extractUrl(postText, record.facets);

  return {
    text: postText,
    createdAt: record.createdAt || post.indexedAt,
    uri: post.uri,
    cid: post.cid,
    indexedAt: post.indexedAt,
    replyCount: post.replyCount || 0,
    repostCount: post.repostCount || 0,
    likeCount: post.likeCount || 0,
    isRepost,
    author: {
      handle: post.author.handle,
      did: post.author.did,
    },
    ...(embed?.aspectRatio ? { aspectRatio: embed.aspectRatio } : {}),
    ...(images || external || video
      ? {
          embed: {
            ...(images ? { images } : {}),
            ...(external ? { external } : {}),
            ...(video ? { video } : {}),
          },
        }
      : {}),
    ...(extractedUrl ? { extractedUrl } : {}),
  };
};

const fetchAllFeedItems = async () => {
  const items = [];
  let cursor;

  do {
    const url = new URL(API);
    url.searchParams.set('actor', ACTOR);
    url.searchParams.set('limit', String(PAGE_LIMIT));
    url.searchParams.set('filter', 'posts_no_replies');
    if (cursor) url.searchParams.set('cursor', cursor);

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Bluesky feed request failed: ${response.status} ${response.statusText}`);
    }

    const page = await response.json();
    items.push(...(page.feed ?? []));
    cursor = page.cursor;
  } while (cursor);

  return items.filter((item) => !item.post?.record?.reply);
};

const main = async () => {
  await mkdir(path.dirname(DATA_PATH), { recursive: true });
  await mkdir(IMAGE_DIR, { recursive: true });

  try {
    const feed = await fetchAllFeedItems();
    const posts = [];
    for (const item of feed) {
      posts.push(await mapFeedItem(item));
    }

    const payload = {
      actor: ACTOR,
      downloadedAt: new Date().toISOString(),
      total: posts.length,
      posts,
    };
    await writeFile(DATA_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    console.log(`Wrote ${posts.length} Bluesky posts to data/bluesky-posts.json`);
  } catch (error) {
    if (await exists(DATA_PATH)) {
      console.warn('Bluesky download failed; keeping existing cache.', error);
      return;
    }
    throw error;
  }
};

await main();
