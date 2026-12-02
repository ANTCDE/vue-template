# Changelog

All notable changes to this app are documented here. This file is bundled into
the built app and shown in the ANT App Store.

### v2.1.0

#### Features
- **Note links follow Back and Forward** — the selected note in the tables example now follows the browser's Back and Forward buttons, and a link to a note opened while the app is running.

#### Improvements
- **Guides brought up to date with the platform** — server-side totals and counts, row-level security, recurring tasks and linked workflows, plan limits, the app configuration's roles, types and presets, and the behaviour rules the ANT apps follow.
- **Current platform libraries** — built on the latest published ANT libraries and tooling.

### v2.0.0

#### Features
- **One working example per platform capability** — tabs for the app's context and the OS toolbar, data tables, tasks, files, server-side triggers and messages between apps, each written the way a production app should be.
- **Uploads that work everywhere** — files are uploaded by ANT-OS itself, so uploading also works while developing locally and in apps you host yourself, with progress, cancel and a clear report of any file that failed.
- **A clear state for a table that isn't there yet** — the tables example explains when its table hasn't been set up in the project, and offers to create it while you develop.
- **Deep links and app-to-app messages** — the example table, message topic and link parameter are declared in the app's configuration, and the app shares that configuration with ANT-OS when it opens.

#### Fixes
- **Dark mode follows ANT-OS reliably** — the app switches theme together with the OS, including when the OS follows the system setting.
- **Uploading is available to project and licence admins** — not only to users with an explicit upload right, and the files list shows newest first and says why uploading is unavailable.

#### Improvements
- Behind-the-scenes improvements to speed and reliability.

### v1.0.0

#### Features
- **ANT app starter** — a ready-to-run app for ANT-OS with the ANT look, light and dark themes, translations and tests set up.
