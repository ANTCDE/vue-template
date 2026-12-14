# Developing, building and publishing

> **TL;DR** Develop with `pnpm dev`, viewed inside ANT-OS at `/developer/<port>`. `pnpm build` produces
> `dist/app.zip` for the App Store. A published app is installed on a workspace, then activated per
> project, and activation creates the tables your `app-config.json` declares.
> **Use when** running the app locally, cutting a release, or deciding how to host the app.

## Rules

- **Keep three versions in step:** `package.json` `version`, `app-config.json` `version` and the newest
  heading in `CHANGELOG.md`.
- **Every upload has a higher version than the app's highest so far**, compared across majors. A lower
  version is refused with a 422, one that already exists as "already exists". The Store never renumbers
  a build: fix the number in `app-config.json` and upload again.
- **Write the CHANGELOG and README for users.** Both are bundled into the build and shown in the App
  Store, and the CHANGELOG entry for the version becomes its release notes. See
  [Writing the CHANGELOG](#writing-the-changelog).
- **Declare tables in `app-config.json`; don't create them from code.** Activation creates and updates
  them for you.
- **Treat columns as permanent.** Activation adds and updates columns but never drops them, so removing or
  renaming a column in the manifest does not remove the old column or its data.
- **To publish, you need an ANT workspace of your own.** External parties get their own ANT workspace, and
  that workspace lets them publish apps.

## Canonical pattern: a release

1. Bump `version` in `package.json` **and** `app-config.json` to the same, higher number.
2. Add a `CHANGELOG.md` entry for that version, written for your users.
3. `pnpm build`, then check that `dist/app.zip` contains `app-config.json`, `README.md` and `CHANGELOG.md`.
4. Upload `dist/app.zip` as a new version in the App Store. The upload dialog fills the release notes
   from your CHANGELOG entry; you can still edit them.
5. Check the version's **App configuration** in the Store: anything listed under "Ignored keys" is a
   typo or a key the platform doesn't read (see [app-manifest.md](app-manifest.md)).
6. Publish it on a channel. Only then can workspaces install it.

## Writing the CHANGELOG

Every upload needs release notes for its version. The Store reads them from `CHANGELOG.md`: the entry
whose heading matches `version` in `app-config.json`, up to the next version heading (the heading itself
is left out, because the listing already labels the version). Without a matching entry you have to type
the notes in the upload dialog; an upload without notes is refused.

Newest first, one entry per version, in this shape:

```md
### v1.4.0

#### Features
- **Drag to reorder** — cards can be moved between columns by dragging.

#### Fixes
- **Switching project no longer shows the old list** — the list now refreshes when you change project.

### v1.3.2
...
```

- The headings are `#### Features`, `#### Fixes` and `#### Improvements`. Leave out a section that has
  nothing in it.
- Each bullet starts with a **bold lead-in** naming what a user would look for, then one plain sentence
  on what they can now do, or what was wrong and now works.
- Write for someone browsing the Store deciding whether to install the app. No component, table, file or
  endpoint names, no ticket numbers, no "refactored" or "under the hood".
- One idea per bullet, two to six bullets per release. For a release with nothing a user can see, write
  `- Behind-the-scenes improvements to speed and reliability.` under Improvements.
- `## 1.4.0` and `## [1.4.0] - 2026-10-07` (keepachangelog) headings are read too, but keep to `### v1.4.0`
  so all ANT apps read the same.

## Local development

```bash
pnpm install
pnpm dev            # serves the app on http://localhost:5174
```

Open ANT-OS and go to **`/developer`** (port 5174) or **`/developer/<port>`** for another port. The
developer route loads `http://localhost:<port>` inside the OS as a regular app frame. You then get the
real handshake, context, toolbar, signals and API proxy, using your own login and the workspace/project you
select in the OS.

Opening `http://localhost:5174` directly gives you a page with no OS around it. The app then waits for a
host that never answers. See [shell-integration.md](shell-integration.md).

## Build output

```bash
pnpm build
```

1. Clears `dist/`, then runs `vite build`.
2. Copies `app-config.json`, `README.md` and `CHANGELOG.md` into `dist/`.
3. Zips everything into **`dist/app.zip`**, which is what you upload as a new version.

Check before uploading:

```bash
unzip -l dist/app.zip | grep -E 'app-config.json|README.md|CHANGELOG.md'
```

The Vite factory builds with `base: '/__APP_URL__/'`. Leave that alone for apps uploaded to the App
Store.

## The lifecycle in the App Store

The SDK's `connect.apps` service describes the model:

| Step | What happens |
|---|---|
| **App** | Created once by the publisher. It carries title, description, media and category. |
| **Version** | One per uploaded `app.zip`. The store reads the version's `app-config.json`, `README.md` and `CHANGELOG.md`. |
| **Release channel** | Every app has a default channel, and you can add more (for example a beta channel limited to specific workspaces). Each channel points at an active version. |
| **Install** | A workspace installs the app (`installApp(licenseId, versionId, channelId?)`). This makes it available inside that workspace. |
| **Activate** | The app is activated in a project (`activateApp(projectId, versionId, channelId?)`). This is when project tables from `app-config.json` are created or updated. Tables with `"context": "license"` are created at workspace level instead. |
| **Update** | Workspaces and projects follow their channel; auto-update can be switched on per workspace or project. |
| **Deprecate** | A publisher can deprecate an app with a message, and later undeprecate it. |

**Only the current release installs.** Install and activate take a channel's current release: an
unpublished, superseded or pulled build is refused. A workspace or project already on an older version
keeps it until it updates.

**Shared tables.** If two apps declare the same table name in the same scope, they share it: both
read and write the same records. This is a valid way for apps to work on common data. Keep the column
declarations compatible, because both apps' activations update the same table.

Bump the version for every upload, and describe the change in `CHANGELOG.md` the way a user would
want to read it.

What each manifest key does on install, update and uninstall is in the Store's **App configuration
guide** (under the publisher Guides) and in [app-manifest.md](app-manifest.md).

## Supported devices

Each app lists the devices it is built for: **phone**, **tablet** and **desktop/laptop**. Set them
under **General → Supported devices** in the app's store management. At least one stays on.

- New and existing apps start as tablet and desktop. Phone is opt-in.
- Switch a device on once the versions on your channels work there. It is a setting on the app, not
  on a version, so a workspace still on an older version gets the same label.
- On a device the app doesn't support, the dashboard marks it ("Not built for phones") and shows a
  warning before it opens. Users can still open it.

To build for phones, see [shell-integration.md](shell-integration.md#devices-and-the-phone-shell).

## Externally hosted apps

Instead of uploading a zip, an app can be registered with an **absolute URL** that you host
yourself. Third parties may do this. Two consequences:

1. **Assets and base path are yours.** Override the factory's `base` to the path you serve from:

   ```ts
   // vite.config.ts
   export default createAntViteConfig(import.meta.url, { base: '/' })
   ```

2. **You may authenticate with your own token.** By default `useCommsClient()` sends every `connect.*`
   call through the OS, which adds the user's session and the current workspace/project/task. An
   externally hosted app can use its own API client instead:

   ```ts
   import { newAntConnect, newAntHttpClient } from '@antcde/connect-ts'
   import { useCommsClient } from '@antcde/vue-utils'

   const connect = newAntConnect(newAntHttpClient({ baseUrl: 'https://<your ANT API host>', token }))
   const comms = useCommsClient(connect)
   ```

   In this mode the calls go straight from your app to the API with your token. The OS does **not** add
   anything:
   - pass workspace, project and task ids explicitly in every call;
   - handle 401/403 and token refresh yourself;
   - expect no automatic error toast for failed calls.

   Context, toolbar, notifications and signals still come from the OS as usual.

3. **Your origin and the environment's CORS.**
   - **DMS uploads need nothing:** with `comms.uploadDmsFiles` the OS performs the transfer from its
     own origin. A presigned `PUT` you make yourself is refused from your domain; see
     [capabilities/files-dms.md](capabilities/files-dms.md#uploading-files-commsuploaddmsfiles).
   - **In own-token mode, every API call leaves from your domain.** The environment's API CORS
     allowlist must contain your exact origin. Ask the environment's operator to add it.

Most apps should keep the default proxy mode: the app holds no token at all, and access is always
exactly what the signed-in user is allowed to do. See [calling-the-api.md](calling-the-api.md).

## Don't

- Don't upload a zip whose `app-config.json` version differs from `package.json`, or that isn't higher
  than your last upload.
- Don't rename or retype a column in the manifest and expect the old one to disappear.
- Don't create your app's tables from code at runtime. Declare them, and let activation create them.
- Don't hard-code workspace or project ids. They come from the context (proxy mode) or from your own
  configuration (own-token mode).

## See also

- [app-manifest.md](app-manifest.md): every `app-config.json` field
- [capabilities/tables.md](capabilities/tables.md): using the tables you declared
- [app-anatomy.md](app-anatomy.md): scripts and project layout
- [concepts.md](concepts.md): workspaces, projects and how apps fit in
- [pitfalls.md](pitfalls.md)
