# UI and design

> **TL;DR** Your app is one pane inside ANT-OS and should look like the rest of it. Build screens from the
> shared vocabulary in `@antcde/component-library` (`Ant*` components and `ant-*` classes) and the ANT
> tokens, Vuetify only for controls with real behaviour; name every control and translate every string.
> **Use when** building or reviewing any screen, choosing a component, or adding user-facing text.

## Rules

- **Don't rebuild the chrome.** The OS already renders the title bar, app-wide search, toasts, notepad and
  navigation. Drive them through `comms` (see [shell-integration.md](shell-integration.md)): no app-local
  toolbar or snackbar. A search that filters one list sits in that list's header (below).
- **Use the factories.** `createAntVuetify()` (Vuetify), `createAntUnoConfig()` (UnoCSS) and
  `createAntViteConfig(import.meta.url)` (Vite) give you the ANT themes, tokens, shortcuts and the CSS layer
  order. Don't import `layer-order.css` or fonts yourself; pass overrides to the factories instead.
- **The library first.** If `@antcde/component-library` has it, use it rather than redrawing it. Then
  Vuetify for behaviour (`v-menu`, `v-tooltip`, `v-data-table*`, `v-pagination`), then plain HTML with
  `ant-*` classes and UnoCSS utilities. A `<style>` block is the last resort.
- **Tokens, never raw values.** No hex colours, Tailwind palette names (`bg-blue-500`), `style=""`, raw
  font sizes (`text-[13px]`), Vuetify typography classes (`text-h6`), `elevation-*` or one-off radii. Tokens
  follow the theme, so dark mode works for free.
- **Theme from `colorMode.isDark`.** The raw colour mode can be `'auto'`, which is not a Vuetify theme:

  ```ts
  const { colorMode } = injectContext()
  const theme = computed(() => colorMode.isDark.value ? 'dark' : 'light') // <v-app :theme="theme">
  ```
- **Give every interactive control an accessible name.** Icon-only buttons need `aria-label`; a menu
  activator too. A tooltip is not a name.
- **Translate every user-facing string** with `t()`, and keep `en`, `nl` and `de` in step. Sentence case;
  buttons are verbs. In copy a license is a **workspace** and its plan a **Plan**.
