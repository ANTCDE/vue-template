<script setup lang="ts">
import type { SelectOption } from '@antcde/component-library'
import { AntAsyncContent, AntEmptyState, AntField, AntSectionCard, AntSelect } from '@antcde/component-library'
import ExamplePage from '@/examples/_shared/ExamplePage.vue'
import ScopeNotice from '@/examples/_shared/ScopeNotice.vue'
import { injectContext } from '@/plugins/context'
import { useGlobalStore } from '@/stores/app.store'
import { useTriggerRunner } from './useTriggerRunner'

const { i18n: { t } } = injectContext()
const { scope } = useGlobalStore()
const { triggers, ready, failed, reload, isLoading, running, result, failure, run } = useTriggerRunner()

const selectedId = ref('')
const options = computed<SelectOption<string>[]>(() => triggers.value.map(trigger => ({ title: trigger.name, value: trigger.id })))
const selected = computed(() => triggers.value.find(trigger => trigger.id === selectedId.value) ?? null)
const resultText = computed(() => result.value === null
  ? ''
  : JSON.stringify(result.value, null, 2))
</script>

<template>
  <ExamplePage :title="t('examples.triggers.title')" :sub="t('examples.triggers.description')" doc="docs/capabilities/triggers.md">
    <ScopeNotice v-if="!scope" needs="workspace" />

    <AntSectionCard v-else>
      <template #title>
        {{ t('examples.triggers.runTitle') }}
      </template>

      <AntAsyncContent :ready="ready" :has-data="triggers.length > 0" :busy="isLoading" :error="failed ? t('examples.triggers.loadFailed') : null" class="flex flex-col gap-4" @retry="reload">
        <AntEmptyState v-if="triggers.length === 0" compact icon="mdi-lightning-bolt-outline" :title="t('examples.triggers.empty')" />
        <template v-else>
          <div class="flex items-end gap-2">
            <AntField :label="t('examples.triggers.pick')" class="flex-1">
              <AntSelect v-model="selectedId" :options="options" :placeholder="t('examples.triggers.placeholder')" :aria-label="t('examples.triggers.pick')" />
            </AntField>
            <v-btn color="primary" variant="flat" :loading="running" :disabled="!selected || running" :text="t('examples.triggers.run')" @click="selected && run(selected)" />
          </div>
          <p v-if="failure" class="ant-error-box m-0" role="alert">
            {{ failure }}
          </p>
          <pre v-if="resultText" class="bg-ant-inset text-body overflow-auto rounded-[12px] p-3 text-xs m-0">{{ resultText }}</pre>
        </template>
      </AntAsyncContent>
    </AntSectionCard>
  </ExamplePage>
</template>
