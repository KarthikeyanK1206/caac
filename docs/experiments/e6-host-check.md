# E-6 host check

The probe image builds with `docker build --target e6-probe -t caac-e6:local .`. The local API test verified failure without the volume marker, a signed HttpOnly, Secure, SameSite=Lax cookie, HTTPS and cache headers, and persistence across two instances opened against the same database.

The owner selected Railway. The hosted test awaits Railway account access and explicit approval for the probe deployment. Deploy one instance with a persistent volume at `/data`, the regular `.volume-marker` file, distinct `PROBE_ACCESS_CODE` and `SESSION_SECRET` values, and `TRUSTED_PROXIES` limited to Railway’s proxy.

- Verify login and reload using Chrome, Safari and Firefox.
- Change the counter from a second session while the page polls every 400 ms for 60 seconds. Verify it shows each change within one second, with no proxy caching.
- Redeploy twice and check the same counter value after each redeploy. Check the missing-volume startup refusal.
- Record the provider, instance count, restart behavior, observed headers, persistence and timings before proceeding to the separate app deployment.
