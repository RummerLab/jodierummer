import Link from 'next/link'
import Script from 'next/script'
import { PublicationEntry } from '@/components/publications/PublicationEntry'
import {
  buildPublicationList,
  splitPublicationsByKind,
} from '@/lib/publications'
import {
  getPaperDisplayTitle,
  getRummerlabFeaturedPapers,
  getRummerlabPapers,
} from '@/lib/rummerlab-papers'
import { getRummerlabScholarPublications } from '@/lib/rummerlab-scholar'

export const revalidate = 3600

export const metadata = {
  title: "Publications - Dr. Jodie Rummer",
  description: "Academic publications, journal articles, and book chapters by Dr. Jodie Rummer on marine biology, fish physiology, and climate change impacts.",
  openGraph: {
    title: "Publications - Dr. Jodie Rummer",
    description: "Browse Dr. Jodie Rummer's academic publications and research papers in marine biology.",
    type: 'article',
  }
}

export default async function PublicationsPage() {
  const [featuredPapers, papers, scholarPublications] = await Promise.all([
    getRummerlabFeaturedPapers(),
    getRummerlabPapers(),
    getRummerlabScholarPublications(),
  ])

  const publicationItems = buildPublicationList(papers, scholarPublications)
  const { journalArticles, bookChapters } = splitPublicationsByKind(publicationItems)
  const freePdfCount = publicationItems.filter((item) => item.pdfUrl).length

  const categories = [
    { name: 'Publications', count: publicationItems.length },
    { name: 'Journal Articles', count: journalArticles.length },
    { name: 'Book Chapters', count: bookChapters.length },
    { name: 'Free PDFs', count: freePdfCount },
  ]

  return (
    <div className="bg-white dark:bg-slate-950">
      <div className="relative isolate overflow-hidden bg-linear-to-b from-blue-100/20 dark:from-blue-950/20">
        <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:px-8">
          <div className="mx-auto max-w-2xl lg:mx-0">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Publications
            </h1>
            <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-300">
              Dr. Rummer&apos;s research has been published in leading scientific journals, contributing to our understanding of marine biology, fish physiology, and climate change impacts. Free PDFs are hosted on RummerLab.
            </p>
          </div>
          <div className="mx-auto mt-16 max-w-2xl lg:mx-0">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((category) => (
                <div key={category.name} className="flex flex-col">
                  <dt className="text-base leading-7 text-slate-600 dark:text-slate-300">{category.name}</dt>
                  <dd className="text-3xl font-bold leading-9 tracking-tight text-slate-900 dark:text-white">
                    {category.count}
                  </dd>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div id="featured" className="mx-auto max-w-7xl px-6 lg:px-8 py-24 scroll-mt-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-8">
            Featured Publications
          </h2>
          {featuredPapers.length > 0 ? (
            <div className="space-y-6">
              {featuredPapers.map((paper) => (
                <article key={paper.filename} className="relative isolate">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {paper.year ? (
                      <time dateTime={String(paper.year)}>{paper.year}</time>
                    ) : null}
                    {paper.journal || paper.book ? <span>{paper.journal || paper.book}</span> : null}
                  </div>
                  <h3 className="mt-3 text-lg font-semibold leading-6 text-slate-900 dark:text-white">
                    <a href={paper.url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 dark:hover:text-blue-400">
                      {getPaperDisplayTitle(paper)}
                    </a>
                  </h3>
                  {paper.authors?.length ? (
                    <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                      {paper.authors.join(', ')}
                    </p>
                  ) : null}
                  <p className="mt-4 text-sm">
                    <a
                      href={paper.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      PDF
                    </a>
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Link
                href="https://rummerlab.com/publications"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-4 text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
              >
                View papers on RummerLab →
              </Link>
            </div>
          )}
        </div>
      </div>

      <div id="articles" className="mx-auto max-w-7xl px-6 lg:px-8 py-24 scroll-mt-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-8">
            Journal Articles
          </h2>
          {journalArticles.length > 0 ? (
            <div className="space-y-8">
              {journalArticles.map((item) => (
                <PublicationEntry key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Link
                href="https://scholar.google.ca/citations?hl=en&authuser=1&user=ynWS968AAAAJ"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-4 text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
              >
                View on Google Scholar →
              </Link>
            </div>
          )}
        </div>
      </div>

      <div id="books" className="bg-slate-50 dark:bg-slate-900 scroll-mt-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8 py-24">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-8">
              Book Chapters
            </h2>
            {bookChapters.length > 0 ? (
              <div className="space-y-8">
                {bookChapters.map((item) => (
                  <PublicationEntry key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Link
                  href="https://scholar.google.ca/citations?hl=en&authuser=1&user=ynWS968AAAAJ"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-4 text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  View on Google Scholar →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <Script id="schema-publications" type="application/ld+json">
        {JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          '@id': 'https://jodierummer.com/publications/#page',
          name: 'Publications by Dr. Jodie Rummer',
          description: 'Academic publications, journal articles, and book chapters by Dr. Jodie Rummer.',
          author: {
            '@id': 'https://jodierummer.com/#person'
          },
          hasPart: publicationItems.map((item) => ({
            '@type': item.kind === 'book' ? 'Chapter' : 'ScholarlyArticle',
            headline: item.title,
            datePublished: item.year ?? undefined,
            publisher: item.venue || undefined,
            url: item.pdfUrl ?? item.doiUrl ?? item.publisherUrl,
            sameAs: item.doiUrl,
          })),
        })}
      </Script>
    </div>
  )
}
