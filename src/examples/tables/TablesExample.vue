<script setup lang="ts">
import type { Note } from './useNotes'
import { AntAsyncContent, AntEmptyState, AntSearchField, AntSectionCard } from '@antcde/component-library'
import { useAppQueryParam } from '@antcde/vue-utils'
import ExamplePage from '@/examples/_shared/ExamplePage.vue'
import ScopeNotice from '@/examples/_shared/ScopeNotice.vue'
import { injectContext } from '@/plugins/context'
import { useGlobalStore } from '@/stores/app.store'
import DeleteNoteDialog from './_DeleteNoteDialog.vue'
import NewNoteDialog from './_NewNoteDialog.vue'
import NotesTable from './_NotesTable.vue'
import { NOTES_TABLE, useNotes } from './useNotes'

const { comms, i18n: { t } } = injectContext()
const { projectId } = useGlobalStore()
const { state, notes, total, page, pageCount, search, isLoading, ready, failed, reload, creatingTable, canCreate, canDelete, canCreateTable, create, remove, createTableForDevelopment } = useNotes()

// Deep link: `noteId` is declared under capabilities.queryParams in app-config.json.
// Synced both ways with the OS URL: opening a link, Back/Forward and writing it here.
const selectedId = useAppQueryParam(comms, 'noteId')

function select(note: Note) {
  selectedId.value = selectedId.value === note.id
    ? null
    : note.id
}

const newOpen = ref(false)
const deleteOpen = ref(false)
const deleting = ref<Note | null>(null)
function confirmDelete(note: Note) {
  deleting.value = note
  deleteOpen.value = true
}

// "/" focuses the search, as in every ANT list. Not while the user is typing somewhere else.
const searchField = useTemplateRef<{ focus: () => void }>('searchField')
onKeyStroke('/', (event) => {
  const target = event.target
  if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)))
    return
  event.preventDefault()
  searchField.value?.focus()
})
</script>

<template>
  <ExamplePage :title="t('examples.tables.title')" :sub="t('examples.tables.description', { table: NOTES_TABLE })" doc="docs/capabilities/tables.md">
    <template v-if="projectId && state === 'ready'" #action>
      <v-btn color="primary" variant="flat" prepend-icon="mdi-plus" :disabled="!canCreate" :text="t('examples.tables.new')" @click="newOpen = true" />
    </template>

    <ScopeNotice v-if="!projectId" needs="project" />

    <!-- Declared tables exist only after the app is activated in the project. -->
    <AntEmptyState
      v-else-if="state === 'missing'"
      icon="mdi-table-off"
      :title="t('examples.tables.missingTitle', { table: NOTES_TABLE })"
      :body="t('examples.tables.missingText')"
      framed
    >
      <template v-if="canCreateTable" #actions>
        <v-btn variant="tonal" :loading="creatingTable" :disabled="creatingTable" :text="t('examples.tables.createForDevelopment')" @click="createTableForDevelopment" />
      </template>
    </AntEmptyState>

    <AntSectionCard v-else padding="flush">
      <template #title>
        {{ t('examples.tables.listTitle') }}
      </template>
      <template #subtitle>
        {{ t('examples.tables.total', { count: total }) }}
      </template>
      <template #action>
        <AntSearchField
          ref="searchField"
          v-model="search"
          class="w-[240px]"
          :placeholder="t('examples.tables.search')"
          shortcut-label="/"
          :clear-label="t('examples.common.clearSearch')"
        />
      </template>

      <AntAsyncContent :ready="ready" :has-data="notes.length > 0" :busy="isLoading" :error="failed ? t('examples.tables.loadFailed') : null" class="m-4" @retry="reload">
        <AntEmptyState
          v-if="notes.length === 0"
          compact
          :icon="search ? 'mdi-magnify' : 'mdi-note-outline'"
          :title="search ? t('examples.tables.noMatches') : t('examples.tables.empty')"
        />
        <NotesTable v-else :notes="notes" :selected-id="selectedId" :can-delete="canDelete" @select="select" @delete="confirmDelete" />
      </AntAsyncContent>

      <div v-if="pageCount > 1" class="ant-section__row justify-end border-t border-ant">
        <v-pagination v-model="page" :length="pageCount" density="compact" total-visible="5" />
      </div>
    </AntSectionCard>

    <NewNoteDialog v-model="newOpen" :create="create" />
    <DeleteNoteDialog v-model="deleteOpen" :note="deleting" :remove="remove" />
  </ExamplePage>
</template>
