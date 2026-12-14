<script setup lang="ts">
import type { ActionMenuItem } from '@antcde/component-library'
import type { Task } from '@antcde/connect-ts'
import { AntActionMenu, AntAsyncContent, AntEmptyState, AntSectionCard } from '@antcde/component-library'
import ExamplePage from '@/examples/_shared/ExamplePage.vue'
import ScopeNotice from '@/examples/_shared/ScopeNotice.vue'
import { injectContext } from '@/plugins/context'
import { useGlobalStore } from '@/stores/app.store'
import { useOpenTasks } from './useOpenTasks'

const { comms: { notepad, signal }, i18n: { t } } = injectContext()
const { workspaceId, readOnly } = useGlobalStore()
const { tasks, ready, failed, isLoading, setStatus, reload } = useOpenTasks()

// Don't build task detail screens — the OS notepad already has one.
function open(task: Task) {
  notepad.showTask({ id: task.id })
}

function actions(task: Task): ActionMenuItem[] {
  const items: ActionMenuItem[] = [
    {
      value: 'open',
      label: t('examples.tasks.open'),
      icon: 'mdi-notebook-outline',
    },
  ]
  // A task with subtasks is a workflow; the OS flow window shows and edits it.
  if (task.hasChildren) {
    items.push({
      value: 'flow',
      label: t('examples.tasks.openFlow'),
      icon: 'mdi-sitemap-outline',
    })
  }
  if (!readOnly.value && task.can_update !== false) {
    items.push({
      value: 'close',
      label: t('examples.tasks.close'),
      icon: 'mdi-check',
      divider: true,
    })
  }
  return items
}

function run(task: Task, value: string) {
  if (value === 'flow') {
    signal({
      openFlow: { taskId: task.id, title: task.title },
    })
  }
  else if (value === 'close') {
    void setStatus(task, 'closed')
  }
  else {
    open(task)
  }
}
</script>

<template>
  <ExamplePage :title="t('examples.tasks.title')" :sub="t('examples.tasks.description')" doc="docs/capabilities/tasks-and-workflows.md">
    <ScopeNotice v-if="!workspaceId" needs="workspace" />

    <AntSectionCard v-else padding="flush">
      <template #title>
        {{ t('examples.tasks.listTitle') }}
      </template>
      <template #subtitle>
        {{ t('examples.tasks.count', { count: tasks.length }) }}
      </template>

      <AntAsyncContent :ready="ready" :has-data="tasks.length > 0" :busy="isLoading" :error="failed ? t('examples.tasks.loadFailed') : null" class="m-4" @retry="reload">
        <AntEmptyState v-if="tasks.length === 0" compact icon="mdi-checkbox-marked-circle-outline" :title="t('examples.tasks.empty')" />
        <table v-else class="ant-table">
          <thead>
            <tr>
              <th class="ant-table__th">
                {{ t('examples.tasks.columnTitle') }}
              </th>
              <th class="ant-table__th">
                {{ t('examples.tasks.columnProject') }}
              </th>
              <th class="ant-table__th w-12">
                <span class="sr-only">{{ t('examples.common.actions') }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="task in tasks" :key="task.id" class="ant-table__row cursor-pointer" @click="open(task)">
              <td class="ant-table__td text-heading">
                {{ task.title }}
              </td>
              <td class="ant-table__td" :class="{ 'text-muted': !task.task_project }">
                {{ task.task_project?.name ?? t('examples.tasks.workspaceTask') }}
              </td>
              <td class="ant-table__td text-right" @click.stop>
                <AntActionMenu :items="actions(task)" :trigger-label="t('examples.tasks.actionsFor', { title: task.title })" @select="run(task, $event)" />
              </td>
            </tr>
          </tbody>
        </table>
      </AntAsyncContent>
    </AntSectionCard>
  </ExamplePage>
</template>
