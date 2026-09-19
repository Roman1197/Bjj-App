# Video Pipeline

Video is the product and the largest recurring cost. Two rules: **never serve video bytes
through your API**, and **never hand out an unsigned URL for paid content**.

## Provider choice

| Option | Verdict |
|---|---|
| **Cloudflare Stream** | Recommended start. ~$5/1000 min stored, ~$1/1000 min delivered, signed tokens, adaptive HLS, per-video thumbnails and captions included. Predictable at small scale. |
| **Mux** | Better analytics and per-title encoding; more expensive. Switch if video QoE becomes a competitive concern. |
| **S3 + CloudFront + own transcoding** | Cheapest at large scale, but you own transcoding, HLS packaging, DRM and signing. Not worth it until you're past ~50k paid viewing hours/month. |

The `MediaService` interface is provider-shaped, not Cloudflare-shaped, so this is one
adapter swap, not a rewrite.

## Upload (coach or admin)

```
client                       API                          Cloudflare Stream
  │  POST /media/uploads ─────▶│
  │                            │ create direct-upload (TUS), maxDurationSeconds
  │                            │──────────────────────────────▶
  │  ◀── { videoId, uploadUrl }│◀── { uid, uploadURL } ────────│
  │                            │ INSERT Video(status=PENDING)
  │  ── upload bytes ─────────────────────────────────────────▶│
  │                            │◀── webhook video.ready ───────│
  │                            │ UPDATE Video(status=READY, playbackId, duration, thumbnail)
```

- The upload URL is one-time and expires in 30 minutes.
- Only `CREATOR`/`ADMIN` (or a coach within their own academy) may request one.
- The webhook is signature-verified and idempotent on the provider's `uid`.
- `maxDurationSeconds` on the upload prevents someone burning your storage budget.

## Playback

```
GET /media/:videoId/playback
  → JwtAuthGuard        (who are you)
  → EntitlementsService (effective tier ≥ video's content accessTier? visible yet?)
  → sign HLS token (exp = now + 2h, sub = userId, accessRules)
  → { url, expiresAt, thumbnailUrl, durationSeconds }
```

The token embeds the user id so a leaked URL is traceable, and it expires fast enough that
sharing it is useless. The app refreshes the token if playback outlives it.

## Free previews

Each premium video has a `previewStartSeconds`/`previewDurationSeconds` (default 0–30s) and a
separate, unsigned, publicly cacheable preview rendition. Previews are the top of the funnel —
make them cached and instant, and never gate them.

## Offline downloads (paid feature)

1. App requests `POST /media/:videoId/download` — allowed only for `PRO`+.
2. API returns a signed, downloadable rendition URL and records a `DownloadGrant`
   (userId, videoId, expiresAt = subscription period end).
3. App stores the file in app-private encrypted storage and re-validates grants on launch;
   expired grants delete the file.

## Cost control

- Cap source uploads at 1080p/10 Mbps; nobody needs 4K to learn an armbar.
- Delete `PENDING` uploads older than 24h with a nightly BullMQ job.
- Publish a `videoRetention` policy per academy on the B2B plan — storage is the bill that
  grows silently.
