<script setup lang="ts">
import { AntAsyncContent, AntEmptyState, AntSectionCard, formatBytes } from '@antcde/component-library'
import ExamplePage from '@/examples/_shared/ExamplePage.vue'
import ScopeNotice from '@/examples/_shared/ScopeNotice.vue'
import { injectContext } from '@/plugins/context'
import { useGlobalStore } from '@/stores/app.store'
import { useProjectFiles } from './useProjectFiles'

const { i18n: { t } } = injectContext()
const { projectId } = useGlobalStore()
const { files, ready, failed, reload, isLoading, uploading, progress, lastMode, lastError, cancelUpload, canUpload, upload, preview } = useProjectFiles()

// A button opens the browser's file dialog; there is no public picker component.
const { open: pick, onChange } = useFileDialog({ multiple: true, reset: true })
onChange((picked) => {
  if (picked?.length)
    void upload([...picked])
})
</script>

<template>
  <ExamplePage :title="t('examples.files.title')" :sub="t('examples.files.description')" doc="docs/capabilities/files-dms.md">
    <template v-if="projectId" #action>
      <v-btn v-if="uploading" variant="text" :text="t('examples.common.cancel')" @click="cancelUpload" />
      <v-btn color="primary" variant="flat" prepend-icon="mdi-upload" :loading="uploading" :disabled="!canUpload || uploading" :text="t('examples.files.upload')" @click="pick()" />
    </template>

    <ScopeNotice v-if="!projectId" needs="project" />

    <template v-else>
      <p v-if="!canUpload" class="ant-info-box m-0">
        {{ t('examples.files.noUploadRight') }}
      </p>
      <v-progress-linear v-if="uploading" :model-value="progress" color="primary" rounded :aria-label="t('examples.files.progress')" />
      <div v-if="lastError" class="ant-error-box" role="alert">
        <pre class="m-0 whitespace-pre-wrap font-sans">{{ lastError }}</pre>
      </div>

      <AntSectionCard padding="flush">
        <template #title>
          {{ t('examples.files.listTitle') }}
        </template>
        <template #subtitle>
          {{ lastMode ? t(`examples.files.mode.${lastMode}`) : t('examples.files.count', { count: files.length }) }}
        </template>

        <AntAsyncContent :ready="ready" :has-data="files.length > 0" :busy="isLoading" :error="failed ? t('examples.files.loadFailed') : null" class="m-4" @retry="reload">
          <AntEmptyState v-if="files.length === 0" compact icon="mdi-file-document-outline" :title="t('examples.files.empty')" />
          <table v-else class="ant-table">
            <thead>
              <tr>
                <th class="ant-table__th">
                  {{ t('examples.files.columnName') }}
                </th>
                <th class="ant-table__th">
                  {{ t('examples.files.columnType') }}
                </th>
                <th class="ant-table__th text-right">
                  {{ t('examples.files.columnSize') }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="file in files" :key="file.token" class="ant-table__row cursor-pointer" @click="preview(file)">
                <td class="ant-table__td text-heading">
                  <v-icon icon="mdi-file-outline" size="16" class="mr-2 text-muted" />{{ file.name }}
                </td>
                <td class="ant-table__td font-mono">
                  {{ file.extension ?? '' }}
                </td>
                <td class="ant-table__td ant-num text-right">
                  {{ formatBytes(file.size) }}
                </td>
              </tr>
            </tbody>
          </table>
        </AntAsyncContent>
      </AntSectionCard>
    </template>
  </ExamplePage>
</template>
