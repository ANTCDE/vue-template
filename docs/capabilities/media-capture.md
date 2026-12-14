# Photos, video and audio

**TL;DR** `await comms.captureMedia({ kind: 'photo' })` opens ANT-OS's own capture dialog and resolves the photo
the user kept as a `File`, or `null` when they cancel. It works in the sandbox, where the browser refuses
`getUserMedia()`. Declare `camera` (and `microphone` for audio or sound in video) in `browser_permissions`.

> Needs the SDK release after connect-ts 0.4.51. Feature-detect: an older ANT-OS rejects with a `TypeError`.

## Rules

1. Declare what you capture in `app-config.json`: `camera` for photos and video, `microphone` for audio and for
   sound in video. A request for something undeclared is refused.
2. Treat `null` as "the user changed their mind", not as an error.
3. Upload or attach the `File` like any other file: [files-dms.md](files-dms.md).
4. One capture at a time: a second request while the dialog is open is refused.

## Canonical pattern

```json
{ "browser_permissions": ["camera"] }
```

```ts
const { comms } = injectContext()

async function addPhoto() {
  const photo = await comms.captureMedia({ kind: 'photo' }) // 'photo' | 'video' | 'audio'
  if (!photo)
    return // cancelled
  await upload(photo) // a File: name, type (image/jpeg), contents
}
```

The user sees which app is asking, a live preview, and can retake before keeping anything. Only what they keep
reaches the app; it never sees the live camera or microphone.

| Kind | Needs | Result | Limit |
| --- | --- | --- | --- |
| `photo` | `camera` | `image/jpeg` | |
| `video` | `camera` (+ `microphone` for sound) | `video/webm` or `video/mp4`, depending on the browser | 60 seconds, 25 MB |
| `audio` | `microphone` | `audio/webm` or `audio/ogg` | 5 minutes, 25 MB |

## What it can't do

It returns a finished file. A live feed (scanning QR codes or barcodes as the camera moves, overlays on the
picture, video calls) still needs `getUserMedia()`, which only works when the app is not sandboxed.

## Don't

- Don't call `navigator.mediaDevices.getUserMedia()` in an app that may run sandboxed: it is refused before any
  prompt.
- Don't declare permissions you don't use: each one widens what the app's frame may do.

## See also

- [../sandbox.md](../sandbox.md): what changes in the sandbox
- [../app-manifest.md](../app-manifest.md#browser-permissions-and-external-hosts): `browser_permissions`
