import { bootstrapApplication } from '@angular/platform-browser';

import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';
import { renderStartupError, resolveSiteConfig } from './app/tenant-resolver';
import { environment } from './environments/environment';

// The tenant is looked up from this site's address (Dashboard > Tenant > URL) before Angular starts.
resolveSiteConfig(environment)
  .then((site) => bootstrapApplication(AppComponent, appConfig(site)))
  .catch((error) => renderStartupError(error));
