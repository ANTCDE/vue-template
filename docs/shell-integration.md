# Integrating with the OS shell

> **TL;DR** `comms` (from `injectContext()`) is your app's handle on ANT-OS. Read the
> context from it, and drive the title bar, toasts, side panel, navigation and URL through it.
> Never rebuild what the shell already provides.
> **Use when** you need the current user/workspace/project/task, want to show a message, open a
> task, sync your state to the URL, or follow the OS theme and language.
> Example: `src/examples/shell/ShellExample.vue`.

## Rules

- Read context from `comms.context`. Never fetch the current user, workspace or project
  over the API.
- Show messages with `comms.notifications`, never with your own snackbar.
- Use the OS toolbar (`comms.toolbar`) for the title, search box and app menu. Don't render
  your own header bar.
- Open tasks in the OS notepad (`comms.notepad.showTask`). Don't build task detail screens.
- Use `useAntI18n(comms)` (already in the template). A bare `createI18n` locale does not
  follow the user's language.
- Theme from `colorMode.isDark`, never from the raw colour mode (it can be `'auto'`).
- Don't touch `window.top`, `window.parent` or the top-level URL. Ask the OS through signals.

## Canonical pattern

`src/examples/shell/ShellExample.vue`: read context through `useGlobalStore()`, set the toolbar
once on mount, and let the OS show messages.

```ts
const { comms: { toolbar, notifications }, i18n: { t } } = injectContext()
const { projectId } = useGlobalStore()

onMounted(() => {
  toolbar.title.value = t('app.title')
  toolbar.menu.value = [{ icon: 'mdi-refresh', title: t('actions.refresh'), onClick: () => void load() }]
})
watch(projectId, () => { reset(); void load() }, { immediate: true })
```

## The `comms` object

| Member | Type | Use |
| --- | --- | --- |
| `context` | `Ref<Context>` | Current user, workspace, project, task, SBS, labels, dark mode. Kept in sync by the OS |
| `connect` | `AntConnect` | The typed API client (proxied through the OS). See [calling-the-api.md](calling-the-api.md) |
| `signal` | callable | Send and receive signals. See [signals-and-realtime.md](signals-and-realtime.md) |
| `toolbar` | writable refs | `title`, `subtitle`, `searchEnabled`, `search`, `menu`, `isLoading` |
| `notifications` | functions | `success`, `error`, `warning`, `info` (message string) |
| `notepad` | functions | `show(tab?, options?)`, `showTask({ id }, select?)`, `hide()`, `selectSbs({ code })` |
| `appState` | `Ref<string>` | A string the OS keeps in the URL hash for you |
| `request` | function | Raw request through the OS, for endpoints `connect` does not wrap |
| `unsubscribe` | function | Tear down; the template calls it on unmount |

## Context

`comms.context.value` contains:

| Field | Meaning |
| --- | --- |
| `user` | The signed-in user (`id`, `name`, `email`, `language`, `is_admin`, …); `useGlobalStore().userId` for the id |
| `workspace` | The current workspace (a `License` in the API), including the user's workspace permissions. `license` is the same object under its deprecated name, removed in connect-ts 0.5.0 |
| `project` | The current project or `null`, including the user's project permissions |
| `projectReadOnly` | `true` when the project is archived. The API refuses writes, so disable them |
| `supportSession` | Set while a reseller admin works in this workspace on a support request: who, until when, and `view` (the role or project they see it as). When `view.read_only` is true, disable writes as for `projectReadOnly`. Absent otherwise and on an older OS. Live support is behind the `support_requests` flag and **not on in production yet**, so today this is always absent there; respecting it now means nothing changes for your app when it goes on |
| `selectedTask` | The task the user selected as working context |
| `notepadTask` | The task open in the notepad. Different from `selectedTask`; pick the one you mean |
| `task` | **Deprecated.** Use `selectedTask` or `notepadTask` |
| `sbs` | The selected SBS code (`{ code }`) or `null` |
| `selectedLabels` | The OS label filter. See [capabilities/labels-sbs.md](capabilities/labels-sbs.md) |
| `darkMode` | `true`, `false` or `null` (follow system). Use `colorMode.isDark` instead |
| `tourMode` | `true` while the OS product tour runs |
| `features` | The environment's feature flags. See [capabilities/feature-flags.md](capabilities/feature-flags.md) |
| `device` | The shell's device: `{ class: 'phone' \| 'tablet' \| 'desktop', touch }`. Absent on an older OS. Use `useHostDevice` |
| `insets` | `{ bottom }`: CSS px at the bottom of your frame covered by the phone shell's floating glass bar. `0` elsewhere; absent on an older OS |
| `initialRouteQuery` | The OS URL query at the moment your app loaded. `useAppQueryParam` reads it for you |

