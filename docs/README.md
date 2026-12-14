# ANT app developer documentation

Start with [concepts.md](concepts.md) if ANT is new to you. AI assistants start at
[../AGENTS.md](../AGENTS.md).

**Foundations**

- [concepts.md](concepts.md): the shell, iframe apps, workspace → project → task, the app lifecycle
- [app-anatomy.md](app-anatomy.md): the template file by file, the feature-folder layout of a real app; running inside ANT-OS
- [shell-integration.md](shell-integration.md): context, toolbar, notifications, notepad, URL, theme, i18n, phones
- [calling-the-api.md](calling-the-api.md): `connect`, `useApi`, errors, pagination, service map
- [signals-and-realtime.md](signals-and-realtime.md): asking the OS, live updates, topics, channels
- [app-manifest.md](app-manifest.md): `app-config.json` reference: tables, roles and row access, types, presets
- [sandbox.md](sandbox.md): what changes when ANT runs the app sandboxed, and what to use instead

**Capabilities**

- [capabilities/tables.md](capabilities/tables.md): dynamic tables, server-side totals
- [capabilities/files-dms.md](capabilities/files-dms.md): documents and files
- [capabilities/tasks-and-workflows.md](capabilities/tasks-and-workflows.md): tasks, templates, workflows, recurring tasks
- [capabilities/triggers.md](capabilities/triggers.md): server-side actions
- [capabilities/vault.md](capabilities/vault.md): credentials and OAuth applications
- [capabilities/scripts.md](capabilities/scripts.md): server-side Python
- [capabilities/permissions.md](capabilities/permissions.md): roles and permissions, row security
- [capabilities/labels-sbs.md](capabilities/labels-sbs.md): labels and SBS codes
- [capabilities/feature-flags.md](capabilities/feature-flags.md): environment feature flags
- [capabilities/types-and-templates.md](capabilities/types-and-templates.md): custom types and project templates
- [capabilities/media-capture.md](capabilities/media-capture.md): photos, video and audio through ANT-OS

**Building and shipping**

- [ui-and-design.md](ui-and-design.md): tokens, shared components, accessibility, behaviour rules
- [testing.md](testing.md): test helpers and conventions
- [publishing.md](publishing.md): build, version, changelog style, publish, supported devices, self-hosting
- [scenarios.md](scenarios.md): how capabilities combine (illustrative examples)
- [pitfalls.md](pitfalls.md): symptom → cause → fix

Every capability has a working example in `src/examples/`.

Guides follow one shape: a TL;DR, **Rules**, a **Canonical pattern** that points at the template
file implementing it, and **Don't**. Three are reference material instead: `concepts.md` (the model),
`pitfalls.md` (symptom → cause → fix) and `scenarios.md` (illustrative walkthroughs).
