# E-6 host check

The probe image builds with `docker build --target e6-probe -t caac-e6:local .`. The local API test verified failure without the volume marker, a signed HttpOnly, Secure, SameSite=Lax cookie, HTTPS and cache headers, and persistence across two instances opened against the same database.

## Railway Limited Trial · December 1, 2026

The owner authorized the E-6 probe. The probe runs in its own Railway project with one replica in Railway's IAD region and a 500 MB volume at `/data`. The first deployment refused to start when the marker was missing. A one-time bootstrap wrote `.volume-marker` only after verifying the mounted volume. Later deployments used the repo's original probe entry point. Only probe source and its runtime dependencies were uploaded. [Hosted probe](https://e6-probe-production.up.railway.app/)

| Check | Hosted result |
|---|---|
| HTTPS and headers | Valid TLS, HTTP redirects with `301`, and HSTS reaches the browser. The session cookie is `HttpOnly`, `Secure`, and `SameSite=Lax`. Counter reads set `Cache-Control: no-store`. |
| One replica and startup guard | Railway's deployment manifest reports one replica. The missing-volume refusal was observed in the hosted startup logs. |
| Browser sign-in and reload | Chrome and Firefox succeeded. The owner confirmed Safari kept the counter visible after reload. Chrome also returned an intermittent HTTP 403 before sign-in completed. |
| Reliable sign-in | **Failed.** Valid same-origin requests returned 14 successful sign-ins and six `403 Origin must match` responses in a 20-request check. |
| Polling and writes | Chrome received 150 counter responses in 60 seconds, all `200` and `no-store`. The six successful writes appeared in the other session in 791, 376, 323, 373, 344, and 184 ms. Retries were needed after one sign-in refusal and three write refusals. |
| SQLite persistence | **Passed.** The counter was `9` before both redeploys and still `9` after each. The service returned to a verified HTTPS response in 27.9 s and 23.3 s, respectively, and each deployment reported one replica. |

The deployed probe used an exact allowlist of the Railway proxy peer addresses observed in HTTPS traffic. Railway's public edge sets the forwarded protocol, and the probe only accepts that header from a configured peer. Railway does not publish stable proxy peer addresses. The observed allowlist is insufficient to give the real app a reliable, supported configuration for same-origin checks and per-IP access limits. [Railway proxy guidance](https://station.railway.com/questions/supported-proxy-trust-configuration-for-a-198549e9)

The E-6 gate remains open. A Railway-specific deployment design would require the owner to approve the trusted ingress boundary before implementation. Another option is a host that provides an explicit, supported proxy trust configuration. The app deployment still requires separate approval after E-6 passes.
