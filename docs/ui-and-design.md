# UI and design

> **TL;DR** Your app is one pane inside ANT-OS. The OS owns the chrome; you style the content with
> ANT tokens (UnoCSS first, Vuetify for complex controls), name every control, and translate every string.
> **Use when** building or reviewing any screen, choosing a component, or adding user-facing text.

## Rules

- **Don't rebuild the chrome.** The OS already renders the title bar, search box, toasts, notepad and
  navigation. Drive them through `comms` (see [shell-integration.md](shell-integration.md)): no app-local
  header, search field or snackbar.
- **Use the factories.** `createAntVuetify()` (Vuetify), `createAntUnoConfig()` (UnoCSS) and
  `createAntViteConfig(import.meta.url)` (Vite) give you the ANT themes, tokens and CSS layer order.
  Pass overrides to them instead of hand-rolling a config.
- **UnoCSS first, Vuetify for complex primitives.** Use utilities and ANT tokens for layout, spacing,
  typography and colour. Use Vuetify (or the `Ant*` components below) for controls with behaviour:
  selects, dialogs, menus, data tables.
- **Use tokens, never raw colours.** Don't write hex colours, inline `style`, or `<style>` blocks for
  anything a token or utility covers. Tokens follow the theme, so dark mode works for free.
- **Theme from `colorMode.isDark`.** The raw colour mode can be `'auto'`, which is not a Vuetify theme:

  ```ts
  const { colorMode } = injectContext()
  const theme = computed(() => colorMode.isDark.value ? 'dark' : 'light') // <v-app :theme="theme">
  ```
- **Give every interactive control an accessible name.** Icon-only buttons need `aria-label`. A
  tooltip is not a name.
- **Turn off browser autofill on pickers.** Put `autocomplete="off"` and `aria-autocomplete="none"` on
  every `v-select`, `v-autocomplete` and `v-combobox`.
