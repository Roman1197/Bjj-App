# ADR 0003 — Cloudflare Stream for video, behind a provider interface

**Status:** accepted · **Date:** 2026-09-19

## Context
Video is the product and the biggest recurring cost. We need adaptive bitrate playback on bad
gym wifi, per-user access control, and a bill that is predictable at 100 users and at 100,000.

## Decision
Cloudflare Stream, with `requireSignedURLs` on every asset, reached only through a
`MediaProvider` interface (`createDirectUpload`, `signPlayback`, `deleteAsset`).
Uploads go client → Cloudflare directly via a one-time URL; bytes never pass through our API.

## Consequences
- **Good:** ~$5 per 1000 minutes stored and ~$1 per 1000 minutes delivered, with HLS,
  thumbnails and captions included. No transcoding pipeline to own.
- **Good:** the API stays small and cheap — it never proxies media.
- **Good:** swapping to Mux (better analytics) or to S3 + CloudFront (cheaper at scale) is one
  adapter, because nothing outside `media/` knows the provider exists.
- **Bad:** a vendor holds the master assets. Mitigated by keeping source files in our own
  object storage and treating Stream as a derived, re-creatable cache.
- **Bad:** no DRM (Widevine/FairPlay) on the standard plan, so a determined user can capture a
  stream. Accepted: signed 2h URLs bound to a user id plus a concurrency cap raise the cost of
  piracy above its value at our scale. Revisit if a licensing deal requires DRM.
