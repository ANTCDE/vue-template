<script setup lang="ts">
import { AntEmptyState, AntField, AntInput, AntSectionCard } from '@antcde/component-library'
import ExamplePage from '@/examples/_shared/ExamplePage.vue'
import { injectContext } from '@/plugins/context'

// Declared under signals.topics in app-config.json. See docs/signals-and-realtime.md.
const TOPIC = 'template-note-selected'

const { comms: { signal }, i18n: { t } } = injectContext()

const message = ref('')
const received = ref<string[]>([])

function publish() {
  if (!message.value.trim())
    return
  // Delivered to every OTHER app on the topic in this project — never back to the sender.
  signal({
    topic: {
      name: TOPIC,
      scope: 'project',
      data: {
        message: message.value.trim(),
      },
    },
  })
  message.value = ''
}

const stop = signal.receive((s) => {
  if (s.topic?.name === TOPIC && typeof s.topic.data?.message === 'string')
    received.value = [s.topic.data.message, ...received.value].slice(0, 10)
})
onScopeDispose(() => stop())

// Split screen: open another app next to this one. A real app should pass `app: { id }` (stable);
// this demo takes a title only because it can't know the ids of apps installed in your workspace.
const splitTitle = ref('')
function openSplit() {
  if (splitTitle.value.trim()) {
    signal({
      openSplit: {
        app: {
          title: splitTitle.value.trim(),
        },
        pane: 1,
        layout: 'v',
      },
    })
  }
}
</script>

<template>
  <ExamplePage :title="t('examples.signals.title')" :sub="t('examples.signals.description')" doc="docs/signals-and-realtime.md">
    <AntSectionCard padding="flush">
      <template #title>
        {{ t('examples.signals.topicTitle') }}
      </template>
      <template #subtitle>
        {{ t('examples.signals.topicDescription', { topic: TOPIC }) }}
      </template>
      <form class="ant-section__row items-end" @submit.prevent="publish">
        <AntField :label="t('examples.signals.message')" class="flex-1">
          <AntInput v-model="message" :aria-label="t('examples.signals.message')" />
        </AntField>
        <v-btn type="submit" color="primary" variant="flat" :disabled="!message.trim()" :text="t('examples.signals.publish')" />
      </form>
      <div v-for="(item, index) in received" :key="index" class="ant-section__row border-t border-ant ant-body">
        <v-icon icon="mdi-message-arrow-left-outline" size="16" class="text-muted" />
        {{ item }}
      </div>
      <AntEmptyState v-if="received.length === 0" compact icon="mdi-message-outline" :title="t('examples.signals.nothingReceived')" class="border-t border-ant" />
    </AntSectionCard>

    <AntSectionCard>
      <template #title>
        {{ t('examples.signals.splitTitle') }}
      </template>
      <template #subtitle>
        {{ t('examples.signals.splitDescription') }}
      </template>
      <form class="flex items-end gap-2" @submit.prevent="openSplit">
        <AntField :label="t('examples.signals.appTitle')" class="flex-1">
          <AntInput v-model="splitTitle" :aria-label="t('examples.signals.appTitle')" />
        </AntField>
        <v-btn type="submit" variant="tonal" :disabled="!splitTitle.trim()" :text="t('examples.signals.openSplit')" />
      </form>
    </AntSectionCard>
  </ExamplePage>
</template>
