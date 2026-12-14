<script setup lang="ts">
defineProps<{
  title: string
  sub: string
  /** The doc that explains this capability, so a reader knows where to go next. */
  doc?: string
}>()
</script>

<template>
  <main class="ant-page">
    <header class="ant-page-head">
      <div>
        <h1 class="ant-page-title m-0">
          {{ title }}
        </h1>
        <p class="ant-page-sub">
          {{ sub }}
        </p>
        <p v-if="doc" class="ant-meta mt-1 mb-0">
          {{ $t('examples.common.docs') }} <code>{{ doc }}</code>
        </p>
      </div>
      <!-- At most one flat primary button. -->
      <slot name="action" />
    </header>
    <slot />
  </main>
</template>
