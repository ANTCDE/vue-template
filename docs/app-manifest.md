# The app manifest: `app-config.json`

> **TL;DR** `app-config.json` tells ANT-OS and the App Store which build this is (`version`,
> `tagline`), what the app needs in every workspace or project it is installed in (`tables`, `roles`,
> `resource_types`, document folders), what optional starting structure it offers (`presets`), which
> app-to-app topics it uses (`signals.topics`), and which deep-link parameters and intents it supports
> (`capabilities`). It is bundled into the build and sent to the OS when the app connects.
> **Use when** your app needs its own data tables, roles or types, talks to other apps, or should be
> deep-linkable or drivable by the OS assistant.

The file has a JSON Schema. Keep the `$schema` line, and your editor will autocomplete and
validate:

```json
{ "$schema": "node_modules/@antcde/connect-ts/schemas/app-config.schema.json" }
```

Every upload is checked against the schema; a problem is refused with a 422 that names the path
(`/tables/0/columns/2/type: …`). Unknown keys are **ignored, not refused**, so a typo goes unnoticed.
After an upload, open the version under **Versions** in the app's Store management and look at its
**App configuration**: it lists the keys it recognised and, under "Ignored keys", the ones the platform
doesn't read. The Store's publisher **Guides** include the full **App configuration guide**, with an
example per key and what update and uninstall do.

**Install creates, update adds, uninstall keeps.** Each install creates what the manifest declares in
its scope. Each update adds what is new. Nothing is ever removed or retyped, and uninstalling leaves
tables, data, roles and types in place, only no longer locked as your app's. Names are identities:
renaming a table, column or role in a later version creates a second one next to the first.

## Rules

- Keep `version` equal to `package.json` and the newest `CHANGELOG.md` entry, and higher than any
  version you uploaded before.
- Always include `tables`; `[]` when the app stores no data.
- Give tables a distinctive uppercase prefix for your app (`ACME_…`).
- Treat tables, columns and roles as permanent: updates add, never drop, rename or retype.
- Declare the topics you send or receive, and the query parameters you read.
- Keep the `$schema` line, so editors validate the file.

## Canonical pattern

The template's own `app-config.json`: one project table (`TEMPLATE_NOTES`), one topic
(`template-note-selected`) and one deep-link parameter (`noteId`). Each is used by an example tab.

## Top level

