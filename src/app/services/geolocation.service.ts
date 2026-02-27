import type { OnDestroy } from '@angular/core'
import { Injectable, signal } from '@angular/core'

@Injectable({ providedIn: 'root' })
export class GeolocationService implements OnDestroy {
  private readonly _coords = signal<[number, number] | null>(null)
  public readonly coords = this._coords.asReadonly()

  private watchId: number | undefined

  constructor() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return

    this.watchId = navigator.geolocation.watchPosition(
      (pos) => this._coords.set([pos.coords.longitude, pos.coords.latitude]),
      () => this._coords.set(null),
      { enableHighAccuracy: true },
    )
  }

  public ngOnDestroy(): void {
    if (this.watchId === undefined) return

    navigator.geolocation.clearWatch(this.watchId)
  }
}
