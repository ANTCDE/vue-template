import type { Task, TaskStatus } from '@antcde/connect-ts'
import { buildTaskQuery } from '@antcde/connect-ts'
import { useApi, useLoadedFlag } from '@antcde/vue-utils'
import { injectContext } from '@/plugins/context'
import { useGlobalStore } from '@/stores/app.store'

/** Open tasks in the current project (or workspace). See docs/capabilities/tasks-and-workflows.md. */
export function useOpenTasks() {
  const { comms: { connect, signal } } = injectContext()
  const { workspaceId, projectId } = useGlobalStore()

  const listApi = useApi(connect.tasks.getV2Tasks<Task>, null)
  const tasks = shallowRef<Task[]>([])
  const failed = ref(false)
  const saving = ref(false)

  async function load() {
    if (!workspaceId.value)
      return
    // Tasks are always queried through the workspace (`licenseId` in the API); the project is a filter.
    const query = buildTaskQuery({
      filters: {
        status: { $eq: 'open' },
        ...(projectId.value
          ? {
              project: { $eq: projectId.value },
            }
          : {}),
      },
      // canUpdate: whether this user may change the task, so the UI can disable what would fail.
      include: 'taskProject,assignedTo,canUpdate',
      per_page: 10,
      page: 1,
    })
    const result = await listApi.execute(workspaceId.value, query)
    // A failed refresh keeps the tasks on screen; the view reports it above them.
    failed.value = !result
    if (result)
      tasks.value = result.data
  }

  /**
   * importTask is an upsert: send `id` to update. Afterwards broadcast the change so the
   * notepad and other open apps merge it without refetching.
   */
  async function setStatus(task: Task, status: TaskStatus) {
    // A fresh useApi per save keeps overlapping saves from sharing one error state.
    const saveApi = useApi(connect.tasks.importTask, null)
    saving.value = true
    try {
      const saved = await saveApi.execute({ id: task.id, status })
      if (saveApi.error.value || !saved)
        return
      signal({
        task: { id: task.id, action: 'updated', data: saved },
      })
      // Busy until the list is re-read, so the closed task never lingers without feedback.
      await load()
    }
    finally {
      saving.value = false
    }
  }

  // Live updates: one subscription for every task the user can see, not one per task.
  // Bursts of events are debounced into a single refetch.
  const refresh = useDebounceFn(load, 300)
  const stop = signal.with('userProjectTask').receive(() => void refresh())
  onScopeDispose(() => stop())

  watch([workspaceId, projectId], () => {
    tasks.value = []
    failed.value = false
    void load()
  }, { immediate: true })

  const ready = useLoadedFlag(listApi.isLoading, () => [workspaceId.value, projectId.value], {
    hasData: () => tasks.value.length > 0,
  })

  return {
    tasks,
    ready,
    failed,
    isLoading: computed(() => listApi.isLoading.value || saving.value),
    setStatus,
    reload: load,
  }
}
