<script setup lang="ts">
import { AntDialogShell, AntField, AntInput } from '@antcde/component-library'
import { injectContext } from '@/plugins/context'

const { create } = defineProps<{
  /** Resolves after the list is re-read, so the dialog stays busy until the new row shows. */
  create: (title: string) => Promise<boolean>
}>()
const open = defineModel<boolean>({ required: true })
const { i18n: { t } } = injectContext()

const title = ref('')
const busy = ref(false)

// Reset as the dialog opens, never as it closes: it must not change while it fades out.
// Immediate, so a dialog mounted already open is reset too.
watch(open, (isOpen) => {
  if (!isOpen)
    return
  title.value = ''
}, { immediate: true })

async function save() {
  if (!title.value.trim() || busy.value)
    return
  busy.value = true
  const saved = await create(title.value.trim())
  busy.value = false
  if (saved)
    open.value = false
}
</script>

<template>
  <AntDialogShell v-model="open" :width="540" :title="t('examples.tables.new')" :busy="busy" :persistent="busy" :close-label="t('examples.common.close')">
    <form @submit.prevent="save">
      <AntField :label="t('examples.tables.columnTitle')" required>
        <AntInput v-model="title" :aria-label="t('examples.tables.columnTitle')" :max-length="120" :disabled="busy" />
      </AntField>
    </form>
    <template #actions>
      <v-btn variant="text" :disabled="busy" :text="t('examples.common.cancel')" @click="open = false" />
      <v-btn color="primary" variant="flat" :loading="busy" :disabled="busy || !title.trim()" :text="t('examples.tables.add')" @click="save" />
    </template>
  </AntDialogShell>
</template>
