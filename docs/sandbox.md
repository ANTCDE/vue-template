# Running sandboxed

**TL;DR** A hosted app that ANT has not certified runs in a sandboxed iframe on an anonymous origin. It keeps
working, but it has no cookies or saved browser storage of its own, third-party services see no origin, and the
camera goes through ANT-OS. Build for that from the start: it costs nothing when the app is not sandboxed.

> Needs connect-ts 0.4.54 / vue-utils 0.2.49 or later. The sandbox itself is behind the platform's
> `app_isolation` feature flag, which is rolled out per environment. It is not on in production yet
> (ANT 26.8.0), but build for it now.

## Who is sandboxed

| Your app | Sandboxed |
| --- | --- |
| Hosted (an uploaded build), trust level `standard` (the default) or `verified` | **yes** |
| Hosted, `certified` | no: it runs on the OS origin, as before |
| Externally hosted (`external_path`) | no: it already runs on its own origin |

ANT sets the trust level. An app is opened in a frame without `allow-same-origin`, so its origin is opaque
(`null`): the browser treats it as belonging to no site at all.

## Rules

1. Keep preferences with `useAppStorage`, never `useLocalStorage` or `localStorage`.
2. Keep real data in the app's tables, not in the browser.
3. Call third-party services with `comms.externalFetch` and declare their hosts in `external_hosts`.
4. Take photos, video and audio with `comms.captureMedia`, and declare `camera` / `microphone` in
   `browser_permissions`.
5. Talk to the API through `connect` and the OS, as always. Never with your own requests and cookies.
6. Create the comms client (`provideContext`) before your router rewrites the URL.

## What changes, and what to use instead

| In the sandbox | Use instead |
| --- | --- |
| `localStorage` / `sessionStorage` live in memory and are gone on reload | `useAppStorage(comms, key, default)`: [shell-integration.md](shell-integration.md#preferences-that-survive-a-reload) |
| No IndexedDB, no `document.cookie` | The app's tables ([capabilities/tables.md](capabilities/tables.md)) |
| Third-party APIs get `Origin: null` and no `Referer`; keys locked to a website are refused | `comms.externalFetch` + `external_hosts`: [calling-the-api.md](calling-the-api.md#third-party-services) |
| `getUserMedia()` is refused before any prompt | `comms.captureMedia`: [capabilities/media-capture.md](capabilities/media-capture.md) |
| `new Worker(url)` is refused on an opaque origin | Nothing: the platform starts the worker from a blob that loads `url`. Inside the worker, `self.location` is that blob |
| `window.parent` can't be read | Nothing: comms already talks to the OS through messages |

`<input type="file" capture="environment">` keeps working sandboxed, and on phones and tablets it opens the
camera. It is a good fallback for a single photo.

## Connecting: the frame secret

Every opaque document has the same origin, `null`, so the OS cannot tell your app apart from a page the frame
navigated to by origin alone. So it opens your app with a one-off secret in the URL (`?ant-frame-secret=…`), and
only hands the comms channel to an app that sends that secret back. The comms client does this for you, as long
as it can still see the query parameter when it starts:

- Create the comms client in `main.ts` (`app.use(provideContext)`) before a router replaces the URL, as the
  template does.
- Don't strip unknown query parameters on start-up.
- An app built with an older SDK, or with the legacy post-robot client, gets no channel while sandboxed. Rebuild
  with the current SDK.

## Don't

- Don't treat the in-memory `localStorage` as storage: it looks like it works until the first reload.
- Don't call third-party services with `fetch` or axios directly.
- Don't ask for `allow-same-origin` or a certified trust level to get around the sandbox: certification is ANT's
  call, for apps ANT vouches for.

## See also

- [app-manifest.md](app-manifest.md#browser-permissions-and-external-hosts): `browser_permissions`, `external_hosts`
- [pitfalls.md](pitfalls.md#running-sandboxed): symptoms and fixes
