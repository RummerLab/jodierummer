'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AttributionControl,
  GlobeControl,
  Map,
  NavigationControl,
  Popup,
  setWorkerUrl,
  type Map as MapLibreMap,
  type MapLayerMouseEvent,
} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import './collaborators-map.css'
import {
  collaboratorLocations,
  getCollaboratorTotals,
  type CollaboratorLocation,
} from '@/data/collaborator-locations'
import { getCollaboratorHref, getCollaboratorsForInstitution } from '@/data/collaborators'

setWorkerUrl('/maplibre/maplibre-gl-worker.mjs')

const AUTO_ROTATE_INTERVAL = 12000
const ROTATION_DEGREES = 40
const DEFAULT_CENTER: [number, number] = [20, 10]
const DEFAULT_ZOOM = 1.35
const DEFAULT_PROJECTION = { type: 'globe' as const }

const buildPopupContent = (university: string, country: string, count: number): HTMLDivElement => {
  const container = document.createElement('div')

  const titleEl = document.createElement('div')
  titleEl.className = 'collaborators-popup-title'
  titleEl.textContent = university

  const subtitleEl = document.createElement('div')
  subtitleEl.className = 'collaborators-popup-subtitle'
  subtitleEl.textContent = country

  const metricEl = document.createElement('div')
  metricEl.className = 'collaborators-popup-metric'
  metricEl.textContent = `${count} collaborator${count === 1 ? '' : 's'} · click for details`

  container.append(titleEl, subtitleEl, metricEl)
  return container
}

