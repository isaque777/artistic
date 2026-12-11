# Artistic

One public site for any artist or label of the Metal Land dashboard. The tenant is not hard-coded:
when the page opens, `src/main.ts` calls `GET {apiBaseUrl}/public/tenant/findByUrl?url=<page origin>`,
which returns the tenant whose **Dashboard > Tenant > URL** matches the address. Everything else comes from that tenant:

| What | Where it is set in the dashboard |
| --- | --- |
| Name, motto, browser title | Tenant > Preferences |
| Colors (page, header, cards, text, accent) | Tenant > Preferences > Colors |
| Logo, header picture, home picture | Tenant > Preferences > Pictures |
| Browser icon and footer icon | Tenant > Files (type `favicon`, `icon` or `logo`) |
| Menu, social networks, contact e-mail | Tenant > Preferences |
| Biography (`/bio`, EN / PT / FR) | Tenant > About us |
| News | Memos of type `NEWS` |
| Discography (`/disco`) | Bands linked to the tenant (hidden when there is none) |

Pages, layout and the EN / PT / FR translations come from `@isaque777/metallandmodel/site`.

## Hosting a new artist

1. Point the artist's domain at the hosting of this build (one deployment serves every domain).
2. Set the same address (e.g. `https://newband.fi8.xyz`) in Dashboard > Tenant > URL.

An address that no tenant uses shows a "Site not configured" page.

## Development

```bash
npm install
npm start            # http://localhost:4200, shows the tenant of environment.siteUrl
```

`localhost` is not a tenant URL, so `src/environments/environment.ts` sets `siteUrl`. Any tenant can be previewed with
`http://localhost:4200/?site=https://isaque.fi8.xyz` (remembered for the browser tab).

```bash
npm run build        # production build in dist/
```