| Key | Required | Meaning |
| --- | --- | --- |
| `version` | yes | Semver. Must equal `package.json` `version` and the newest `CHANGELOG.md` entry. Each upload must be higher than the app's highest version so far, or it is refused (422) |
| `tagline` | | One-line description under the app's name in the Store. **Overwrites** the listing's tagline on every upload |
| `tables` | yes | Tables created where the app is installed. `[]` when the app stores no data |
| `roles` | | Roles the app needs; table `access` rules name them. See [Roles and row access](#roles-and-row-access) |
| `resource_types` | | Custom task and project types. See [Task and project types](#resource_types-task-and-project-types) |
| `presets` | | Optional starting structure. See [Presets](#presets) |
| `signals` | | App-to-app topics. Documentation only; the platform creates nothing for them |
| `capabilities` | | Deep-link query parameters and intents. Passed through as written, **not checked** on upload |
| `browser_permissions` | | Browser features a sandboxed build may use. See [Browser permissions and external hosts](#browser-permissions-and-external-hosts) |
| `external_hosts` | | Third-party hosts the OS calls for a sandboxed build. See [Browser permissions and external hosts](#browser-permissions-and-external-hosts) |

There is no `title`: the app's name is part of its Store listing. A `title` key is ignored (it shows
up under "Ignored keys").

## `tables`

```json
"tables": [
  {
    "name": "TEMPLATE_NOTES",
    "context": "project",
    "columns": [
      { "name": "title", "type": "text", "required": true, "hint": "Short title of the note" },
      { "name": "body", "type": "text-field" },
      { "name": "status", "type": "dropdown", "options_value": ["open", "done"], "default_value": "open" },
      { "name": "due", "type": "date" }
    ]
  }
]
```

**Table keys**

| Key | Meaning |
| --- | --- |
| `name` | Table name, unique within the app, and its identity across versions. Use a distinctive uppercase prefix for your app (`ACME_INSPECTIONS`); the name is how you query it |
| `context` | `project` (default): one table per project the app is activated in. `license`: one workspace-wide table |
| `broadcasts_changes` | `true` sends a live event when rows change, so open screens refresh. Follows your latest version, on or off |
| `row_security`, `access` | Row-level security and per-role rules. See [Roles and row access](#roles-and-row-access) |
| `columns` | At least one column |
| `master_table` | Accepted for compatibility; the platform does nothing with it. Leave it out |

**Column keys**

| Key | Meaning | On update |
| --- | --- | --- |
| `name` | Column name, its identity across versions. Reserved: `id`, `session`, `created_at`, `updated_at`, `deleted_at` | |
| `type` | `text`, `text-field` (long text), `integer`, `float`, `boolean`, `date`, `dropdown`, `email`, `link`, `document` (file), `sbscode`, `table`, `uuid` (an id; required for a `reference`) | Never changed |
| `required` | Value required | Follows your latest version |
| `is_unique` | Values unique across the **whole** table (not per project or per anything else) | Follows your latest version |
| `is_indexed` | Indexed, for columns you filter or sort on. At most 5 per table; not on `text-field` or `link` | Only ever turned **on**, never off: another app may rely on the index |
| `hint` | Help text shown to users | Follows your latest version |
| `field_name` | Display name in the UI | Set at creation only |
| `options_value` | Allowed values; required for `dropdown` | Set at creation only; the customer's afterwards |
| `default_value` | Default for new records, in the column's JSON type (`true`, `5`, `"open"`). For a dropdown, one of `options_value` | Set at creation only |
| `reference` | Points a `uuid` column at another table's row, or at a user, task, project or role. See [References](#references) | A missing reference is added |
| `dms_folder` | For a `document` column: the folder its files go to. See [Document folders](#document-folders) | Created when missing |

**What activation does.** Tables are created when a workspace activates the app in a project
(project tables) or for the workspace (workspace tables). Activating a new version **adds columns but
never drops them**. A column you remove from the manifest keeps existing with its data (it is only
unlocked), so plan renames as "add new, migrate, stop using old". If the project already has a table
with the declared name, activation **adopts** it: it adds missing columns and updates existing ones as
the "On update" column above says. While your app is installed, a customer can't rename or delete your
tables and columns, or change a column's reference, required, unique or index setting.

**Local development.** An app opened from `/developer/<port>` is never activated, so its declared
tables don't exist yet. See [app-anatomy.md](app-anatomy.md#declared-tables-dont-exist-in-developer-mode)
for the two ways to get them.

**Shared tables.** Several apps may declare the same table name. They then simply work on the
same data, which is a legitimate way for apps to share a dataset. Keep their column
declarations compatible.

How to read and write these tables: [capabilities/tables.md](capabilities/tables.md).

### References

A `uuid` column can point at a row of another table, or at a user, task, project or role. Tables may
reference each other in any order: references are applied once every table exists.

```json
{ "name": "building", "type": "uuid", "reference": { "target_table": "ACME_BUILDINGS", "display_column": "name", "enforce_integrity": true } },
{ "name": "inspector", "type": "uuid", "reference": { "target_type": "user" } }
```

| Key | Meaning |
| --- | --- |
| `target_type` | `table` (default), `user`, `task`, `project` or `role` |
| `target_table` | The target table's name. Required when the target is a table |
| `target_column` | Match a column of the target instead of its row id. Usually left out |
| `display_column` / `display_field` | What is shown instead of the id: a column of the target table, or a field of a system entity (a user's name). Filled in when empty, never changed after |
| `enforce_integrity` | Refuse a value that matches no target row. Only ever turned on |

### Document folders

A `document` column can say where its files go, as a path under the table owner's document root (the
project for a project table, the workspace for a workspace table):

```json
{ "name": "photos", "type": "document", "dms_folder": "Inspections/Photos" }
```

Missing folders are created on install and update, and locked as your app's. Segments are separated by
`/`, may not be empty and may not start with a dot. Users need the upload right on the folder.

## Roles and row access

Declare the roles your app needs under `roles`, then say per table what each role may do. Each install
finds a role of that name in its scope, or creates it. A same-named role that no app manages is never
taken over (its members would get your access); the install reports it.

```json
"roles": {
  "planner": { "name": "Planner", "description": "Plans the inspections" },
  "inspector": { "name": "Inspector" }
},
"tables": [
  {
    "name": "ACME_INSPECTIONS",
    "row_security": true,
    "columns": [
      { "name": "inspector", "type": "uuid", "reference": { "target_type": "user" } },
      { "name": "status", "type": "dropdown", "options_value": ["Open", "Approved"] }
    ],
    "access": {
      "planner": { "read": true, "create": true, "update": true },
      "inspector": {
        "read": [
          { "inspector": [{ "operator": "=", "value": "$user.id", "boolean": "and" }] },
          { "status": [{ "operator": "=", "value": "Approved", "boolean": "and" }] }
        ],
        "update": [{ "inspector": [{ "operator": "=", "value": "$user.id", "boolean": "and" }] }]
      }
    }
  }
]
```

Inspectors read their own rows and every approved one, and update only their own; planners read,
create and update everything.

- `access`: role key → action (`read`, `create`, `update`, `delete`) → `true` (every row) or a rule.
  Every role key must be declared in `roles`.
- A rule is a list of **OR** branches. Inside a branch, columns are combined with **AND**. Each
  condition has `operator`, `boolean` (`and`/`or`) and `value` or `values`.
- Operators: `=`, `<>`, `<`, `>`, `<=`, `>=`, `like`, `not like`, `between` and `not between` (with
  `values: [min, max]`), `is null`, `is not null`, and `visible` (the reference points at a row of your
  app the user may see). `=` with `values: [...]` matches a set. `{ "$has": { "table", "column" } }` as
  a branch key matches rows a visible row of that table points at.
- Values may be `$user.id`, `$user.role_ids` or `$role.<key>`.
- At most 5 rule columns per table; `text-field` and `link` columns can't be used. The system columns
  `created_by`, `parent` and `task_id` can.
- `row_security: true` switches the table on only while it is still empty. A table that already holds
  rows stays off, and the customer's Configuration tab shows it.
- Updates add missing links; a link the customer's admin removed stays removed.
- Requires the environment's row-security feature. Without it these keys are accepted and ignored.

How row security looks from your code: [capabilities/permissions.md](capabilities/permissions.md).

## `resource_types`: task and project types

Custom task and project types with their own fields, created in the workspace:

```json
"resource_types": {
  "task": [
    {
      "key": "inspection",
      "label": "Inspection",
      "fields": [
        { "key": "severity", "label": "Severity", "data_type": "select", "options": { "choices": ["Low", "High"] }, "is_required": true }
      ]
    }
  ]
}
```

- `task` and/or `project`, each a list of `{ key, label, description?, fields? }`. Keys are slugs.
- A field is `{ key, label, data_type, is_required?, is_hidden?, options? }`; `data_type` is `string`,
  `int`, `float`, `bool`, `date`, `datetime`, `uuid`, `select` or `json`.
- Created when the app is installed in the workspace or any of its projects, if the installing user may
  configure the workspace's types; otherwise a workspace admin adds them with the Store's configuration sync.
- Only adds: a type with the same key is adopted, and nothing is changed or removed.

Using them: [capabilities/types-and-templates.md](capabilities/types-and-templates.md).

## Presets

A preset is optional starting structure your app offers but never forces: labels, document folders,
roles with their grants, workflow templates, extra tables. A **starter kit** or **bundle** that includes
your app applies the presets it selects. Where the environment's `install_presets` feature is on (not yet in production), the
buyer also picks presets on a plain Store install, and a workspace admin can apply them later from the
app's Configuration. Either way a preset is applied **once per workspace**; afterwards it belongs to the
customer, and updates and reinstalls never apply it again.

```json
"presets": {
  "planning": {
    "name": "Planning board",
    "description": "Labels, a drawings folder, a planner role and an intake workflow",
    "spec": {
      "labels": [{ "key": "urgent", "name": "Urgent", "color": "#d32f2f" }],
      "dms_folders": [{ "key": "drawings", "name": "Drawings" }],
      "roles": [{
        "key": "planner",
        "name": "Planner",
        "grants": [
          { "subject": "table:ACME_INSPECTIONS", "permissions": ["tables.read", "tables.update"] },
          { "subject": "folder:drawings", "permissions": ["dms.read", "dms.upload"] }
        ]
      }],
      "workflows": [{
        "key": "intake",
        "name": "Intake",
        "tasks": [
          { "key": "plan", "title": "Plan the inspection", "duration_days": 2 },
          { "key": "visit", "title": "Visit the site", "predecessors": ["plan"], "duration_days": 1 }
        ]
      }]
    }
  }
}
```

| `spec` section | Entries |
| --- | --- |
| `tables` | The shape of top-level `tables`, created **unmanaged**: the customer may change them. `access` and `row_security` are refused here |
| `labels` | `key`, `name`, `color?`, `icon?`, `parent?` (a label key), `scope?` (`license` or `project`) |
| `dms_folders` | `key`, `name`, `parent?` (a folder key, same scope), `scope?` |
| `roles` | `key`, `name`, `scope?`, `assign_admin?` (default `true`: the installing admin gets the role), `grants[{ subject, permissions }]`. Subjects: `table:<name>`, `folder:<key>`, `app:<appId>` |
| `workflows` | `key`, `name`, `scope?`, `tasks[{ key, title, parent?, predecessors[], duration_days?, app_id?, app_state? }]`. Preset tasks can't run triggers |

- Preset keys are lowercase letters, digits, `-` and `_`. A preset takes only `name`, `description` and
  `spec`, so a misspelt key is refused.
- Presets hold structure only: no records, files, demo project or triggers.
- Your app must not depend on a preset's tables or roles; anything it needs belongs in the top-level keys.

## Browser permissions and external hosts

Both matter when the app runs sandboxed ([sandbox.md](sandbox.md)); both take effect for the build that
declares them, and an unknown value fails the upload.

```json
{
  "browser_permissions": ["camera", "geolocation"],
  "external_hosts": ["api.example.com"]
}
```

| Key | Allowed values | What it does |
| --- | --- | --- |
| `browser_permissions` | `camera`, `microphone`, `geolocation`, `fullscreen` | Granted to the app's frame. `clipboard-write` is always granted. Capture with `comms.captureMedia` ([capabilities/media-capture.md](capabilities/media-capture.md)) |
| `external_hosts` | Plain lowercase host names (`api.example.com`): no scheme, port, path, wildcard or IP address; at most 50 | The hosts `comms.externalFetch` may reach ([calling-the-api.md](calling-the-api.md#third-party-services)). Never an ANT host |

A `verified` app also always gets `camera` and `geolocation`.

## `signals`

```json
"signals": {
  "topics": {
    "template-note-selected": {
      "scope": "project",
      "description": "Published when a user picks a note, so other apps can follow along.",
      "direction": ["send", "receive"],
      "schema": {
        "type": "object",
        "properties": { "message": { "type": "string" } },
        "required": ["message"]
      }
    }
  }
}
```

| Key | Meaning |
| --- | --- |
| topic name (the object key) | Letters, digits, `-`, `_`; no dots |
| `scope` | `project` (default) or `license`: who shares the channel |
| `description` | Shown in the App Store |
| `direction` | `["send"]`, `["receive"]` or both; defaults to `["receive"]` |
| `schema` | JSON Schema of `data`. Documentation for other app developers, not enforced at runtime |

The declaration documents your app's contract. Sending and receiving happen at runtime with
`signal({ topic })`. See [signals-and-realtime.md](signals-and-realtime.md#topics-app-to-app-messages).

## `capabilities`

Describes what the app can be **driven to do via the URL**. The OS uses it to filter and
validate the app-state it keeps in the URL, and its assistant uses it to build tools that open
your app in a given state.

```json
"capabilities": {
  "queryParams": {
    "noteId": { "type": "string", "description": "Id of the selected note.", "access": "readwrite" }
  },
  "intents": [
    { "id": "open-note", "description": "Open a specific note.", "params": ["noteId"] }
  ]
}
```

**`queryParams.<name>`**

| Key | Meaning |
| --- | --- |
| `type` | `string`, `number`, `boolean`, `date`, `time`, `datetime`. On the URL every value is a string; the type is a hint |
| `description` | What it does. The assistant reads this |
| `enum` | Allowed values |
| `multiple` | Several values (comma-separated on the URL) |
| `required` | Must be supplied to open the app |
| `access` | `read`: only reflects app state, never set from outside. `write` / `readwrite` (default): may be set to drive the app |

**`intents[]`:** `id` and `description` are required, and `params` lists the `queryParams` the
intent uses. Write descriptions for a reader who has never seen your app; the assistant matches
user requests against them.

Implementing a parameter means two things: read it at startup from
`context.initialRouteQuery`, and send changes back with `signal({ route: { query } })`. See
[shell-integration.md](shell-integration.md#navigation-and-url) and
`src/examples/tables/TablesExample.vue`.

## Sending the manifest to the OS

The template passes the manifest during the handshake:

```ts
// src/manifest.ts
import rawManifest from '../app-config.json?raw'
export const manifest: AppManifest = JSON.parse(rawManifest)

// src/plugins/context.ts
const comms = useCommsClient(undefined, undefined, manifest)
```

Keep this. The OS uses it for the running app (its manifest view, the assistant's tools),
independently of the copy in the App Store.

## Don't

- Don't remove or rename a column, table or role and expect the old one to disappear.
- Don't rely on `is_unique` per project. It is table-wide.
- Don't add keys the schema doesn't know, such as `title`. They are ignored; check the version's
  App configuration in the Store after an upload.
- Don't expect a changed `options_value` or `default_value` to reach installs that already have the
  column.

## See also

- [publishing.md](publishing.md): versions, install and activation
- [capabilities/tables.md](capabilities/tables.md)
