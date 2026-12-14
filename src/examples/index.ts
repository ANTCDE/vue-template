import type { Component } from 'vue'

export interface ExampleTab {
  id: string
  /** i18n key for the tab label */
  titleKey: string
  /** An `mdi-*` icon shown before the label */
  icon: string
  component: Component
}

/**
 * Every capability demo is one folder under src/examples, registered here.
 * Starting a real app? Delete the folders you don't need and their entries below.
 */
export const examples: ExampleTab[] = [
  {
    id: 'shell',
    titleKey: 'examples.shell.tab',
    icon: 'mdi-application-outline',
    component: defineAsyncComponent(() => import('./shell/ShellExample.vue')),
  },
  {
    id: 'tables',
    titleKey: 'examples.tables.tab',
    icon: 'mdi-table',
    component: defineAsyncComponent(() => import('./tables/TablesExample.vue')),
  },
  {
    id: 'tasks',
    titleKey: 'examples.tasks.tab',
    icon: 'mdi-checkbox-marked-circle-outline',
    component: defineAsyncComponent(() => import('./tasks/TasksExample.vue')),
  },
  {
    id: 'files',
    titleKey: 'examples.files.tab',
    icon: 'mdi-file-document-outline',
    component: defineAsyncComponent(() => import('./files/FilesExample.vue')),
  },
  {
    id: 'triggers',
    titleKey: 'examples.triggers.tab',
    icon: 'mdi-lightning-bolt-outline',
    component: defineAsyncComponent(() => import('./triggers/TriggersExample.vue')),
  },
  {
    id: 'signals',
    titleKey: 'examples.signals.tab',
    icon: 'mdi-access-point',
    component: defineAsyncComponent(() => import('./signals/SignalsExample.vue')),
  },
]