The context is a `Ref`. Wrap what you need in `computed`, and `watch` it to react to changes.
The template's `useGlobalStore()` (`src/stores/app.store.ts`) derives `workspaceId`,
`projectId`, `projectReadOnly`, `readOnly` (archived project or read-only support session: gate
writes on this one), `scope` and `permissions` once:

```ts
const { projectId } = useGlobalStore()
watch(projectId, () => { resetState(); void load() }, { immediate: true })
```

The OS does **not** reload your iframe when the user switches project or workspace. If you
don't watch, you will show the previous project's data, or write into it.

## Toolbar

```ts
const { comms: { toolbar, notifications }, i18n: { t } } = injectContext()

onMounted(() => {
  toolbar.title.value = t('app.title')
  toolbar.searchEnabled.value = true
  toolbar.menu.value = [
    { icon: 'mdi-refresh', title: t('actions.refresh'), onClick: () => void reload() },
  ]
})
watch(() => toolbar.search.value, query => filter(query)) // already debounced by the OS
watch(isLoading, value => toolbar.isLoading.value = value)
```

A menu item's `onClick` runs inside your app. The OS only receives the icon and title.

## Notifications

```ts
notifications.success(t('notes.saved'))
```

The OS **already shows an error toast for every failed API call** made through `connect`.
Don't add your own error toast for those, or the user sees two. Do show one for failures the OS
can't see, such as a direct upload to storage or your own validation. See
[calling-the-api.md](calling-the-api.md#errors).

## Notepad

The notepad is the OS side panel. Its tabs are `'task' | 'tasks' | 'apps' | 'sbs' | 'chat'`.

```ts
notepad.showTask({ id: task.id })          // open a task's details
notepad.showTask({ id: task.id }, true)    // …and make it the selected task
notepad.show('sbs')                        // open a tab
notepad.selectSbs({ code: 'B01.02' })      // highlight an SBS code
notepad.show('chat', { prefill: t('ai.question') }) // pre-fill the assistant's input
notepad.hide()
```

`show('chat', options)` takes `prefill` (seed the input), `autoSend: true` (send `prefill` straight away)
and `files`: images sent with that message, as `{ mediaType, url, filename? }` with a **data URL**. The OS
can't read a `blob:` URL from your frame.

```ts
notepad.show('chat', {
  prefill: t('viewer.askAboutView'),
  autoSend: true,
  files: [{ mediaType: 'image/png', url: canvas.toDataURL('image/png'), filename: 'view.png' }],
})
```

## Navigation and URL

Your iframe's own URL is not what the user sees or shares. Use signals instead:

```ts
signal({ navigate: { to: 'OS.dash' } })                 // OS dashboard ('OS.profile' too)
signal({ navigate: { to: { app: { id: appId } } } })    // open another app
signal({ route: { query: { noteId: id } } })            // mirror your state into the OS URL
signal({ route: { query: { noteId: null } } })          // remove a key
```

To make deep links work:

1. Declare the parameter under `capabilities.queryParams` in `app-config.json`. See
   [app-manifest.md](app-manifest.md#capabilities).
2. Bind it with `useAppQueryParam` from `@antcde/vue-utils`. It returns a writable
   `ComputedRef<string | null>` synced both ways with the OS URL:

   ```ts
   const { comms } = injectContext()
   const noteId = useAppQueryParam(comms, 'noteId')                       // replaces the URL entry
   const clash = useAppQueryParam(comms, 'clash', { history: 'push' })    // Back returns to the previous value
   noteId.value = note.id   // the OS URL follows; null removes the key
   ```

   It starts from `context.initialRouteQuery` (signals sent before the handshake are lost, so that
   snapshot is the only reliable source at startup) and then follows every `route` the OS sends: a
   link opened while the app is running, Back and Forward, a task replaying its saved state.

`src/examples/tables/TablesExample.vue` does exactly this with `noteId`. Use `push` for a selection
the user would expect Back to undo; leave the default `replace` for anything that changes per keystroke.

If you use vue-router inside your app, mirror the router path into one query parameter in an
`afterEach` hook, and restore it from that parameter before the first navigation. Don't use the
iframe's own location as the source of truth.

## App state

`appState` is a string the OS stores in its URL hash, so it survives reloads and shared links.
Use it for small UI state (a selected tab, a zoom level). Serialise it yourself:

```ts
const tab = ref(appState.value || 'overview')
watch(tab, value => appState.value = value)
```

## Preferences that survive a reload

For a choice the user expects to stick (the last tab, hidden columns, a colour mode in a chart), use
`useAppStorage` from `@antcde/vue-utils`. It returns a `Ref` like VueUse's `useLocalStorage`, and is exactly that
when the app has an origin of its own. When the app runs sandboxed ([sandbox.md](sandbox.md)), where
`localStorage` is gone on reload, ANT-OS keeps the value for the app, per user.

```ts
const { comms } = injectContext()
const view = useAppStorage<'list' | 'board'>(comms, 'my-app.view', 'list')
```

- Keys are per app: pick any name, prefixing with the app's name keeps them readable.
- Small values only: 64 KB per value, 1 MB per app and user. Real data belongs in the app's tables.
- A sandboxed value loads once, shortly after start: it begins at the default and updates when it arrives.
- `appState` (above) is for state that belongs in the URL and a shared link; `useAppStorage` is for preferences.

Needs vue-utils 0.2.49 or later. The lower-level `comms.storage.load()` / `.set(key, value)` is
there for code outside Vue.

## Language and theme

- **Language:** `useAntI18n(comms)` sets vue-i18n's locale from `context.user.language`,
  falling back to `en`. Keep `en.json`, `nl.json` and `de.json` in step.
- **Theme:** `<v-app :theme="theme">` with
  `const theme = computed(() => colorMode.isDark.value ? 'dark' : 'light')`.
  UnoCSS `dark:` utilities and the ANT tokens follow automatically.

## Devices and the phone shell

ANT-OS runs on phones, tablets and desktops. On a phone it switches to the phone shell: one app
at a time, full screen, under the OS top bar. `useHostDevice` from `@antcde/vue-utils` tells you
where you are:

```ts
const { comms } = injectContext()
const { isPhone, isTouch } = useHostDevice(comms.context)
```

- **Use it for shell decisions:** a phone layout, bigger touch targets, no hover-only controls.
- **Lay out by your own width, not by the device.** A desktop split pane is as narrow as a phone.
  Use UnoCSS breakpoints for that.
- It reads `context.device`. On an OS that doesn't send one yet, it measures your own frame.
- `useDeviceClass()` is that frame measurement on its own (`device`, `isPhone`, `isCoarsePointer`,
  `isPortrait`, `width`, `height`), with the platform's breakpoints in `DEVICE_BREAKPOINTS`. Prefer
  `useHostDevice`; reach for these only when you need the measurement itself.

**Keep clear of the glass bar.** On a phone the OS bar floats over the bottom of your frame instead of
taking space from it. `context.insets.bottom` says how many CSS pixels it covers (`0` on tablet and
desktop, and while the app is immersive). Pad the end of anything that scrolls to the bottom, and lift
bottom-anchored buttons, by that amount:

```ts
const bottomInset = computed(() => comms.context.value.insets?.bottom ?? 0)
```

```vue
<div class="overflow-y-auto" :style="{ paddingBottom: `${bottomInset}px` }">…</div>
```

This is the one place a runtime value needs an inline `style`. For a fullscreen `AntDialogShell`,
`clear-dock` does the same.

Phone support is something you declare. Every app lists the devices it is built for, and on a
phone an app without phone support is marked "Not built for phones" and opens after a warning.
Apps are tablet and desktop only until you switch phone on. See
[publishing.md](publishing.md#supported-devices).

## Tour mode

While the OS product tour runs, `context.tourMode` is `true`. To take part in it, use
`AntTourZone` and `useAppTourMode()` from `@antcde/component-library`. See
[ui-and-design.md](ui-and-design.md).

## Pointing at the OS

Your app can explain the OS around it: spotlight one OS zone, or start one of the OS's guided tours.
`useOsTour(comms)` from `@antcde/vue-utils` sends the `startTour` signal and resolves when the OS
answers with `tourEnded`:

```ts
const { pointAt, startTour } = useOsTour(comms)

// Spotlight one zone, optionally with your own copy (plain text, in the user's language).
const outcome = await pointAt('notepad-task-flow', { description: t('help.flowLivesHere') })

// Or run a whole tour: 'startup', 'notepad' or 'store'.
await startTour('notepad')
```

The outcome is `'completed'`, `'dismissed'`, `'unavailable'` (unknown id, or a zone this user can't
see: no open task, not a publisher, a tour the phone doesn't have) or `'busy'` (another tour is running).
A tour that leaves your screen brings the user back to your app when it ends. The zone ids are the
`TourZoneId` type in `@antcde/connect-ts`.

## Don't

- Don't fetch the current user, workspace or project. Read `comms.context`.
- Don't build your own header bar, snackbar or task detail screen.
- Don't use `context.task` (deprecated) or the raw colour mode (it can be `'auto'`).
- Don't size your layout from the device class. Use your own width; the device class is for shell decisions.
- Don't change the top-level URL or use the iframe's own URL as shareable state. Use
  `signal({ route })`.

## See also

- [signals-and-realtime.md](signals-and-realtime.md): everything else you can ask the OS
- [calling-the-api.md](calling-the-api.md)
- [pitfalls.md](pitfalls.md)
