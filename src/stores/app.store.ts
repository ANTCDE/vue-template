import type { TriggerableType } from '@antcde/connect-ts'
import { usePermissions } from '@antcde/vue-utils'
import { injectContext } from '@/plugins/context'

/**
 * Read-only state derived from the host context. The OS owns workspace/project/task —
 * read them here, never fetch them. See docs/concepts.md.
 */
export const useGlobalStore = createGlobalState(() => {
  const { comms: { context } } = injectContext()

  const userId = computed(() => context.value.user?.id ?? null)
  // A workspace is a `License` in the API, so API calls still take it as `licenseId`.
  const workspaceId = computed(() => context.value.workspace?.id ?? null)
  const projectId = computed(() => context.value.project?.id ?? null)

  // Archived projects stay selectable but the API refuses writes — disable write UI up front.
  const projectReadOnly = computed(() => context.value.projectReadOnly === true)
  // A reseller's read-only support session must not write either. Gate write UI on this one.
  const readOnly = computed(() => projectReadOnly.value || context.value.supportSession?.view.read_only === true)

  // Most resources live at either level; a selected project wins over the workspace.
  const scope = computed<{ type: TriggerableType, id: string } | null>(() => {
    if (projectId.value)
      return { type: 'projects', id: projectId.value }
    if (workspaceId.value)
      return { type: 'licenses', id: workspaceId.value }
    return null
  })

  const permissions = usePermissions(context)

  return {
    userId,
    workspaceId,
    projectId,
    projectReadOnly,
    readOnly,
    scope,
    permissions,
  }
})
