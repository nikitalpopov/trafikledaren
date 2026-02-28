import type { ElementRef, OnDestroy } from '@angular/core'
import { Component, effect, inject, input, signal, untracked, viewChild } from '@angular/core'
import maplibregl from 'maplibre-gl'
import type { SLSite } from '../../../trafiklab'
import { GeolocationService } from '../../services/geolocation.service'

@Component({
  selector: 'app-map',
  templateUrl: './map.component.html',
  styleUrl: './map.component.scss',
})
export class MapComponent implements OnDestroy {
  public readonly site = input<SLSite | null>(null)

  private readonly geo = inject(GeolocationService)
  private readonly mapContainer = viewChild<ElementRef<HTMLDivElement>>('mapContainer')

  private map: maplibregl.Map | undefined
  private siteMarker: maplibregl.Marker | undefined
  private userMarker: maplibregl.Marker | undefined

  private readonly mapReady = signal(false)

  constructor() {
    effect(() => {
      const el = this.mapContainer()?.nativeElement
      if (!el) return
      if (this.map) return

      untracked(() => this.initMap())
    })

    effect(() => {
      const ready = this.mapReady()
      const site = this.site()
      const userCoords = this.geo.coords()
      if (!ready) return

      this.syncMarkers(site, userCoords)
      this.fitView(site, userCoords)
    })
  }

  public ngOnDestroy(): void {
    this.map?.remove()
  }

  private initMap(): void {
    const el = this.mapContainer()?.nativeElement
    if (!el) return

    this.map = new maplibregl.Map({
      container: el,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: [18.0686, 59.3293],
      zoom: 10,
      attributionControl: false,
    })

    this.map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left')

    this.map.on('load', () => this.mapReady.set(true))
  }

  private syncMarkers(site: SLSite | null, userCoords: [number, number] | null): void {
    const map = this.map!

    if (site?.lat != null && site?.lon != null) {
      const lngLat: [number, number] = [site.lon, site.lat]
      if (this.siteMarker) {
        this.siteMarker.setLngLat(lngLat)
        this.siteMarker.getPopup()?.setText(site.name)
      } else {
        this.siteMarker = new maplibregl.Marker({ element: this.createDot('var(--accent)') })
          .setLngLat(lngLat)
          .setPopup(new maplibregl.Popup({ offset: 10 }).setText(site.name))
          .addTo(map)
      }
    } else {
      this.siteMarker?.remove()
      this.siteMarker = undefined
    }

    if (userCoords) {
      if (this.userMarker) {
        this.userMarker.setLngLat(userCoords)
      } else {
        this.userMarker = new maplibregl.Marker({ element: this.createDot('var(--success)', true) })
          .setLngLat(userCoords)
          .addTo(map)
      }
    } else {
      this.userMarker?.remove()
      this.userMarker = undefined
    }
  }

  private fitView(site: SLSite | null, userCoords: [number, number] | null): void {
    const map = this.map!
    const siteCoords =
      site?.lat != null && site?.lon != null ? ([site.lon, site.lat] as [number, number]) : null

    if (siteCoords) {
      if (userCoords) {
        const bounds = new maplibregl.LngLatBounds()
        bounds.extend(siteCoords)
        bounds.extend(userCoords)
        map.fitBounds(bounds, { padding: 64, maxZoom: 15, duration: 800 })
      }

      map.flyTo({ center: siteCoords, zoom: 14, duration: 800 })
    }
  }

  private createDot(color: string, pulse = false): HTMLElement {
    const el = document.createElement('div')
    el.className = pulse ? 'map-dot map-dot--pulse' : 'map-dot'
    el.style.setProperty('--dot-color', color)
    return el
  }
}
