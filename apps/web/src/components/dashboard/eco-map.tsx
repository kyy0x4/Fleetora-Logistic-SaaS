import * as React from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, ZoomControl, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { ecoBreakdownData, type EcoMapPoint } from './data'

const CATEGORY_LABEL: Record<EcoMapPoint['category'], string> = Object.fromEntries(
  ecoBreakdownData.map((c) => [c.key, c.label]),
) as Record<EcoMapPoint['category'], string>

function markerIcon(point: EcoMapPoint) {
  return L.divIcon({
    className: 'fleetora-eco-marker',
    html: `<span class="fleetora-eco-marker__dot is-${point.severity.toLowerCase()}"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  })
}

function FitBounds({ points }: { points: EcoMapPoint[] }) {
  const map = useMap()
  React.useEffect(() => {
    if (!points.length) return
    // Fokuskan ke koridor utama (Jabodetabek–Cikampek–Semarang) bila mayoritas titik di sana,
    // agar outlier jauh tidak membuat zoom terlalu keluar.
    const javaPoints = points.filter((p) => p.lat >= -9 && p.lat <= -5 && p.lng >= 104 && p.lng <= 115)
    const fitPoints = javaPoints.length >= 10 ? javaPoints : points
    const timer = window.setTimeout(() => {
      map.invalidateSize()
      const bounds = L.latLngBounds(fitPoints.map((p) => [p.lat, p.lng] as [number, number]))
      map.fitBounds(bounds.pad(0.15), { animate: false })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [map, points])
  return null
}

export function EcoMap({ points }: { points: EcoMapPoint[] }) {
  const mapRef = React.useRef<L.Map | null>(null)
  const enableZoom = React.useCallback(() => mapRef.current?.scrollWheelZoom.enable(), [])
  const disableZoom = React.useCallback(() => mapRef.current?.scrollWheelZoom.disable(), [])

  return (
    <div className="fleetora-eco-map-zoomwrap" onMouseEnter={enableZoom} onMouseLeave={disableZoom} onFocusCapture={enableZoom} onBlurCapture={disableZoom}>
    <MapContainer
      ref={(instance: L.Map | null) => {
        mapRef.current = instance
      }}
      center={[-6.9, 107.2]}
      zoom={9}
      minZoom={5}
      maxZoom={17}
      zoomControl={false}
      scrollWheelZoom={false}
      className="fleetora-map-canvas fleetora-eco-map-canvas"
      aria-label="Peta distribusi pelanggaran eco driving dari koordinat GPS. Arahkan kursor ke peta lalu scroll untuk zoom."
    >
      <ZoomControl position="topright" />
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; <a href=https://www.openstreetmap.org/copyright>OpenStreetMap contributors</a>"
      />
      <FitBounds points={points} />
      {points.map((point, i) => (
        <Marker
          key={`${point.driver}-${point.plate}-${point.time}-${i}`}
          position={[point.lat, point.lng]}
          icon={markerIcon(point)}
          title={`${CATEGORY_LABEL[point.category]} — ${point.driver}`}
        >
          <Popup offset={[0, -10]} className="fleetora-leaflet-popup" autoPan={false}>
            <div className="fleetora-popup-card">
              <div className="fleetora-popup-head">
                <div>
                  <b>{CATEGORY_LABEL[point.category]}</b>
                  <small>{point.driver} · {point.plate}</small>
                </div>
                <span className={`fleetora-popup-status ${point.severity === 'KRITIS' ? 'is-held' : point.severity === 'PERINGATAN' ? 'is-idle' : ''}`}>
                  {point.severity}
                </span>
              </div>
              <div className="fleetora-popup-pos">
                <span>Lokasi</span>
                <b>{point.detail}</b>
                <small>{point.location}</small>
              </div>
              <div className="fleetora-popup-time">
                <span>Waktu kejadian</span>
                <b>{point.time}</b>
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
    </div>
  )
}
