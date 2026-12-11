import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { Routes, provideRouter, withInMemoryScrolling } from '@angular/router';
import { SiteConfig, metallandSiteRoutes, provideMetallandSite } from '@isaque777/metallandmodel/site';

/**
 * Everything (name, colors, menu, pictures, social links, biography, news, releases) comes from the tenant
 * whose URL is this site, so there is no lineup or merch page: they need a per-site file or list.
 */
export function siteRoutes(site: SiteConfig): Routes {
  return [
    ...metallandSiteRoutes({ lineup: false, shop: false, discography: (site.bandIds || []).length > 0 }),
    { path: '**', redirectTo: 'home' },
  ];
}

export function appConfig(site: SiteConfig): ApplicationConfig {
  return {
    providers: [
      provideZoneChangeDetection({ eventCoalescing: true }),
      provideHttpClient(withFetch()),
      provideRouter(siteRoutes(site), withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' })),
      provideMetallandSite(site),
    ],
  };
}
