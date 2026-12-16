import Image from 'next/image';
import {
  formatMediaDate,
  getMediaOutletLinks,
  isAudioMediaUrl,
  toSiteMediaHref,
  type RummerlabMediaItem,
} from '@/lib/rummerlab-media';

const LOCAL_PRESS_IMAGES: Record<string, { src: string; alt: string }> = {
  'Cairns Post::2026-01-16': {
    src: '/images/media/2026-01-16-Cairns-Post.jpg',
    alt: 'Cairns Post article featuring Dr. Jodie Rummer',
  },
};

interface MediaCoverageCardProps {
  item: RummerlabMediaItem;
}

export function MediaCoverageCard({ item }: MediaCoverageCardProps) {
  const localImage =
    LOCAL_PRESS_IMAGES[`${item.source}::${item.date}`] ??
    (item.image?.url.startsWith('/')
      ? { src: item.image.url, alt: item.image.alt }
      : undefined);

  const audioHref =
    item.url && isAudioMediaUrl(item.url) ? toSiteMediaHref(item.url) : undefined;
  const outletLinks = getMediaOutletLinks(item).filter(
    (outlet) => !outlet.url || !isAudioMediaUrl(outlet.url),
  );
  const [primaryLink, ...syndicationLinks] = outletLinks;
  const showTitle = item.title !== `${item.source} coverage`;

  return (
    <article className="bg-slate-50 dark:bg-slate-900 rounded-xl p-6">
      <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
        {item.source}
      </h3>
      <p className="text-slate-600 dark:text-slate-400 mb-4">
        {formatMediaDate(item.date)}
      </p>
      {showTitle && (
        <p className="text-lg text-slate-800 dark:text-slate-200 mb-3">
          {item.title}
        </p>
      )}
      <p className="text-slate-700 dark:text-slate-300 mb-4">{item.description}</p>

      {localImage && (
        <div className="relative w-full aspect-4/3 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 mb-4">
          <Image
            src={localImage.src}
            alt={localImage.alt}
            fill
            className="object-contain"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        </div>
      )}

      {audioHref && (
        <audio
          controls
          preload="metadata"
          className="w-full mb-4"
          aria-label={`Listen to ${item.title}`}
        >
          <source src={audioHref} type="audio/mp4" />
          Your browser does not support the audio element.
        </audio>
      )}

      {primaryLink?.url && (
        <a
          href={toSiteMediaHref(primaryLink.url)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center text-blue-600 hover:text-blue-500 font-medium gap-2"
        >
          Read article on {primaryLink.name}
          <span aria-hidden="true">↗</span>
        </a>
      )}

      {syndicationLinks.length > 0 && (
        <div className="mt-4">
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
            Also covered by
          </p>
          <ul className="flex flex-wrap gap-2">
            {syndicationLinks.map((outlet) => (
              <li key={`${outlet.name}-${outlet.url}`}>
                <a
                  href={toSiteMediaHref(outlet.url!)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-full bg-white dark:bg-slate-800 px-3 py-1 text-sm text-blue-600 hover:text-blue-500 ring-1 ring-slate-200 dark:ring-slate-700"
                >
                  {outlet.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
