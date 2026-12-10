import React from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, ZoomControl, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

export type FleetVehicle = {
  plate: string
  driver: string
  group?: string
  status: string
  speed: number
  location: string
  position: [number, number]
  updatedAt?: string
}

const truckSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17H5V5h9v12h-2" /><path d="M14 9h4l4 4v4h-3" /><circle cx="7.5" cy="17.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" /></svg>'

function MapController({
  selectedPosition,
  panToSelected,
  selectedPlate,
  invalidateKey,
}: {
  selectedPosition?: [number, number]
  panToSelected: boolean
  selectedPlate: string | null
  invalidateKey?: string | boolean
}) {
  const map = useMap()
  const lastPannedPlate = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (!panToSelected || !selectedPosition || !selectedPlate) return
    if (lastPannedPlate.current === selectedPlate) return
    lastPannedPlate.current = selectedPlate
    map.panTo(selectedPosition, { animate: true })
  }, [map, panToSelected, selectedPlate, selectedPosition])

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize()
    }, 180)
    return () => window.clearTimeout(timer)
  }, [map, invalidateKey])

  return null
}

function VehicleMarker({
  vehicle,
  selected,
  showPopup,
  onSelect,
  onOpenDetail,
}: {
  vehicle: FleetVehicle
  selected: boolean
  showPopup: boolean
  onSelect: (plate: string) => void
  onOpenDetail?: (plate: string) => void
}) {
  const markerRef = React.useRef<L.Marker>(null)
  const state = vehicle.status === 'OFFLINE'
    ? 'offline'
    : vehicle.status === 'DITAHAN'
      ? 'held'
      : vehicle.speed > 0 ? 'moving' : 'idle'

  const icon = React.useMemo(() => L.divIcon({
    className: 'fleetora-map-marker',
    html: `<span class="fleetora-map-marker__inner is-${state}${selected ? ' is-selected' : ''}">${truckSvg}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  }), [selected, state])

  React.useEffect(() => {
    if (showPopup && selected) {
      markerRef.current?.openPopup()
    }
  }, [showPopup, selected])

  return (
    <Marker
      ref={markerRef}
      position={vehicle.position}
      icon={icon}
      title={`Pilih ${vehicle.plate}`}
      alt={`Lokasi simulasi ${vehicle.plate}, ${vehicle.status.replaceAll('_', ' ')}`}
      keyboard
      eventHandlers={{ click: () => onSelect(vehicle.plate) }}
    >
      {showPopup && (
        <Popup offset={[0, -14]} className="fleetora-leaflet-popup" autoPan={false}>
          <div className="fleetora-popup-card">
            <div className="fleetora-popup-head">
              <div>
                <b>{vehicle.plate}</b>
                <small>{vehicle.driver}{vehicle.group ? ` · ${vehicle.group}` : ''}</small>
              </div>
              <span className={`fleetora-popup-status is-${state}`}>
                {vehicle.status.replaceAll('_', ' ')}
              </span>
            </div>
            <div className="fleetora-popup-time">
              <span>Waktu pembaruan</span>
              <b>{vehicle.updatedAt ?? 'Simulasi real-time · WIB'}</b>
            </div>
            <div className="fleetora-popup-pos">
              <span>Posisi</span>
              <b>{vehicle.location} · {vehicle.speed} km/jam</b>
              <small>{vehicle.position[0].toFixed(4)}, {vehicle.position[1].toFixed(4)}</small>
            </div>
            {onOpenDetail && (
              <button
                type="button"
                className="fleetora-popup-action"
                onClick={() => onOpenDetail(vehicle.plate)}
              >
                Buka Journal Trip →
              </button>
            )}
          </div>
        </Popup>
      )}
    </Marker>
  )
}

export function FleetMap({
  vehicles,
  selectedPlate,
  onSelect,
  onOpenDetail,
  scrollWheelZoom = false,
  showPopup = false,
  panToSelected = false,
  zoomPosition = 'topleft',
  invalidateKey,
  className = '',
}: {
  vehicles: FleetVehicle[]
  selectedPlate: string | null
  onSelect: (plate: string) => void
  onOpenDetail?: (plate: string) => void
  scrollWheelZoom?: boolean
  showPopup?: boolean
  panToSelected?: boolean
  zoomPosition?: 'topleft' | 'topright' | 'bottomleft' | 'bottomright'
  invalidateKey?: string | boolean
  className?: string
}) {
  const selectedVehicle = vehicles.find((item) => item.plate === selectedPlate)

  return (
    <MapContainer
      center={[-6.23, 106.96]}
      zoom={11}
      minZoom={8}
      maxZoom={18}
      zoomControl={false}
      scrollWheelZoom={scrollWheelZoom}
      className={`fleetora-map-canvas ${className}`}
      aria-label="Peta OpenStreetMap posisi simulasi armada"
    >
      <ZoomControl position={zoomPosition} />
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      />
      <MapController
        selectedPosition={selectedVehicle?.position}
        panToSelected={panToSelected}
        selectedPlate={selectedPlate}
        invalidateKey={invalidateKey}
      />
      {vehicles.map((vehicle) => (
        <VehicleMarker
          key={vehicle.plate}
          vehicle={vehicle}
          selected={vehicle.plate === selectedPlate}
          showPopup={showPopup}
          onSelect={onSelect}
          onOpenDetail={onOpenDetail}
        />
      ))}
    </MapContainer>
  )
}
