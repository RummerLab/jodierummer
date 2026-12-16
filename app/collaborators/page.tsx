import Link from 'next/link'
import { CollaboratorsMap } from '@/components/collaborators/CollaboratorsMap'
import {
  collaboratorRegions,
  getLocationsByRegion,
} from '@/data/collaborator-locations'
import { collaboratorsCatalog, getCollaboratorHref } from '@/data/collaborators'

export const metadata = {
  title: 'Collaborators',
  description:
    'Universities and research partners who collaborate with Dr. Jodie Rummer, mapped from Google Scholar coauthors and JCU Research Online.',
}

export default function CollaboratorsPage() {
  return (
    <div className="bg-white dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-6 py-16 sm:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Collaborators
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-300">
            Universities and research institutions Dr. Jodie Rummer has worked with, drawn from
            Google Scholar coauthors and JCU Research Online.
          </p>
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            See also{' '}
            <a
              href="https://scholar.google.ca/citations?hl=en&user=ynWS968AAAAJ"
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Scholar
            </a>
            {', '}
            <a
              href="https://researchonline.jcu.edu.au/view/jcu/CBA8B0D9ADB294061C51967BAC225DFA.html"
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              target="_blank"
              rel="noopener noreferrer"
            >
              JCU Research Online
            </a>
            {', and '}
            <a
              href="https://researchdata.edu.au/search/#!/rows=15/sort=score%20desc/class=collection/p=1/q=jodie%20rummer/"
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              target="_blank"
              rel="noopener noreferrer"
            >
              Research Data Australia
            </a>
            .
          </p>
        </div>

        <section className="mt-12" aria-labelledby="collaborators-map-heading">
          <h2
            id="collaborators-map-heading"
            className="mb-6 text-center text-2xl font-semibold text-slate-900 dark:text-white"
          >
            Global network
          </h2>
          <CollaboratorsMap />
        </section>

        <section className="mt-16" aria-labelledby="collaborators-institutions-heading">
          <h2
            id="collaborators-institutions-heading"
            className="text-2xl font-semibold text-slate-900 dark:text-white"
          >
            Institutions
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            {collaboratorRegions.map((region) => (
              <div
                key={region.id}
                className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800"
              >
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{region.title}</h3>
                <ul className="mt-4 space-y-2 text-slate-600 dark:text-slate-300">
                  {getLocationsByRegion(region.id).map((location) => (
                    <li key={location.university}>
                      {location.university}
                      <span className="text-slate-500 dark:text-slate-400"> · {location.country}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-16" aria-labelledby="collaborators-people-heading">
          <h2
            id="collaborators-people-heading"
            className="text-2xl font-semibold text-slate-900 dark:text-white"
          >
            Named collaborators
          </h2>
          <div className="mt-8 space-y-8">
            {collaboratorsCatalog.regions.map((region) => (
              <div
                key={region.id}
                className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800"
              >
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{region.title}</h3>
                <ul className="mt-4 space-y-2 text-slate-600 dark:text-slate-300">
                  {region.people.map((person) => {
                    const href = getCollaboratorHref(person)
                    return (
                      <li key={`${person.name}-${person.affiliation}`}>
                        {href ? (
                          <a
                            href={href}
                            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {person.name}
                          </a>
                        ) : (
                          <span className="font-medium text-slate-900 dark:text-white">{person.name}</span>
                        )}{' '}
                        <span>({person.affiliation})</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
          {collaboratorsCatalog.updatedFromScholarAt && (
            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Affiliations last refreshed from Google Scholar on {collaboratorsCatalog.updatedFromScholarAt}.
            </p>
          )}
        </section>

        <p className="mt-12 text-center text-sm text-slate-500 dark:text-slate-400">
          Meet the research group on the{' '}
          <Link
            href="/team"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Team
          </Link>{' '}
          page. RummerLab also maintains a collaborators directory at{' '}
          <Link
            href="https://rummerlab.com/collaborators"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
            target="_blank"
            rel="noopener noreferrer"
          >
            rummerlab.com/collaborators
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
