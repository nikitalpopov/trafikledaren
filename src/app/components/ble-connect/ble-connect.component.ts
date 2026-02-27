import type { OnInit } from '@angular/core'
import { Component, inject, signal } from '@angular/core'
import { BleService } from '../../services/ble.service'

@Component({
  selector: 'app-ble-connect',
  templateUrl: './ble-connect.component.html',
  styleUrl: './ble-connect.component.scss',
})
export class BleConnectComponent implements OnInit {
  protected readonly ble = inject(BleService)

  protected readonly connectError = signal('')

  public ngOnInit(): void {
    this.ble.autoReconnect()
  }

  protected connect(): void {
    this.connectError.set('')
    this.ble.connect().catch((err: unknown) => {
      if (err instanceof Error && err.name !== 'NotFoundError') {
        this.connectError.set(err.message)
      }
    })
  }

  protected disconnect(): void {
    this.ble.disconnect()
  }
}
