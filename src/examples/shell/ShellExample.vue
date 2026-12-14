<script setup lang="ts">
import type { NotepadVisibilityTabs } from '@antcde/connect-ts'
import { AntSectionCard } from '@antcde/component-library'
import ExamplePage from '@/examples/_shared/ExamplePage.vue'
import { injectContext } from '@/plugins/context'
import { useGlobalStore } from '@/stores/app.store'

// The shell owns the chrome: title bar, search box, toasts, notepad and navigation.
// An app drives them through comms instead of rendering its own. See docs/shell-integration.md.
const { comms, i18n: { t } } = injectContext()
const { context, toolbar, notifications, notepad, appState, signal } = comms
const { projectReadOnly, permissions } = useGlobalStore()

const contextRows = computed(() => [
  {
    label: t('examples.shell.user'),
    value: context.value.user?.name ?? '—',
  },
  {
    label: t('examples.shell.workspace'),
    value: context.value.workspace?.name ?? '—',
  },
  {
    label: t('examples.shell.project'),
    value: context.value.project?.name ?? '—',
  },
  {
    label: t('examples.shell.selectedTask'),
    value: context.value.selectedTask?.title ?? '—',
  },
  {
    label: t('examples.shell.sbs'),
    value: context.value.sbs?.code ?? '—',
  },
  {
    label: t('examples.shell.readOnly'),
    value: projectReadOnly.value
      ? t('common.yes')
      : t('common.no'),
  },
  {
    label: t('examples.shell.workspaceAdmin'),
    value: permissions.isWorkspaceAdmin.value
      ? t('common.yes')
      : t('common.no'),
  },
  {
    // Set while a reseller admin works here on a support request; read-only blocks writes.
    label: t('examples.shell.supportSession'),
    value: !context.value.supportSession
      ? '—'
      : context.value.supportSession.view.read_only
        ? t('examples.shell.supportReadOnly')
        : t('examples.shell.supportActive'),
  },
])

// The toolbar fields are writable refs; setting them updates the OS title bar.
onMounted(() => {
  toolbar.title.value = t('app.title')
  toolbar.searchEnabled.value = true
  toolbar.menu.value = [
    {
      icon: 'mdi-information-outline',
      title: t('examples.shell.menuAbout'),
      onClick: () => notifications.info(t('examples.shell.aboutMessage')),
    },
  ]
})

// The OS search box: debounced by the host, read it like any ref.
const search = computed(() => toolbar.search.value)

// appState is persisted by the OS in the URL hash, so it survives a reload or a shared link.
const visits = ref(Number(appState.value) || 0)
watch(visits, value => appState.value = String(value))

const notepadTabs: NotepadVisibilityTabs[] = ['tasks', 'sbs', 'apps']
</script>

<template>
  <ExamplePage :title="t('examples.shell.title')" :sub="t('examples.shell.description')" doc="docs/shell-integration.md">
    <AntSectionCard padding="flush">
      <template #title>
        {{ t('examples.shell.contextTitle') }}
      </template>
      <template #subtitle>
        {{ t('examples.shell.contextDescription') }}
      </template>
      <dl class="m-0">
        <div v-for="(row, index) in contextRows" :key="row.label" class="ant-section__row ant-body" :class="{ 'border-t border-ant': index > 0 }">
          <dt class="w-48 shrink-0 text-muted">
            {{ row.label }}
          </dt>
          <dd class="m-0 text-heading">
            {{ row.value }}
          </dd>
        </div>
      </dl>
    </AntSectionCard>

    <div class="grid gap-4 grid-cols-[repeat(auto-fill,minmax(320px,1fr))]">
      <AntSectionCard>
        <template #title>
          {{ t('examples.shell.toolbarTitle') }}
        </template>
        <template #subtitle>
          {{ t('examples.shell.toolbarDescription') }}
        </template>
        <p class="ant-body m-0">
          {{ t('examples.shell.searchValue') }} <code>{{ search || '—' }}</code>
        </p>
      </AntSectionCard>

      <AntSectionCard>
        <template #title>
          {{ t('examples.shell.notificationsTitle') }}
        </template>
        <template #subtitle>
          {{ t('examples.shell.notificationsDescription') }}
        </template>
        <div class="flex flex-wrap gap-2">
          <v-btn variant="tonal" size="small" :text="t('examples.shell.notifySuccess')" @click="notifications.success(t('examples.shell.successMessage'))" />
          <v-btn variant="tonal" size="small" :text="t('examples.shell.notifyWarning')" @click="notifications.warning(t('examples.shell.warningMessage'))" />
        </div>
      </AntSectionCard>

      <AntSectionCard>
        <template #title>
          {{ t('examples.shell.notepadTitle') }}
        </template>
        <template #subtitle>
          {{ t('examples.shell.notepadDescription') }}
        </template>
        <div class="flex flex-wrap gap-2">
          <v-btn v-for="tab in notepadTabs" :key="tab" variant="tonal" size="small" :text="t(`examples.shell.notepadTab.${tab}`)" @click="notepad.show(tab)" />
          <v-btn variant="text" size="small" :text="t('examples.shell.notepadHide')" @click="notepad.hide()" />
        </div>
      </AntSectionCard>

      <AntSectionCard>
        <template #title>
          {{ t('examples.shell.appStateTitle') }}
        </template>
        <template #subtitle>
          {{ t('examples.shell.appStateDescription') }}
        </template>
        <v-btn variant="tonal" size="small" :text="t('examples.shell.appStateButton', { count: visits })" @click="visits++" />
      </AntSectionCard>

      <AntSectionCard>
        <template #title>
          {{ t('examples.shell.navigateTitle') }}
        </template>
        <template #subtitle>
          {{ t('examples.shell.navigateDescription') }}
        </template>
        <v-btn variant="tonal" size="small" prepend-icon="mdi-view-dashboard-outline" :text="t('examples.shell.toDashboard')" @click="signal({ navigate: { to: 'OS.dash' } })" />
      </AntSectionCard>
    </div>
  </ExamplePage>
</template>
