import React from 'react'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

export type FleetVehicle = {
  plate: string
  driver: string
  status: string
  speed: number
  location: string
  position: [number, number]
}

const truckSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17H5V5h9v12h-2" /><path d="M14 9h4l4 4v4h-3" /><circle cx="7.5" cy="17.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" /></svg>'

function VehicleMarker({
  vehicle,
  selected,
  onSelect,
}: {
  vehicle: FleetVehicle
  selected: boolean
  onSelect: (plate: string) => void
}) {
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

  return (
    <Marker
      position={vehicle.position}
      icon={icon}
      title={`Pilih ${vehicle.plate}`}
      alt={`Lokasi simulasi ${vehicle.plate}, ${vehicle.status.replaceAll('_', ' ')}`}
      keyboard
      eventHandlers={{ click: () => onSelect(vehicle.plate) }}
    />
  )
}

export function FleetMap({
  vehicles,
  selectedPlate,
  onSelect,
  className = '',
}: {
  vehicles: FleetVehicle[]
  selectedPlate: string | null
  onSelect: (plate: string) => void
  className?: string
}) {
  return (
    <MapContainer
      center={[-6.23, 106.96]}
      zoom={11}
      minZoom={8}
      maxZoom={18}
      scrollWheelZoom={false}
      className={`fleetora-map-canvas ${className}`}
      aria-label="Peta OpenStreetMap posisi simulasi armada"
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      />
      {vehicles.map((vehicle) => (
        <VehicleMarker
          key={vehicle.plate}
          vehicle={vehicle}
          selected={vehicle.plate === selectedPlate}
          onSelect={onSelect}
        />
      ))}
    </MapContainer>
  )
}