- **Keep components small.** 250 lines at most for a component, composable or store; start splitting
  at 200. See [app-anatomy.md](app-anatomy.md#growing-past-the-examples) for where the pieces go.

## Canonical pattern

The app's views are `AntTabs` under the OS toolbar (`src/App.vue`); each view is an `ant-page` with one page
head and sections (`src/examples/*/`, through `_shared/ExamplePage.vue`):

```vue
<v-main class="flex flex-col h-screen bg-ant-surface">
  <AntTabs v-model="view" :tabs="views" :aria-label="t('app.views')" :panel-id="id => `panel-${id}`" />
  <div :id="`panel-${view}`" role="tabpanel" class="flex-1 min-h-0 overflow-y-auto relative">
    <main class="ant-page">
      <header class="ant-page-head">
        <div>
          <h1 class="ant-page-title m-0">{{ t('notes.title') }}</h1>
          <p class="ant-page-sub">{{ t('notes.sub') }}</p>
        </div>
        <v-btn color="primary" variant="flat" prepend-icon="mdi-plus" :text="t('notes.new')" @click="open = true" />
      </header>
      <AntSectionCard padding="flush">
        <template #title>{{ t('notes.all') }}</template>
        <template #action><AntSearchField v-model="search" … /></template>
        <AntAsyncContent :ready :has-data="notes.length > 0" :busy="isLoading" :error="failed ? t('notes.loadFailed') : null" @retry="load">
          <AntEmptyState v-if="!notes.length" compact icon="mdi-note-outline" :title="t('notes.empty')" />
          <NotesTable v-else :notes />
        </AntAsyncContent>
      </AntSectionCard>
    </main>
  </div>
</v-main>
```

- **One flat primary per view and per dialog**, in the page head on the right. Everything else is `variant="tonal"`
  or `"text"`; `size="small"` in section headers and rows.
- **Width:** `ant-page` (centred, 1320px). A view that is a workspace rather than a page (canvas, list with a
  side panel) runs full width instead. Never a per-app `max-w-[…]`.
- An in-view switch is `AntTabs variant="tray"`; narrowing a list is `AntFilterChips` or `AntFilterSelect`.

## Lists and tables

Up to about 100 rows: a plain `ant-table` in a flush `AntSectionCard` (`src/examples/tables/_NotesTable.vue`).
Larger, sortable or selectable: `v-data-table-server` or `v-data-table-virtual` with `density="compact"`.

- **Header:** the count as the section subtitle, the search and filters in `#action`.
- **Search:** `AntSearchField` with `shortcut-label="/"`; pressing `/` anywhere but in a field focuses it
  (`onKeyStroke('/', …)` calling the field's exposed `focus()`). On a phone use the OS toolbar search.
- **Rows:** `ant-table__row`; a click opens the item; the selected row is `bg-primary/5`. Identifiers in
  `font-mono`, numbers right-aligned with `ant-num`, status as `AntStatusPill small`, dates with `formatDate`.
- **Row actions:** `AntActionMenu` in the last cell (`@click.stop` on the cell, a `trigger-label` naming the
  row). Right-click on the row opens **the same items** at the pointer: a `v-menu :target="[x, y]"` holding
  `ant-pill-menu` / `ant-pill-menu__item` buttons. Build both from one `items(row)` function. A destructive
  item is `danger` with a `divider` above it.
- **States:** `AntAsyncContent` around the table (blocking placeholder, refresh bar, error with retry), and
  `AntEmptyState compact` in place of the table once a read succeeded with no rows.

## Dialogs

`AntDialogShell` always, never `v-dialog` + `v-card` + a coloured toolbar. Width 460 for a confirm, 540 (the
default) for a short form, 680–720 for a form with sections; `fullscreen` and `clear-dock` on a phone.

```vue
<AntDialogShell v-model="open" :width="460" :title="t('notes.deleteTitle')" :busy :persistent="busy" :close-label="t('common.close')">
  <p class="ant-body m-0">{{ t('notes.deleteBody', { title }) }}</p>
  <template #actions>
    <v-btn variant="text" :disabled="busy" :text="t('common.cancel')" @click="open = false" />
    <v-btn color="error" variant="flat" :loading="busy" :disabled="busy" :text="t('notes.delete')" @click="confirm" />
  </template>
</AntDialogShell>
```

Fields are `AntField` around `AntInput` / `AntSelect` / `AntNumberField`, never outlined `v-text-field`s.
A destructive confirm says what will be lost and uses `color="error"`. Busy and reset rules: below.

## Design tokens (UnoCSS)

`createAntUnoConfig()` adds these rules on top of `presetWind4`:

| Token | Use for |
|---|---|
| `bg-ant-surface` | The page background, sections and cards |
| `bg-ant-panel` | Bands and table headers (a see-through tint) |
| `bg-ant-panel-solid` | The same, opaque: sticky table headers |
| `bg-ant-inset` | Recessed areas: code blocks, wells, tracks |
| `bg-ant-hover` | Hover state on rows and list items |
| `text-heading` / `text-body` / `text-muted` / `text-disabled` | Text at 100 / 70 / 50 / 38% |
| `border-ant` | The hairline, with `border` / `border-b` / … It is the elevation: no shadows on cards |

Type has one scale, set by role: `ant-page-title`, `ant-page-sub`, `ant-section-title`, `ant-body` (13px,
paragraphs and cells), `ant-meta` (12px, counts and timestamps), `ant-fine`, `ant-overline`. `primary` is
for the main action, links, selection and focus; `success` / `warning` / `error` / `info` only inside
status pills and `ant-info-box` / `ant-warning-box` / `ant-error-box`. `dark:` variants and Vuetify's
breakpoints work as usual. Read the shortcuts in
`node_modules/@antcde/component-library/lib/build/uno.shortcuts*.ts` before inventing your own. Mind the
radius: `rounded-xl` is 24px in this config; write steps explicitly (`rounded-[12px]`).

## Components from `@antcde/component-library`

Import them by name from the package root. Only the root exports are public; anything an ANT app imports
from `@antcde/internal-components` is private and not available to you.

**Layout and state:**
- `AntTabs`: the app's views (`line`) or an in-view switch (`tray`). Items `{ value, label, icon?, count?, attention?, disabled? }`;
  pass `aria-label` and `panel-id`. The `#end` slot holds a view's action at the far end of the bar.
- `AntSectionCard`: a section (`#title`, `#subtitle`, `#action`; `padding="flush"` for tables and lists).
- `AntAsyncContent`: wraps fetched content. Props `ready`, `has-data`, `busy`, `error`, `@retry`. Get `ready`
  from `useLoadedFlag(isLoading, () => key, { hasData })` (`@antcde/vue-utils`), keyed on what makes the data re-read.
- `AntEmptyState` (`title`, `body`, `icon`, `compact`, `#actions`), `AntLoadingState`, `AntLoadingBar`.

**Fields and forms:**
- `AntField`: a label plus hint and error around any control.
- `AntInput`, `AntNumberField`, `AntSelect` (searches past 8 options; `variant="pill"` in panels),
  `AntMultiSelect`, `AntToggle`, `AntOptionPicker`, `AntSearchPicker` (add from a long or remote list).
- `AntRadioCards`, `AntCheckboxCards`: choices shown as cards.
- `AntSearchField`, `AntFilterChips`, `AntFilterSelect`: search and filtering.
- `AntPanelSection`: grouping a form into sections. `AntSaveBar`: the floating "unsaved changes" bar.
- `AntDialogShell`: dialog chrome (title, body, `actions` slot, `busy`).

**Feedback and actions:**
- `AntHintBanner`, `AntHintTip`: inline guidance. `AntNoticeAlert`: a state the user must act on.
- `AntStatusPill`: a status in words and colour (`PillTone`).
- `AntActionMenu`: an overflow menu of actions (`items`, `trigger-label`, `@select`).

**Other:**
- `AntBottomSheet`: a bottom sheet with detents; the system Back gesture closes it. `useSheetHistory(open)`
  gives your own overlay the same Back behaviour.
- `RichTextEditor`: rich text with mentions. `BaseDeleteDialog`: a delete confirmation.
- `formatBytes(bytes)`: a file size for display.
- `AntTourZone`: highlights a region while the OS tour is running. Connect it with
  `useAppTourMode().connectContext(comms.context)` (exported by `@antcde/vue-utils`, and re-exported by
  the component library).

**Removed in 0.2.0.** The components that serve one ANT feature (labels, permissions, task flows, plan
limits, usage, triggers, the file picker: `StackedLabels`, `DmsFilePicker`, `PermissionCard`, `TaskFlow`,
`BaseLimitedButton`, `UsagePanel`, …) moved to a private package. Build that UI from the API instead; for
uploads use `comms.uploadDmsFiles` ([capabilities/files-dms.md](capabilities/files-dms.md)), for labels see
[capabilities/labels-sbs.md](capabilities/labels-sbs.md).

**Bundle size.** The library doesn't mark itself side-effect free yet, so the first component you
import pulls in the whole library (several hundred kB, including the rich-text editor). In tests, the
template's `vitest.config.ts` inlines the package so its Vuetify CSS imports resolve.

**Superseded:** the remaining `Base*` components (`BaseAntInput`, `BaseAntDatePicker`, `BaseAntButton`,
`BaseAntCard`, `BaseDialog`, `BaseConfirmDialog`, `BaseAntLoading`, …) are marked `@deprecated` and go in a
later minor. Use the `Ant*` components, and don't mix the two idioms in one form.

## What the Vite factory gives you

- **Auto-imports:** the APIs of `vue`, `@vueuse/core` and `@vueuse/math`, Vuetify's `useDisplay`, plus
  everything exported from `src/composables`, `src/stores` and `src/plugins`. Use them as the ANT apps
  do:
  - Don't import from `vue` or VueUse: `ref`, `computed`, `watch`, `useLocalStorage`, … are just there.
  - Do import **types** (`import type { Ref } from 'vue'`): types are never auto-imported.
  - Do import **your own** composables, stores and plugins with a relative or `@/` import, even though
    they are auto-imported. A bare `useNotes()` doesn't tell a reader where it lives.
  - Do import everything else: `vue-i18n`, `vue-router`, `pinia`, the `@antcde/*` packages.
- **Component auto-registration:** every `.vue` under `src/components` is registered globally, except
  files or folders whose name starts with `_` and anything inside a nested `components/` folder. Use
  `_Private.vue` for components that belong to one parent.
- **Icons:** Vuetify components take icon names like `mdi-check`.
- **Translations:** every file in `src/lang/translations/` is compiled into the `messages` import that
  `src/lang/language.ts` passes to `createI18n`. Adding `fr.json` adds French.
- **CSS layer order:** injected into the page head, so Vuetify, UnoCSS and the ANT shortcuts cascade in
  the right order. Nothing to import.
- **Generated files:** `auto-imports.d.ts`, `components.d.ts` and `.eslintrc-auto-import.json` are
  generated by `pnpm dev` / `pnpm build` and are git-ignored.

## Behaviour rules

The ANT apps hold themselves to these. Users notice when an app doesn't.

- **Busy buttons.** Anything that starts a request ends one of two ways. Either the dialog stays open and
  busy (confirm button spinning, every other control disabled) until the request is done **and** the data
  behind it has been re-read, then closes; or it closes at once and the content behind it shows a loading
  state until the new data is in. Never close and leave stale content that silently swaps later. Without a
  dialog, the control itself spins and is disabled for that span (`<v-btn :loading="busy"
  :disabled="busy">`). A click that only opens a dialog or navigates needs none of this.
- **Keep content on screen while reloading.** Show a blocking placeholder only when nothing has ever been
  read for this view. A refetch, a tab switch or a failed refresh keeps what is there, with a progress bar
  or the control's own loading state; report a failed refresh inline above the kept content.
  `AntAsyncContent` does all of this when you pass it `ready`, `has-data`, `busy` and `error`. Only switching to another entity, such as another project, may drop the data.
  - Gate a blocking spinner on `isLoading && !hasData`, never on `isLoading` alone.
  - Don't set the list to `[]` at the start of a fetch, or in its `catch`.
  - Show "nothing here" only after a read **succeeded**. The first frame has neither data nor
    `isLoading`, and a failed read is an error, not "none".
- **Reset a dialog as it opens, never as it closes.** A form that empties, shows validation errors or loses
  its title while it fades out is a bug. Reset in `watch(open, isOpen => { if (isOpen) reset() }, { immediate: true })` (immediate, so a dialog
  that mounts already open is reset too); the
  close handler only sets `open` to `false`. Clear something that must not linger (a secret) in the
  dialog's `@after-leave`. Take checks that compare against data the save changes ("name already taken")
  at open, or they flash on the item you just saved.
- **250 lines per component, composable or store.** Split earlier when a component holds both state and
  the markup of several sections: sections become child components (props in, events out), state and side
  effects become composables.

## i18n

- **Dates:** `formatDate(value, { preset, locale })` from `@antcde/vue-utils` is the platform's date
  format. Presets: `short` (the default, `DD-MM-YYYY`), `medium`, `long`, `monthDay`, `shortDateTime`,
  `mediumDateTime`, and `iso` for payloads only. Pass the user's locale (`locale: i18n.locale.value`):
  without it you get Dutch. German gets `DD.MM.YYYY`; English keeps the `DD-MM-YYYY` numeric form for
  `short` and `shortDateTime`. `formatDateRange(start, end, { preset, locale })` prints a range with the
  year once when both ends share it (`6–20 Aug 2025`).
- **Numbers:** `new Intl.NumberFormat(i18n.locale.value).format(n)`; file sizes with `formatBytes`.

- Get `t` from the app context (`injectContext().i18n`). `useAntI18n(comms)` keeps the locale in step
  with the user's language in ANT-OS.
- Use named parameters (`t('files.uploaded', { count })`) rather than concatenating strings.
- Give icon buttons translated labels: `:aria-label="t('notes.delete', { title })"`.
- **Tone:** German uses the formal "Sie", Dutch the informal "je/jij", English plain second person.
  Keep platform terms as they appear in ANT-OS (trigger, DMS, SBS) rather than translating them.
- Messages from the server (errors, trigger results) may arrive in English. Show them as they are,
  inside your own translated sentence.

## Don't

- Don't build a toolbar, app-wide search box or toast inside the app.
- Don't write hex colours or inline `style`, and don't override Vuetify colours per component.
- Don't use `v-card` as a panel, `v-chip` for a status, `v-empty-state`, outlined `v-text-field` forms or a
  bare `v-select`. If you do need `v-autocomplete`, give it `autocomplete="off"` and `aria-autocomplete="none"`.
- Don't use `:theme="colorMode"` directly, since it can be `'auto'`.
- Don't use a `Base*` component in new code, or any export marked `@deprecated`.
- Don't empty a list or a dialog while it reloads or closes.
- Don't ship a control without an accessible name, or a string without a translation.

## See also

- [shell-integration.md](shell-integration.md): toolbar, notifications, notepad, theme
- [app-anatomy.md](app-anatomy.md): where the factories and plugins are wired up
- [testing.md](testing.md): mounting components with Vuetify and i18n already installed
- [pitfalls.md](pitfalls.md)
