import { Component } from '@angular/core'
import { BleConnectComponent } from './components/ble-connect/ble-connect.component'
import { SettingsComponent } from './components/settings/settings.component'

@Component({
  selector: 'app-root',
  imports: [BleConnectComponent, SettingsComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {}
