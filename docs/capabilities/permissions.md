# Permissions

> **TL;DR** Users get permissions per workspace and per project through roles. The OS sends them to
> your app in `comms.context`. Check them with `usePermissions(context)` to show or hide UI. The
> API enforces them regardless.
> **Use when** a button, a screen or a write action should only appear for users who may use it.

## Concepts

- **Two levels:**
  - `context.value.workspace.user_permissions` and `.user_is_admin`
  - `context.value.project.user_permissions` and `.user_is_admin`

  Both permission maps are `Record<permissionName, boolean>`. Roles are listed in `user_roles`.
  **The maps hold role grants only.** An admin without a role sees `false` in them, so never check
  `user_permissions` directly. Use the `usePermissions` helpers below, which add the admin rights.
- **No global admin.** `isGlobalAdmin` is deprecated and always `false`; use `isWorkspaceAdmin` or
  `isProjectAdmin`. The `isLicense*` / `hasLicense*` names are deprecated aliases of the `Workspace` ones.
- **Admin bypass.** These are the rules in `usePermissions` (published `@antcde/vue-utils`):
  - A workspace admin passes every `hasWorkspace*` and `hasProjectPermission` check.
  - `isProjectAdmin` is true for the project's own admin **and** for a workspace admin.
  - `hasProjectPermission` does **not** include the project's own admin. When a project admin
    should pass, check `isProjectAdmin || hasProjectPermission(…)` yourself.
- **Resource-level permissions.** Some resources carry their own:
  - Every dynamic table query result has `permissions['tables.read' | 'tables.create' | …]`
    (see [tables.md](tables.md)).
  - Every DMS file has `permissions['dms.read' | 'dms.upload' | 'dms.delete' | 'dms.configure']`
    (see [files-dms.md](files-dms.md)).
- **Row security.** A table can be switched to row-level security: members then only see the rows their
  roles' rules allow, and each row returned carries `_can_update` / `_can_delete` for the reader. The
  server applies it to every query, so your code queries as usual. An app declares the roles and rules in
  `app-config.json` (`roles`, `tables[].access`, `tables[].row_security`; see
  [../app-manifest.md](../app-manifest.md#roles-and-row-access)). It needs the environment's
  `row_security` feature, which is on in production.
- **Archived projects.** `context.value.projectReadOnly` is `true` when the selected project is
  archived. The API refuses every write there, whatever the user's permissions.

## Rules

- Read permissions from `comms.context`. Don't fetch them yourself; the OS keeps them up to date
  when the user switches workspace or project.
- Treat checks in the UI as UX only. The API enforces every permission, so the only purpose of
  gating is that users never see a button that will fail.
- Hide or disable write actions when `projectReadOnly` is true, before the user meets a refusal.
- For **table** actions, use the table's `permissions` combined with `isProjectAdmin` (the
  template's Tables example shows how). On a row-secured table, gate per-row edit and delete on the
  row's `_can_update` / `_can_delete` as well.
- For **file** actions, use each file's own `permissions` as they are. The server already computed
  them, admin rights included. For a folder, rename and move depend on its parent's permissions.
- Fail closed. With no workspace or project selected, `usePermissions` returns `false`, and your UI
  should treat that as "not allowed".

## Canonical pattern

The template exposes `permissions` once, from `src/stores/app.store.ts`:

```ts
// src/stores/app.store.ts
const permissions = usePermissions(context) // context = injectContext().comms.context

// anywhere
const { permissions, readOnly } = useGlobalStore()
const canConfigureTriggers = computed(() =>
  !readOnly.value
  && (permissions.isProjectAdmin.value || permissions.hasProjectPermission('triggers.configure')))
```

```vue
<v-btn v-if="canConfigureTriggers" :text="t('triggers.new')" @click="create" />
```

`usePermissions(context)` returns:

| Member | Type | Meaning |
|---|---|---|
| `isWorkspaceAdmin` | `ComputedRef<boolean>` | Admin of the selected workspace |
| `isProjectAdmin` | `ComputedRef<boolean>` | Admin of the selected project, or a workspace admin |
| `hasWorkspacePermission(name)` | `boolean` | Workspace permission, a `LicensePermission` name (admins pass) |
| `hasWorkspaceRole(roleName)` | `boolean` | Holds a workspace role with this name (admins pass) |
| `hasProjectPermission(name)` | `boolean` | Project permission (workspace admins pass) |
| `hasProjectRole(roleName)` | `boolean` | Holds a project role with this name (all admins pass) |

## Permission names (typed in the published SDK)

| Workspace (`LicensePermission`) | Project (`ProjectPermission`) |
|---|---|
| `projects.create`, `projects.update`, `projects.delete` | `tasks.read`, `tasks.configure` |
| `triggers.read`, `triggers.configure` | `triggers.read`, `triggers.configure` |
| `tables.configure` | `tables.configure` |
| `apps.configure` | `apps.configure` |
| `rbac.configure` | `rbac.configure` |
| `users.configure` | `users.read`, `users.configure` |
| | `sbs.configure` |

The maps are also typed `Record<string, boolean>`, so other permission names the backend sends can
be checked too, e.g. `dms.read`, `dms.upload`, `dms.delete` and `dms.configure` on a project. An
unknown name returns `false`.

Prefer permissions over role names: a workspace can rename its roles, but permission names are
stable.

## Managing access (rarely needed)

Most apps only **check** permissions. Users and roles are managed in the OS's RBAC apps. If your
app really has to manage access:

| Call | Purpose |
|---|---|
| `rbacRoles.fetchRoles(resourceType, resourceId)` | Roles of a workspace or project |
| `rbacRoles.createRole` / `updateRole` / `deleteRole` | Manage roles |
| `rbacRoles.givePermission` / `revokePermission` | Change a role's permissions, one at a time |
| `rbacRoles.addUserRole` / `removeUserRole` | Assign users to roles, one at a time |
| `rbacPermissions.fetchUserRolesAndPermissions(resource, resourceId)` | The current user's roles and permissions |
| `rbacPermissions.giveUserResourcePermissions` / `revokeUserResourcePermissions` | Direct, per-resource grants to a user |
| `tableAccess.getAccess(tableId)` / `putAccess(tableId, grants)` | A table's row security: which role may read, create, update or delete which rows (`conditions: null` means every row). `putAccess` replaces all links. 404 while the environment's `row_security` feature is off |
| `tableAccess.getRecordGrants` / `createRecordGrant` / `deleteRecordGrant(tableId, recordId, …)` | Share one row with a role (`read`, `update` or `delete`) beyond what the rules allow; `getRecordGrantCounts(tableId)` counts them per role |

## Don't

- Don't use permission checks as security. A hidden button is not an authorization layer.
- Don't call `hasProjectPermission` alone where project admins should also pass.
- Don't cache permissions across a workspace or project switch. Derive them with `computed` from the
  context, as `usePermissions` does.

## See also

[tables.md](tables.md) · [files-dms.md](files-dms.md) · [triggers.md](triggers.md) ·
[../concepts.md](../concepts.md) · [../shell-integration.md](../shell-integration.md)
