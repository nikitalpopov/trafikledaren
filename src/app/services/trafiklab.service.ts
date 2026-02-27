import { httpResource } from '@angular/common/http'
import { computed, Injectable } from '@angular/core'
import type { SLSitesResponse } from '../../trafiklab'

@Injectable({
  providedIn: 'root',
})
export class TrafiklabService {
  public readonly sites = httpResource<SLSitesResponse>(() => ({
    url: 'https://transport.integration.sl.se/v1/sites',
    params: { expand: true },
  }))

  public readonly sortedSites = computed(() =>
    [...(this.sites.value() ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
  )
}