export const CollaboratorsMap = () => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const rotationEnabledRef = useRef(true)
  const rotationHandlerRef = useRef<(() => void) | null>(null)
  const popupRef = useRef<Popup | null>(null)
  const handlePointEnterRef = useRef<((event: MapLayerMouseEvent) => void) | null>(null)
  const handlePointLeaveRef = useRef<(() => void) | null>(null)
  const handlePointClickRef = useRef<((event: MapLayerMouseEvent) => void) | null>(null)
  const clearRotationHandlerRef = useRef<(() => void) | null>(null)
  const scheduleRotationRef = useRef<(() => void) | null>(null)
  const [selectedLocation, setSelectedLocation] = useState<CollaboratorLocation | null>(null)

  const totals = useMemo(() => getCollaboratorTotals(), [])
  const selectedPeople = selectedLocation
    ? getCollaboratorsForInstitution(selectedLocation.university)
    : []

  useEffect(() => {
    rotationEnabledRef.current = true

    if (!mapContainerRef.current) return

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const clearPendingRotation = () => {
      if (!mapRef.current || !rotationHandlerRef.current) return
      mapRef.current.off('moveend', rotationHandlerRef.current)
      rotationHandlerRef.current = null
    }
    clearRotationHandlerRef.current = clearPendingRotation

    const scheduleRotation = () => {
      if (
        !mapRef.current ||
        !rotationEnabledRef.current ||
        prefersReducedMotion ||
        document.hidden
      ) {
        return
      }

      const mapInstance = mapRef.current
      const currentCenter = mapInstance.getCenter()

      const handleMoveEnd = () => {
        rotationHandlerRef.current = null
        if (!rotationEnabledRef.current) return
        scheduleRotation()
      }

      clearPendingRotation()
      rotationHandlerRef.current = handleMoveEnd
      mapInstance.once('moveend', handleMoveEnd)

      mapInstance.easeTo({
        center: [currentCenter.lng + ROTATION_DEGREES, currentCenter.lat],
        bearing: 0,
        pitch: 0,
        duration: AUTO_ROTATE_INTERVAL,
        easing: (t) => t,
      })
    }
    scheduleRotationRef.current = scheduleRotation

    const handleUserInteractionStart = () => {
      if (!rotationEnabledRef.current) return
      rotationEnabledRef.current = false
      clearPendingRotation()
      mapRef.current?.stop()
    }

    const collaboratorGeoJson = {
      type: 'FeatureCollection' as const,
      features: collaboratorLocations.map((location) => ({
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [location.lon, location.lat] as [number, number],
        },
        properties: {
          university: location.university,
          country: location.country,
          count: location.n,
          lon: location.lon,
          lat: location.lat,
          region: location.region,
        },
      })),
    }

    const map = new Map({
      container: mapContainerRef.current,
      style: 'https://maps.wanderstories.space/gl/dark-gl-style/style.json',
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      pitch: 0,
      bearing: 0,
      dragRotate: true,
      scrollZoom: false,
      attributionControl: false,
    })

    mapRef.current = map
    let isMapReady = false

    map.on('style.load', () => {
      map.setProjection(DEFAULT_PROJECTION)
      map.addSource('collaborators', {
        type: 'geojson',
        data: collaboratorGeoJson,
      })

      map.addLayer({
        id: 'collaborator-glow',
        type: 'circle',
        source: 'collaborators',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'count'], 1, 4, 5, 9, 15, 14],
          'circle-color': '#38bdf8',
          'circle-opacity': 1,
          'circle-blur': 0.25,
        },
      })

      map.addLayer({
        id: 'collaborator-core',
        type: 'circle',
        source: 'collaborators',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'count'], 1, 2.5, 5, 5, 15, 9],
          'circle-color': '#e0f2fe',
          'circle-opacity': 1,
          'circle-stroke-color': '#0ea5e9',
          'circle-stroke-width': 1.5,
          'circle-stroke-opacity': 1,
        },
      })

      const popup = new Popup({
        closeButton: false,
        offset: 12,
        className: 'collaborators-popup',
      })
      popupRef.current = popup

      const handlePointEnter = (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0]
        if (!feature?.properties) return

        const { university, country, count } = feature.properties as {
          university: string
          country: string
          count: number
        }

        map.getCanvas().style.cursor = 'pointer'
        popup
          .setLngLat(event.lngLat)
          .setDOMContent(buildPopupContent(university, country, Number(count)))
          .addTo(map)
      }
      handlePointEnterRef.current = handlePointEnter

      const handlePointLeave = () => {
        map.getCanvas().style.cursor = ''
        popup.remove()
      }
      handlePointLeaveRef.current = handlePointLeave

      const handlePointClick = (event: MapLayerMouseEvent) => {
        const feature = event.features?.[0]
        if (!feature?.properties) return

        const { university, country, count, lon, lat, region } = feature.properties as {
          university: string
          country: string
          count: number
          lon: number
          lat: number
          region: CollaboratorLocation['region']
        }

        handleUserInteractionStart()
        popup.remove()
        setSelectedLocation({
          university,
          country,
          n: Number(count),
          lon: Number(lon),
          lat: Number(lat),
          region,
        })
      }
      handlePointClickRef.current = handlePointClick

      map.on('mouseenter', 'collaborator-core', handlePointEnter)
      map.on('mouseleave', 'collaborator-core', handlePointLeave)
      map.on('mouseenter', 'collaborator-glow', handlePointEnter)
      map.on('mouseleave', 'collaborator-glow', handlePointLeave)
      map.on('click', 'collaborator-core', handlePointClick)
      map.on('click', 'collaborator-glow', handlePointClick)

      map.jumpTo({
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        pitch: 0,
        bearing: 0,
      })

      map.once('idle', () => {
        isMapReady = true
        if (!rotationEnabledRef.current) return
        scheduleRotation()
      })
    })

    map.addControl(new NavigationControl({ showCompass: true }), 'top-right')
    map.addControl(new GlobeControl(), 'top-right')
    map.addControl(new AttributionControl({ compact: false }))

    map.on('mousedown', handleUserInteractionStart)
    map.on('touchstart', handleUserInteractionStart)

    const handleVisibilityChange = () => {
      if (document.hidden) {
        clearPendingRotation()
        mapRef.current?.stop()
      } else if (isMapReady && rotationEnabledRef.current && !prefersReducedMotion) {
        scheduleRotation()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      rotationEnabledRef.current = false
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      clearPendingRotation()
      clearRotationHandlerRef.current = null
      scheduleRotationRef.current = null
      if (mapRef.current) {
        const handlePointEnter = handlePointEnterRef.current
        const handlePointLeave = handlePointLeaveRef.current
        const handlePointClick = handlePointClickRef.current
        if (handlePointEnter) {
          mapRef.current.off('mouseenter', 'collaborator-core', handlePointEnter)
          mapRef.current.off('mouseenter', 'collaborator-glow', handlePointEnter)
        }
        if (handlePointLeave) {
          mapRef.current.off('mouseleave', 'collaborator-core', handlePointLeave)
          mapRef.current.off('mouseleave', 'collaborator-glow', handlePointLeave)
        }
        if (handlePointClick) {
          mapRef.current.off('click', 'collaborator-core', handlePointClick)
          mapRef.current.off('click', 'collaborator-glow', handlePointClick)
        }
        mapRef.current.off('mousedown', handleUserInteractionStart)
        mapRef.current.off('touchstart', handleUserInteractionStart)
        mapRef.current.remove()
        mapRef.current = null
      }
      if (popupRef.current) {
        popupRef.current.remove()
        popupRef.current = null
      }
    }
  }, [])

  const handleResetView = () => {
    const map = mapRef.current
    if (!map) return

    rotationEnabledRef.current = true
    clearRotationHandlerRef.current?.()
    map.stop()
    map.setProjection(DEFAULT_PROJECTION)
    map.easeTo({
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      pitch: 0,
      bearing: 0,
      duration: 1200,
      easing: (t) => t,
    })
    map.once('moveend', () => {
      if (!rotationEnabledRef.current) return
      scheduleRotationRef.current?.()
    })
  }

  const handleCloseDetails = () => {
    setSelectedLocation(null)
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="relative">
        <div
          ref={mapContainerRef}
          className="h-[420px] w-full overflow-hidden rounded-2xl sm:h-[480px]"
          role="img"
          aria-label="Interactive globe showing universities and institutions that collaborate with Dr. Jodie Rummer"
        />
        <button
          type="button"
          onClick={handleResetView}
          className="absolute left-4 top-4 z-10 rounded-md bg-white/90 px-3 py-2 text-sm font-medium text-slate-900 shadow-md backdrop-blur transition hover:bg-white dark:bg-slate-900/90 dark:text-slate-100 dark:hover:bg-slate-900"
          aria-label="Reset map view"
        >
          Reset View
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'Collaborators', value: totals.collaborators },
          { label: 'Institutions', value: totals.institutions },
          { label: 'Countries', value: totals.countries },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-blue-50/50 p-4 text-center dark:border-slate-800 dark:bg-blue-950/20"
          >
            <p className="text-3xl font-semibold text-blue-600 dark:text-blue-400">{item.value}</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{item.label}</p>
          </div>
        ))}
      </div>

      {selectedLocation && (
        <div
          className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950 sm:p-6"
          role="region"
          aria-live="polite"
          aria-label={`${selectedLocation.university} details`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                {selectedLocation.university}
              </h3>
              <p className="mt-1 text-blue-600 dark:text-blue-400">{selectedLocation.country}</p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {selectedLocation.n} mapped collaborator{selectedLocation.n === 1 ? '' : 's'} at this institution
              </p>
            </div>
            <button
              type="button"
              onClick={handleCloseDetails}
              className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              aria-label={`Close ${selectedLocation.university} details`}
            >
              Close
            </button>
          </div>

          {selectedPeople.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {selectedPeople.map((person) => {
                const href = getCollaboratorHref(person)
                return (
                  <li
                    key={`${person.name}-${person.affiliation}`}
                    className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                  >
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        {person.name}
                      </a>
                    ) : (
                      <span className="font-medium text-slate-900 dark:text-white">{person.name}</span>
                    )}
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{person.affiliation}</p>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
              See the regional collaborator lists below for people linked with this network.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
