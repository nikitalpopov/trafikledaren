import { TestBed } from '@angular/core/testing'
import { LOCATION_UUID, WIFI_UUID } from '../constants/ble.constants'
import { BleService } from './ble.service'

describe('BleService', () => {
  let service: BleService
  let mockChar: jasmine.SpyObj<BluetoothRemoteGATTCharacteristic>
  let mockGattService: jasmine.SpyObj<BluetoothRemoteGATTService>

  beforeEach(() => {
    TestBed.configureTestingModule({})
    service = TestBed.inject(BleService)

    mockChar = jasmine.createSpyObj('BluetoothRemoteGATTCharacteristic', ['writeValueWithResponse'])
    mockChar.writeValueWithResponse.and.returnValue(Promise.resolve())

    mockGattService = jasmine.createSpyObj('BluetoothRemoteGATTService', ['getCharacteristic'])
    mockGattService.getCharacteristic.and.returnValue(Promise.resolve(mockChar))

    // Bypass connection requirement by injecting the mock GATT service directly
    ;(service as unknown as { service: BluetoothRemoteGATTService }).service = mockGattService
  })

  // ---------------------------------------------------------------------------
  // writeLocation
  // ---------------------------------------------------------------------------

  describe('writeLocation', () => {
    it('should produce 12 bytes for station=0, direction=0, transportMode=0', async () => {
      await service.writeLocation(0, 0, 0)

      const buf = mockChar.writeValueWithResponse.calls.mostRecent().args[0] as ArrayBuffer
      const view = new DataView(buf)

      expect(buf.byteLength).toBe(12)
      expect(view.getInt32(0, false)).toBe(0)
      expect(view.getInt32(4, false)).toBe(0)
      expect(view.getInt32(8, false)).toBe(0)
    })

    it('should encode station=5, direction=1, transportMode=2 correctly', async () => {
      await service.writeLocation(5, 1, 2)

      const buf = mockChar.writeValueWithResponse.calls.mostRecent().args[0] as ArrayBuffer
      const view = new DataView(buf)

      expect(view.getInt32(0, false)).toBe(5)
      expect(view.getInt32(4, false)).toBe(1)
      expect(view.getInt32(8, false)).toBe(2)
    })

    it('should encode negative values as signed big-endian Int32', async () => {
      await service.writeLocation(-1, -256, 0)

      const buf = mockChar.writeValueWithResponse.calls.mostRecent().args[0] as ArrayBuffer
      const view = new DataView(buf)

      expect(view.getInt32(0, false)).toBe(-1)
      expect(view.getInt32(4, false)).toBe(-256)
      expect(view.getInt32(8, false)).toBe(0)
    })

    it('should use big-endian byte order', async () => {
      await service.writeLocation(1, 2, 3)

      const buf = mockChar.writeValueWithResponse.calls.mostRecent().args[0] as ArrayBuffer
      const bytes = new Uint8Array(buf)

      // station=1 big-endian → 0x00 0x00 0x00 0x01
      expect(bytes[0]).toBe(0x00)
      expect(bytes[1]).toBe(0x00)
      expect(bytes[2]).toBe(0x00)
      expect(bytes[3]).toBe(0x01)
      // direction=2 big-endian → 0x00 0x00 0x00 0x02
      expect(bytes[4]).toBe(0x00)
      expect(bytes[5]).toBe(0x00)
      expect(bytes[6]).toBe(0x00)
      expect(bytes[7]).toBe(0x02)
      // transportMode=3 big-endian → 0x00 0x00 0x00 0x03
      expect(bytes[8]).toBe(0x00)
      expect(bytes[9]).toBe(0x00)
      expect(bytes[10]).toBe(0x00)
      expect(bytes[11]).toBe(0x03)
    })

    it('should target the LOCATION_UUID characteristic', async () => {
      await service.writeLocation(0, 0, 0)

      expect(mockGattService.getCharacteristic).toHaveBeenCalledWith(LOCATION_UUID)
    })
  })

  // ---------------------------------------------------------------------------
  // writeWifi
  // ---------------------------------------------------------------------------

  describe('writeWifi', () => {
    it('should encode ssid and password as null-delimited UTF-8', async () => {
      await service.writeWifi('MyNet', 'abc')

      const buf = mockChar.writeValueWithResponse.calls.mostRecent().args[0] as Uint8Array
      const decoded = new TextDecoder().decode(buf)

      expect(decoded).toBe('MyNet\0abc\0')
    })

    it('should handle special characters and multi-byte UTF-8', async () => {
      const ssid = 'Café-5G'
      const password = '🔑s3cr3t!'
      await service.writeWifi(ssid, password)

      const buf = mockChar.writeValueWithResponse.calls.mostRecent().args[0] as Uint8Array
      const decoded = new TextDecoder().decode(buf)

      expect(decoded).toBe(`${ssid}\0${password}\0`)
    })

    it('should handle empty ssid and password', async () => {
      await service.writeWifi('', '')

      const buf = mockChar.writeValueWithResponse.calls.mostRecent().args[0] as Uint8Array
      const decoded = new TextDecoder().decode(buf)

      expect(buf.byteLength).toBe(2)
      expect(buf[0]).toBe(0x00)
      expect(buf[1]).toBe(0x00)
      expect(decoded).toBe('\0\0')
    })

    it('should target the WIFI_UUID characteristic', async () => {
      await service.writeWifi('net', 'pass')

      expect(mockGattService.getCharacteristic).toHaveBeenCalledWith(WIFI_UUID)
    })
  })
})
