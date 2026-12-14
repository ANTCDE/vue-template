import type { Trigger } from '@antcde/connect-ts'
import { useApi, useLoadedFlag, useTriggerDispatch } from '@antcde/vue-utils'
import { injectContext } from '@/plugins/context'
import { useGlobalStore } from '@/stores/app.store'

/**
 * Run a trigger from the app. The app sends a trigger id (and optional parameters);
 * which credentials are used, and where they go, is decided server-side by the Vault
 * binding on the trigger. See docs/capabilities/triggers.md and docs/capabilities/vault.md.
 */
export function useTriggerRunner() {
  const { comms } = injectContext()
  const { scope } = useGlobalStore()

  const listApi = useApi(comms.connect.webhookTriggers.fetchTriggers, null)
  // throwError: without it a failed dispatch resolves to `null` and looks like an empty success.
  const dispatchApi = useApi(comms.connect.webhookTriggers.dispatch, null, { throwError: true })
  // Handles per-user OAuth consent: the OS opens the provider popup, then the call is retried once.
  const { dispatch } = useTriggerDispatch(comms)

  const triggers = shallowRef<Trigger[]>([])
  const failed = ref(false)
  const result = ref<unknown>(null)
  const failure = ref<string | null>(null)
  const running = ref(false)

  async function load() {
    if (!scope.value)
      return
    const response = await listApi.execute(scope.value.type, scope.value.id, { per_page: 50 })
    failed.value = !response
    if (response)
      triggers.value = response.data
  }

  async function run(trigger: Trigger, body: Record<string, unknown> = {}) {
    if (!scope.value)
      return
    const { type, id } = scope.value
    running.value = true
    result.value = null
    failure.value = null
    try {
      // `body` is merged over the trigger's stored request config — the app can steer the
      // question but never sees or sets the credential.
      result.value = await dispatch(() => dispatchApi.execute(type, id, trigger.id, body))
    }
    catch (error) {
      // Only the message crosses the iframe boundary — there is no `error.response` here.
      failure.value = error instanceof Error
        ? error.message
        : String(error)
    }
    finally {
      running.value = false
    }
  }

  // Another scope is another entity: only then drop what is on screen.
  watch(scope, () => {
    triggers.value = []
    failed.value = false
    result.value = null
    failure.value = null
    void load()
  }, { immediate: true })
  const ready = useLoadedFlag(listApi.isLoading, () => scope.value?.id, {
    hasData: () => triggers.value.length > 0,
  })

  return {
    triggers,
    ready,
    failed,
    reload: load,
    isLoading: listApi.isLoading,
    running,
    result,
    failure,
    run,
  }
}
