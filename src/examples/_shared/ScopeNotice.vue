<script setup lang="ts">
import { AntEmptyState } from '@antcde/component-library'

// Shown instead of an example when the OS has no workspace/project selected yet.
defineProps<{ needs: 'workspace' | 'project' }>()
</script>

<template>
  <AntEmptyState
    :icon="needs === 'project' ? 'mdi-folder-outline' : 'mdi-domain'"
    :title="$t(`examples.common.needs.${needs}`)"
    framed
  />
</template>
