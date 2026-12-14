<script setup lang="ts">
import type { Note } from './useNotes'
import { AntDialogShell } from '@antcde/component-library'
import { injectContext } from '@/plugins/context'

const { note, remove } = defineProps<{
  /** Left set after closing, so the text doesn't change while the dialog fades out. */
  note: Note | null
  remove: (note: Note) => Promise<boolean>
}>()
const open = defineModel<boolean>({ required: true })
const { i18n: { t } } = injectContext()

const busy = ref(false)

async function confirm() {
  if (!note || busy.value)
    return
  busy.value = true
  const removed = await remove(note)
  busy.value = false
  if (removed)
    open.value = false
}
</script>

<template>
  <AntDialogShell v-model="open" :width="460" :title="t('examples.tables.deleteTitle')" :busy="busy" :persistent="busy" :close-label="t('examples.common.close')">
    <p class="ant-body m-0">
      {{ t('examples.tables.deleteBody', { title: note?.title ?? '' }) }}
    </p>
    <template #actions>
      <v-btn variant="text" :disabled="busy" :text="t('examples.common.cancel')" @click="open = false" />
      <v-btn color="error" variant="flat" :loading="busy" :disabled="busy" :text="t('examples.tables.deleteAction')" @click="confirm" />
    </template>
  </AntDialogShell>
</template>
