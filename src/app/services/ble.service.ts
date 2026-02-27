import { computed, Injectable, signal } from '@angular/core'
import {
  LOCATION_UUID,
  SERVICE_UUID,
  STORED_DEVICE_ID_KEY,
  WIFI_UUID,
} from '../constants/ble.constants'

export type ConnectionState = 'disconnected' | 'connecting' | 'connected'

type BluetoothWithGetDevices = Bluetooth & {
  getDevices?: () => Promise<BluetoothDevice[]>
}

@Injectable({ providedIn: 'root' })
export class BleService {
  public readonly isSupported = typeof navigator !== 'undefined' && !!navigator.bluetooth

  private readonly _connectionState = signal<ConnectionState>('disconnected')
  public readonly connectionState = this._connectionState.asReadonly()
  public readonly isConnected = computed(() => this._connectionState() === 'connected')

  private readonly _deviceName = signal<string | null>(null)
  public readonly deviceName = this._deviceName.asReadonly()

  private readonly _deviceId = signal<string | null>(null)
  public readonly deviceId = this._deviceId.asReadonly()

  private device: BluetoothDevice | null = null
  private service: BluetoothRemoteGATTService | null = null

  private readonly characteristicCache = new Map<string, BluetoothRemoteGATTCharacteristic>()

  public async connect(): Promise<void> {
    if (!this.isSupported)
      throw new Error('Web Bluetooth is not available. Please use HTTPS or a supported browser.')

    this._connectionState.set('connecting')

    try {
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: [SERVICE_UUID] }],
      })
      await this.connectToDevice(device)
    } catch (err) {
      this._connectionState.set('disconnected')
      throw err
    }
  }

  public async autoReconnect(): Promise<void> {
    if (!this.isSupported) return

    const storedId = localStorage.getItem(STORED_DEVICE_ID_KEY)
    const bluetooth = navigator.bluetooth as BluetoothWithGetDevices
    if (!storedId || !bluetooth.getDevices) return

    let devices: BluetoothDevice[]
    try {
      devices = await bluetooth.getDevices()
    } catch {
      return
    }

    const device = devices.find((d) => d.id === storedId)
    if (!device) return

    this._connectionState.set('connecting')
    try {
      await this.connectToDevice(device)
    } catch {
      this._connectionState.set('disconnected')
    }
  }

  public disconnect(): void {
    this.device?.gatt?.disconnect()
    this.cleanup()
  }

  public async readLocation(): Promise<{
    station: number
    direction: number
    transportMode: number
  }> {
    const char = await this.getCharacteristic(LOCATION_UUID)
    const view = await char.readValue()

    return {
      station: view.getInt32(0, false),
      direction: view.getInt32(4, false),
      transportMode: view.byteLength >= 12 ? view.getInt32(8, false) : 0,
    }
  }

  public async writeLocation(
    station: number,
    direction: number,
    transportMode: number,
  ): Promise<void> {
    const char = await this.getCharacteristic(LOCATION_UUID)
    const buf = new ArrayBuffer(12)
    const view = new DataView(buf)

    view.setInt32(0, station, false)
    view.setInt32(4, direction, false)
    view.setInt32(8, transportMode, false)

    await char.writeValueWithResponse(buf)
  }

  public async writeWifi(ssid: string, password: string): Promise<void> {
    const char = await this.getCharacteristic(WIFI_UUID)
    const encoded = new TextEncoder().encode(`${ssid}\0${password}\0`)
    await char.writeValueWithResponse(encoded)
  }

  private async connectToDevice(device: BluetoothDevice): Promise<void> {
    this.device = device
    this.device.addEventListener('gattserverdisconnected', () => this.cleanup())

    const server = await device.gatt!.connect()
    this.service = await server.getPrimaryService(SERVICE_UUID)
    this.characteristicCache.clear()

    localStorage.setItem(STORED_DEVICE_ID_KEY, device.id)
    this._deviceName.set(device.name ?? null)
    this._deviceId.set(device.id)
    this._connectionState.set('connected')
  }

  private async getCharacteristic(uuid: string): Promise<BluetoothRemoteGATTCharacteristic> {
    if (!this.service) throw new Error('Not connected to a BLE device')

    const cached = this.characteristicCache.get(uuid)
    if (cached) return cached

    const char = await this.service.getCharacteristic(uuid)
    this.characteristicCache.set(uuid, char)
    return char
  }

  private cleanup(): void {
    this.device = null
    this.service = null
    this.characteristicCache.clear()

    this._deviceName.set(null)
    this._deviceId.set(null)
    this._connectionState.set('disconnected')
  }
}
