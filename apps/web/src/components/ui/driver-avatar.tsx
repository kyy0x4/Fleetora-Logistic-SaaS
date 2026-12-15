import * as React from 'react'

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
}

/** Foto driver (dari `drivers.avatar_url`); fallback inisial bila kosong/gagal muat. */
export function DriverAvatar({
  url,
  name,
  size = 30,
}: {
  url?: string | null
  name: string
  size?: number
}) {
  const [broken, setBroken] = React.useState(false)
  React.useEffect(() => setBroken(false), [url])

  if (url && !broken) {
    return (
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        onError={() => setBroken(true)}
        className="fleetora-driver-photo"
        style={{ width: size, height: size }}
        aria-hidden="true"
      />
    )
  }

  return (
    <span
      className="fleetora-driver-photo fleetora-driver-photo-fallback"
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.36)) }}
      aria-hidden="true"
    >
      {initialsOf(name) || '?'}
    </span>
  )
}
