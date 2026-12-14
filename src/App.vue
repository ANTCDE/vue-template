<script setup lang="ts">
import type { AntTabItem } from '@antcde/component-library'
import { AntTabs } from '@antcde/component-library'
import { examples } from '@/examples'
import { injectContext } from '@/plugins/context'

// `isDark` rather than the raw mode: the raw mode can be 'auto', which is not a Vuetify theme.
const { colorMode, i18n: { t } } = injectContext()
const theme = computed(() => colorMode.isDark.value ? 'dark' : 'light')
const { smAndDown } = useDisplay()

const view = ref(examples[0]?.id ?? '')
const views = computed<AntTabItem[]>(() => examples.map(example => ({
  value: example.id,
  label: t(example.titleKey),
  icon: example.icon,
})))
const current = computed(() => examples.find(example => example.id === view.value))
</script>

<template>
  <v-app :theme="theme">
    <v-main class="flex flex-col h-screen bg-ant-surface">
      <AntTabs v-model="view" :tabs="views" :grow="smAndDown" :aria-label="t('app.views')" :panel-id="id => `panel-${id}`" />
      <div :id="`panel-${view}`" role="tabpanel" class="flex-1 min-h-0 overflow-y-auto relative">
        <!-- Kept alive: switching views must not throw away what a view already loaded. -->
        <KeepAlive>
          <component :is="current.component" v-if="current" :key="current.id" />
        </KeepAlive>
      </div>
    </v-main>
  </v-app>
</template>