- **Translate every user-facing string** with `t()`, and keep `en`, `nl` and `de` in step.
- **Keep components small.** 250 lines at most for a component, composable or store; start splitting
  at 200. See [app-anatomy.md](app-anatomy.md#growing-past-the-examples) for where the pieces go.

## Canonical pattern

Every example tab follows the same shape (`src/examples/*/`): layout and spacing with UnoCSS utilities and
ANT tokens, Vuetify only for real controls, every control named, every string translated.

```vue
<div class="flex flex-col gap-6 p-6">
  <ExampleSection :title="t('notes.title')" :description="t('notes.description')">
    <v-list density="compact" border rounded>
      <v-list-item v-for="note in notes" :key="note.id" :title="note.title">
        <template #append>
          <v-btn icon="mdi-delete-outline" variant="text" size="small" :aria-label="t('notes.delete', { title: note.title })" @click="remove(note)" />
        </template>
      </v-list-item>
    </v-list>
  </ExampleSection>
</div>
```

## Design tokens (UnoCSS)

`createAntUnoConfig()` adds these rules on top of `presetWind4`:

| Token | Use for |
|---|---|
| `bg-ant-surface` | Card and panel surfaces (the theme's surface colour) |
| `bg-ant-panel` | A subtly tinted area on a surface |
| `bg-ant-inset` | Recessed areas: code blocks, wells, inputs |
| `bg-ant-hover` | Hover state on rows and list items |
| `text-heading` | Titles, primary text |
| `text-body` | Regular text |
| `text-muted` | Secondary text, captions |
| `text-disabled` | Disabled text |
| `border-ant` | Borders, used together with `border` / `border-b` / … |

`dark:` variants work against Vuetify's `.v-theme--dark`, and the breakpoints match Vuetify's. Vuetify
theme colours are available as utilities too (`bg-primary/8`, `text-primary`). The config also ships
ready-made shortcuts (`ant-section`, `ant-pill`, `ant-info-box`, `ant-warning-box`, `ant-page-title`,
`ant-icon-button`, …), which are worth reading in `node_modules/@antcde/component-library/lib/build/uno.shortcuts.ts` before you
invent your own.

```vue
<section class="ant-section">
  <div class="ant-section__header">
    <h3 class="text-heading text-sm font-semibold">{{ t('settings.title') }}</h3>
  </div>
  <p class="ant-section__row text-muted text-sm">{{ t('settings.hint') }}</p>
</section>
```

## Components from `@antcde/component-library`

Import them by name from the package root. Prefer them over a hand-built equivalent, because they
already follow the tokens and the accessibility rules.

**Form primitives** (the current field idiom):
- `AntField`: a label plus hint around any control.
- `AntInput`, `AntNumberField`, `AntSelect`, `AntMultiSelect`, `AntToggle`, `AntOptionPicker`: inputs.
- `AntRadioCards`, `AntCheckboxCards`: single or multiple choice shown as cards.
- `AntSearchField`, `AntFilterChips`, `AntFilterSelect`: search and filtering.
- `AntSectionCard`, `AntPanelSection`: grouping a form into sections.
- `AntSaveBar`: the floating "unsaved changes" bar with save and discard.
- `AntDialogShell`: standard dialog chrome (title, body, `actions` slot, `busy`). `fullscreen` gives the
  phone form: edge to edge, sliding up; add `clear-dock` to keep the bottom 80px free for the OS dock.
- `AntHintBanner`, `AntHintTip`: inline guidance.
- `AntNoticeAlert`: an inline notice (`type` error, warning, info or success, with `headline`, `body`
  and an `action` slot), for a failed refresh or a state the user should know about.
- `AntStatusPill`: a status badge. Its tone is one of the `PillTone` values.
- `AntActionMenu`: an overflow menu of actions.

**Other components and helpers:**
- `AntBottomSheet`: a bottom sheet with detents (`peek`, `half`, `full` or a pixel height), drag to
  resize and a scrim. The system Back gesture closes it (`close-on-back`, on by default).
- `useSheetHistory(open)`: the same Back-closes-it behaviour for an overlay of your own, such as a
  fullscreen dialog on a phone.
- `RichTextEditor`: rich text with mentions.
- `BaseDeleteDialog`: a delete confirmation.
- `formatBytes(bytes)`: a file size for display (1 KB = 1024 B; `null` prints an em dash).
- `AntTourZone`: highlights a region while the OS tour is running. Connect it with
  `useAppTourMode().connectContext(comms.context)` (exported by `@antcde/vue-utils`, and re-exported by
  the component library).

**Deprecated exports.** The package root still exports components that serve one ANT feature (labels,
permissions, task flows, plan limits, triggers, the file picker) and older `Base*` components. They are
marked `@deprecated` in the types, have moved to a private package or are unused, and disappear in the
next minor: `StackedLabels`, `BulkLabelsMenu`, `GlobalLabelBadge`, `LabelsMenuCard`, `DmsFilePicker`,
`PermissionCard`, `TaskFlow`, `BaseLimitedButton`, `BaseConfirmDialog`, `AntScopePanel`,
`AntResourceTile`, `AntColumnMapRow` and others. Don't use them; your editor strikes them through. For
uploads use `comms.uploadDmsFiles` ([capabilities/files-dms.md](capabilities/files-dms.md)); for labels,
see [capabilities/labels-sbs.md](capabilities/labels-sbs.md).

**Bundle size.** The library doesn't mark itself side-effect free yet, so the first component you
import pulls in the whole library (several hundred kB, including the rich-text editor). That cost is
worth paying for a real form built from `Ant*` primitives. For a single dialog or button, a plain
Vuetify component is lighter. Check `pnpm build` output after adding the first import.

**Superseded:** `BaseAntInput` and `BaseAntDatePicker` still exist but are deprecated for new code
(`SUPERSEDED_FIELD_COMPONENTS`). Use the `Ant*` primitives, and don't mix the two idioms in one form.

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
  or the control's own loading state; report a failed refresh inline above the kept content
  (`AntNoticeAlert`). Only switching to another entity, such as another project, may drop the data.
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

- Don't build a toolbar, search box or toast inside the app.
- Don't write hex colours or inline `style`, and don't override Vuetify colours per component.
- Don't use `:theme="colorMode"` directly, since it can be `'auto'`.
- Don't use `BaseAntInput` or `BaseAntDatePicker` in new forms, or any export marked `@deprecated`.
- Don't empty a list or a dialog while it reloads or closes.
- Don't ship a control without an accessible name, or a string without a translation.

## See also

- [shell-integration.md](shell-integration.md): toolbar, notifications, notepad, theme
- [app-anatomy.md](app-anatomy.md): where the factories and plugins are wired up
- [testing.md](testing.md): mounting components with Vuetify and i18n already installed
- [pitfalls.md](pitfalls.md)
