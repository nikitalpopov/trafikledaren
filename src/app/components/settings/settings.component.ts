import { Component, computed, effect, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import type { SLDirection, SLTransportMode } from '../../../trafiklab'
import { SLDirectionValue, SLTransportValue } from '../../constants/trafiklab.constants'
import { BleService } from '../../services/ble.service'
import { TrafiklabService } from '../../services/trafiklab.service'
import { MapComponent } from '../map/map.component'

type WriteStatus = 'idle' | 'writing' | 'success' | 'error'

@Component({
  selector: 'app-settings',
  imports: [FormsModule, MapComponent],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  protected readonly ble = inject(BleService)
  protected readonly trafiklab = inject(TrafiklabService)

  protected readonly station = signal<number | null>(null)
  protected readonly direction = signal(0)
  protected readonly transportMode = signal(0)
  protected readonly ssid = signal('')
  protected readonly password = signal('')

  protected readonly locationStatus = signal<WriteStatus>('idle')
  protected readonly locationError = signal('')

  protected readonly wifiStatus = signal<WriteStatus>('idle')
  protected readonly wifiError = signal('')

  protected readonly selectedSite = computed(
    () => (this.trafiklab.sites.value() ?? []).find((s) => s.id === this.station()) ?? null,
  )

  protected readonly directions = (Object.keys(SLDirectionValue) as SLDirection[]).map((dir) => ({
    value: SLDirectionValue[dir],
    label: dir,
  }))

  protected readonly transportModes = (Object.keys(SLTransportValue) as SLTransportMode[]).map(
    (mode) => ({ value: SLTransportValue[mode], label: mode }),
  )

  constructor() {
    effect(() => {
      if (!this.ble.isConnected()) return

      this.loadLocation()
    })
  }

  private loadLocation(): void {
    this.ble
      .readLocation()
      .then(({ station, direction, transportMode }) => {
        this.station.set(station)
        this.direction.set(direction)
        this.transportMode.set(transportMode)
      })
      .catch(() => {
        /* leave defaults if read is unsupported */
      })
  }

  protected async writeLocation(): Promise<void> {
    if (this.station() === null) return
    this.locationStatus.set('writing')
    this.locationError.set('')

    try {
      await this.ble.writeLocation(this.station()!, this.direction(), this.transportMode())
      this.locationStatus.set('success')
      setTimeout(() => this.locationStatus.set('idle'), 2500)
    } catch (err) {
      this.locationStatus.set('error')
      this.locationError.set(err instanceof Error ? err.message : 'Write failed')
    }
  }

  protected async writeWifi(): Promise<void> {
    this.wifiStatus.set('writing')
    this.wifiError.set('')

    try {
      await this.ble.writeWifi(this.ssid(), this.password())
      this.wifiStatus.set('success')
      setTimeout(() => this.wifiStatus.set('idle'), 2500)
    } catch (err) {
      this.wifiStatus.set('error')
      this.wifiError.set(err instanceof Error ? err.message : 'Write failed')
    }
  }
}
