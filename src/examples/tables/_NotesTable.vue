<script setup lang="ts">
import type { ActionMenuItem, PillTone } from '@antcde/component-library'
import type { Note } from './useNotes'
import { AntActionMenu, AntStatusPill } from '@antcde/component-library'
import { formatDate } from '@antcde/vue-utils'
import { injectContext } from '@/plugins/context'

const { notes, selectedId, canDelete } = defineProps<{
  notes: Note[]
  selectedId: string | null
  canDelete: boolean
}>()
const emit = defineEmits<{ select: [note: Note], delete: [note: Note] }>()
const { i18n: { t, locale } } = injectContext()

const tones: Record<string, PillTone> = { open: 'info', done: 'success' }

// Right-click opens the same actions at the pointer.
const menuOpen = ref(false)
const menu = shallowRef<{ note: Note, at: [number, number] } | null>(null)
function openMenu(note: Note, event: MouseEvent) {
  menu.value = {
    note,
    at: [event.clientX, event.clientY],
  }
  menuOpen.value = true
}

// One list feeds both the ⋯ button and the right-click menu, so they never drift apart.
function actions(note: Note): ActionMenuItem[] {
  const items: ActionMenuItem[] = [
    {
      value: 'select',
      label: t(note.id === selectedId
        ? 'examples.tables.deselect'
        : 'examples.tables.select'),
      icon: 'mdi-link-variant',
    },
  ]
  if (canDelete) {
    items.push({
      value: 'delete',
      label: t('examples.tables.deleteAction'),
      icon: 'mdi-delete-outline',
      danger: true,
      divider: true,
    })
  }
  return items
}

function run(note: Note, value: string) {
  menuOpen.value = false
  if (value === 'delete')
    emit('delete', note)
  else
    emit('select', note)
}
</script>

<template>
  <table class="ant-table">
    <thead>
      <tr>
        <th class="ant-table__th">
          {{ t('examples.tables.columnTitle') }}
        </th>
        <th class="ant-table__th">
          {{ t('examples.tables.columnStatus') }}
        </th>
        <th class="ant-table__th">
          {{ t('examples.tables.columnDue') }}
        </th>
        <th class="ant-table__th w-12">
          <span class="sr-only">{{ t('examples.common.actions') }}</span>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="note in notes"
        :key="note.id"
        class="ant-table__row cursor-pointer"
        :class="{ 'bg-primary/5': note.id === selectedId }"
        :aria-selected="note.id === selectedId"
        @click="emit('select', note)"
        @contextmenu.prevent="openMenu(note, $event)"
      >
        <td class="ant-table__td text-heading">
          {{ note.title }}
        </td>
        <td class="ant-table__td">
          <AntStatusPill v-if="note.status" small :tone="tones[note.status] ?? 'neutral'" :label="t(`examples.tables.status.${note.status}`)" />
        </td>
        <td class="ant-table__td" :class="{ 'text-disabled': !note.due }">
          {{ formatDate(note.due, { locale, fallback: '—' }) }}
        </td>
        <td class="ant-table__td text-right" @click.stop>
          <AntActionMenu :items="actions(note)" :trigger-label="t('examples.tables.actionsFor', { title: note.title })" @select="run(note, $event)" />
        </td>
      </tr>
    </tbody>
  </table>

  <v-menu v-model="menuOpen" :target="menu?.at" location="bottom start" scroll-strategy="close">
    <div v-if="menu" class="ant-pill-menu min-w-[200px]" role="menu" :aria-label="menu.note.title">
      <template v-for="item in actions(menu.note)" :key="item.value">
        <div v-if="item.divider" class="my-1 border-t border-ant" />
        <button type="button" role="menuitem" class="ant-pill-menu__item" :class="{ 'text-error': item.danger }" @click="run(menu.note, item.value)">
          <v-icon v-if="item.icon" :icon="item.icon" size="16" />
          {{ item.label }}
        </button>
      </template>
    </div>
  </v-menu>
</template>
