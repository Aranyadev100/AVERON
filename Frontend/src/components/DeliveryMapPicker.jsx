import React, { useState } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { toast } from '../utils/notifications'

// Leaflet-এর ডিফল্ট মার্কার আইকন ফিক্স (Vite/React-এর জন্য জরুরি)
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

// ম্যাপের ভিউ স্মুথভাবে নতুন লোকেশনে নিয়ে যাওয়ার হেল্পার
const RecenterMap = ({ coords }) => {
  const map = useMap()
  map.flyTo(coords, 15, { duration: 1.2 })
  return null
}

// ম্যাপে ক্লিক করলে লোকেশন আপডেট করার হেল্পার
const LocationClickHandler = ({ onSelectCoords }) => {
  useMapEvents({
    click(e) {
      onSelectCoords([e.latlng.lat, e.latlng.lng])
    },
  })
  return null
}

const DeliveryMapPicker = ({ onAddressSelect }) => {
  // ডিফল্ট লোকেশন (Kolkata)
  const [coords, setCoords] = useState([22.5726, 88.3639])
  const [locating, setLocating] = useState(false)
  const [showMap, setShowMap] = useState(false)

  // Latitude & Longitude থেকে আসল ঠিকানা বের করা (Free OpenStreetMap API)
  const fetchAddressFromCoords = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
      )
      const data = await res.json()
      const addr = data.address || {}

      const streetParts = [
        addr.house_number,
        addr.road,
        addr.neighbourhood || addr.suburb,
      ].filter(Boolean)

      onAddressSelect({
        street: streetParts.join(', ') || data.display_name?.split(',')[0] || '',
        city: addr.city || addr.town || addr.village || addr.county || '',
        state: addr.state || '',
        zipcode: addr.postcode || '',
        country: addr.country || 'India',
      })
    } catch {
      toast.error('Could not fetch address details, please enter manually.')
    }
  }

  const handleCoordsChange = (newCoords) => {
    setCoords(newCoords)
    fetchAddressFromCoords(newCoords[0], newCoords[1])
  }

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser')
      return
    }
    setLocating(true)
    setShowMap(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const current = [position.coords.latitude, position.coords.longitude]
        handleCoordsChange(current)
        setLocating(false)
        toast.success('Delivery location updated from GPS')
      },
      () => {
        setLocating(false)
        toast.error('Unable to access location. Please allow location permission or click on the map.')
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <div className='rounded-xl border border-gray-200 dark:border-white/10 bg-stone-50/80 dark:bg-zinc-900/70 p-3.5'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div>
          <p className='text-xs font-medium text-gray-800 dark:text-gray-200'>
            Pin delivery location on map
          </p>
          <p className='text-[11px] text-gray-500 dark:text-gray-400'>
            Auto-fill address fields using GPS or map click
          </p>
        </div>

        <div className='flex items-center gap-2'>
          <button
            type='button'
            onClick={handleUseCurrentLocation}
            disabled={locating}
            className='text-xs px-3 py-1.5 rounded-full bg-black dark:bg-white text-white dark:text-black font-medium hover:opacity-85 transition cursor-pointer disabled:opacity-50'
          >
            {locating ? 'Locating…' : '📍 Use Current Location'}
          </button>

          <button
            type='button'
            onClick={() => setShowMap((prev) => !prev)}
            className='text-xs px-3 py-1.5 rounded-full border border-gray-300 dark:border-zinc-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition cursor-pointer'
          >
            {showMap ? 'Hide Map' : 'Open Map'}
          </button>
        </div>
      </div>

      {showMap && (
        <div className='mt-3 h-[220px] w-full rounded-lg overflow-hidden border border-gray-200 dark:border-zinc-700 relative z-0'>
          <MapContainer
            center={coords}
            zoom={13}
            scrollWheelZoom={false}
            className='h-full w-full dark:invert-[90%] dark:hue-rotate-180'
          >
            <TileLayer
              attribution='&copy; OpenStreetMap'
              url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
            />
            <Marker position={coords} />
            <RecenterMap coords={coords} />
            <LocationClickHandler onSelectCoords={handleCoordsChange} />
          </MapContainer>
        </div>
      )}
    </div>
  )
}

export default DeliveryMapPicker