import type { PublicationListItem } from '@/lib/publications';

interface PublicationEntryProps {
  item: PublicationListItem;
}

export function PublicationEntry({ item }: PublicationEntryProps) {
  const titleHref = item.pdfUrl ?? item.doiUrl ?? item.publisherUrl;
  const hasLinks = Boolean(item.pdfUrl || item.doiUrl || item.publisherUrl);

  return (
    <article className="relative isolate">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
        {item.year ? <time dateTime={String(item.year)}>{item.year}</time> : null}
        {item.venue ? <span>{item.venue}</span> : null}
        {typeof item.citations === 'number' ? (
          <span>
            {item.citations} {item.citations === 1 ? 'citation' : 'citations'}
          </span>
        ) : null}
      </div>
      <h3 className="mt-3 text-lg font-semibold leading-6 text-slate-900 dark:text-white">
        {titleHref ? (
          <a
            href={titleHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-blue-600 dark:hover:text-blue-400"
          >
            {item.title}
          </a>
        ) : (
          item.title
        )}
      </h3>
      {item.authors ? (
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{item.authors}</p>
      ) : null}
      {hasLinks ? (
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {item.pdfUrl ? (
            <a
              href={item.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
            >
              PDF
            </a>
          ) : null}
          {item.doiUrl ? (
            <a
              href={item.doiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
            >
              DOI
            </a>
          ) : null}
          {item.publisherUrl ? (
            <a
              href={item.publisherUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
            >
              Publisher
            </a>
          ) : null}
        </p>
      ) : null}
    </article>
  );
}
