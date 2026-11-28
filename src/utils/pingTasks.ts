import type { ThemeSettings } from "@/types/komari";

export type HomepagePingTaskBindings = Record<string, string[]>;
export type HomepagePingTaskIdsByClient = Record<string, number[]>;

/** 多线路模式最多同时展示几条线路，默认上限为 8 条 */
export const HOMEPAGE_MULTI_PING_MAX_COUNT = 8;

/** 至少选几条才算配置好。1 条即可生效 */
export const HOMEPAGE_MULTI_PING_MIN_COUNT = 1;

/** 兼容旧版 3 线路常量 */
export const HOMEPAGE_MULTI_PING_TASK_COUNT = 3;

/** 多线路模式的任务选够了没有。首页消费方与设置页的校验共用这一条口径。 */
export function isHomepageMultiPingConfigured(taskIds: readonly number[]): boolean {
  return taskIds.length >= HOMEPAGE_MULTI_PING_MIN_COUNT;
}

/** 默认三条线路（1, 2, 3） */
export const DEFAULT_HOMEPAGE_MULTI_PING_TASK_IDS: readonly number[] = [1, 2, 3];

export function comparePingTasks(
  left: { id: number; weight: number; name: string },
  right: { id: number; weight: number; name: string },
) {
  return left.weight - right.weight || left.id - right.id || left.name.localeCompare(right.name);
}

export function sortHomepagePingTaskIds(
  ids: number[], tasks: { id: number; weight: number; name: string }[],
): number[] {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  return [...ids].sort((left, right) => {
    const a = byId.get(left);
    const b = byId.get(right);
    if (!a || !b) return a ? -1 : b ? 1 : 0;
    return comparePingTasks(a, b);
  });
}

export function isIpv6PingTask(task: { target: string; name: string }): boolean {
  return (task.target.match(/:/g)?.length ?? 0) >= 2 || /ipv6|(?:^|[^a-z])v6(?:$|[^a-z])/i.test(task.name);
}

export function resolveIpv6HomepageTaskIds(
  uuid: string,
  ipv6: string | undefined,
  defaults: number[],
  tasks: { id: number; name: string; target: string; clients: string[]; weight: number }[],
  preferredIpv6: number[] = [],
): number[] {
  if (!ipv6?.trim()) return defaults;
  const available = tasks.filter((task) => task.clients.includes(uuid))
    .sort(comparePingTasks);
  const candidates = available.filter(isIpv6PingTask).map((task) => task.id);
  const v6: number[] = [];
  for (let slot = 0; slot < 3; slot++) {
    const preferred = preferredIpv6[slot] ?? 0;
    const id = preferred > 0 ? preferred : candidates.find((id) => !v6.includes(id) && !preferredIpv6.includes(id));
    if (id != null && candidates.includes(id) && !v6.includes(id)) v6.push(id);
  }
  if (!v6.length) return defaults;
  const v4 = available.filter((task) => !isIpv6PingTask(task));
  const v4Ids = v4.map((task) => task.id);
  const selectedV4 = [...new Set([...defaults.filter((id) => v4Ids.includes(id)), ...v4Ids])].slice(0, 3);
  return [...selectedV4, ...v6];
}

export function normalizeDefaultHomepagePingTaskIds(value: unknown): number[] {
  return Array.isArray(value)
    ? normalizeHomepageMultiPingTaskIds(value).slice(0, HOMEPAGE_MULTI_PING_TASK_COUNT)
    : [...DEFAULT_HOMEPAGE_MULTI_PING_TASK_IDS];
}

export function retainKnownPingTaskIds(
  ids: number[],
  knownIds: ReadonlySet<number> | undefined,
): number[] {
  return knownIds ? ids.filter((id) => knownIds.has(id)) : ids;
}

export function cleanDeletedHomepagePingTasks(
  settings: ThemeSettings & Record<string, unknown>,
  knownIds: ReadonlySet<number>,
) {
  const cleaned = { ...settings };
  const defaults = normalizeDefaultHomepagePingTaskIds(settings.homepageMultiPingTaskIds);
  const availableDefaults = retainKnownPingTaskIds(defaults, knownIds);
  if (availableDefaults.length !== defaults.length) {
    cleaned.homepageMultiPingTaskIds = availableDefaults;
  }
  if (Array.isArray(settings.homepageIpv6PingTaskIds)) {
    cleaned.homepageIpv6PingTaskIds = settings.homepageIpv6PingTaskIds.map((id) => knownIds.has(id) ? id : 0);
  }
  if (settings.homepagePingTaskIdsByClient) {
    cleaned.homepagePingTaskIdsByClient = Object.fromEntries(
      Object.entries(normalizeHomepagePingTaskIdsByClient(settings.homepagePingTaskIdsByClient))
        .map(([uuid, ids]) => [uuid, retainKnownPingTaskIds(ids, knownIds)]),
    );
  }
  if (settings.homepagePingBindings) {
    cleaned.homepagePingBindings = Object.fromEntries(
      Object.entries(settings.homepagePingBindings).filter(([id]) => knownIds.has(Number(id))),
    );
  }
  if (typeof settings.homepagePingTask === "number" && !knownIds.has(settings.homepagePingTask)) {
    delete cleaned.homepagePingTask;
  }
  return cleaned;
}

const invertedBindingsCache = new WeakMap<HomepagePingTaskBindings, Map<string, number>>();

function parseTaskId(taskId: string) {
  if (!/^\d+$/.test(taskId)) return null;
  const parsed = Number(taskId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function normalizeHomepageMultiPingTaskIds(value: unknown): number[] {
  if (!Array.isArray(value)) return [];

  const normalized: number[] = [];
  for (const raw of value) {
    const taskId =
      typeof raw === "number" && Number.isSafeInteger(raw) && raw > 0
        ? raw
        : typeof raw === "string"
          ? parseTaskId(raw)
          : null;
    if (taskId == null || normalized.includes(taskId)) continue;
    normalized.push(taskId);
    if (normalized.length === HOMEPAGE_MULTI_PING_MAX_COUNT) break;
  }
  return normalized;
}

/**
 * 把多线路的第 `slot` 条换成 `taskId`。选的线路已经在别的槽位时两条互换，不会选出两条一样的线路。
 * 槽位越界时原样返回（拷贝）。
 */
export function assignHomepageMultiPingTask(
  taskIds: readonly number[],
  slot: number,
  taskId: number,
): number[] {
  const next = [...taskIds];
  if (!Number.isInteger(slot) || slot < 0 || slot >= next.length) return next;
  const shownAt = next.indexOf(taskId);
  if (shownAt >= 0 && shownAt !== slot) next[shownAt] = next[slot]!;
  next[slot] = taskId;
  return next;
}

export function normalizeHomepagePingTaskBindings(
  value: unknown,
): HomepagePingTaskBindings {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const normalized: HomepagePingTaskBindings = {};
  for (const [taskId, clients] of Object.entries(value)) {
    const numericTaskId = parseTaskId(taskId);
    if (numericTaskId == null || !Array.isArray(clients)) continue;

    const uniqueClients = Array.from(
      new Set(
        clients
          .map((client) => (typeof client === "string" ? client.trim() : ""))
          .filter(Boolean),
      ),
    );
    if (uniqueClients.length === 0) {
      continue;
    }

    const normalizedTaskId = String(numericTaskId);
    normalized[normalizedTaskId] = Array.from(
      new Set([...(normalized[normalizedTaskId] ?? []), ...uniqueClients]),
    );
  }

  return normalized;
}

export function normalizeHomepagePingTaskIdsByClient(
  value: unknown,
): HomepagePingTaskIdsByClient {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const normalized: HomepagePingTaskIdsByClient = {};
  for (const [client, taskIds] of Object.entries(value)) {
    const uuid = client.trim();
    if (!uuid || !Array.isArray(taskIds)) continue;
    normalized[uuid] = normalizeHomepageMultiPingTaskIds(taskIds);
  }
  return normalized;
}

export function invertHomepagePingTaskBindings(
  bindings: HomepagePingTaskBindings,
): Map<string, number> {
  const cached = invertedBindingsCache.get(bindings);
  if (cached) return cached;

  const selectedTaskByClient = new Map<string, number>();
  const entries = Object.entries(normalizeHomepagePingTaskBindings(bindings)).sort(
    ([left], [right]) => Number(left) - Number(right),
  );

  for (const [taskId, clients] of entries) {
    const numericTaskId = parseTaskId(taskId);
    if (numericTaskId == null) continue;
    for (const client of clients) {
      if (!selectedTaskByClient.has(client)) {
        selectedTaskByClient.set(client, numericTaskId);
      }
    }
  }

  invertedBindingsCache.set(bindings, selectedTaskByClient);
  return selectedTaskByClient;
}

export function hasHomepagePingTaskBinding(
  clientUuid: string,
  bindings: HomepagePingTaskBindings,
): boolean {
  return Boolean(clientUuid) && invertHomepagePingTaskBindings(bindings).has(clientUuid);
}

export function resolveHomepagePingTaskIdsByClient(
  clientUuids: string[],
  bindings: HomepagePingTaskBindings,
  multiTaskIds: number[] = [],
  taskIdsByClient: HomepagePingTaskIdsByClient = {},
): Map<string, number[]> {
  const selectedTaskIds = normalizeHomepageMultiPingTaskIds(multiTaskIds);
  const selectedTaskIdsByClient = new Map<string, number[]>();

  if (isHomepageMultiPingConfigured(selectedTaskIds)) {
    for (const uuid of clientUuids) {
      if (!uuid) continue;
      selectedTaskIdsByClient.set(
        uuid,
        Object.hasOwn(taskIdsByClient, uuid)
          ? normalizeHomepageMultiPingTaskIds(taskIdsByClient[uuid])
          : selectedTaskIds,
      );
    }
    return selectedTaskIdsByClient;
  }

  const singleTaskByClient = invertHomepagePingTaskBindings(bindings);
  for (const uuid of clientUuids) {
    if (Object.hasOwn(taskIdsByClient, uuid)) {
      selectedTaskIdsByClient.set(uuid, normalizeHomepageMultiPingTaskIds(taskIdsByClient[uuid]));
      continue;
    }
    const taskId = singleTaskByClient.get(uuid);
    if (taskId != null) selectedTaskIdsByClient.set(uuid, [taskId]);
  }
  return selectedTaskIdsByClient;
}

export function resolveHomepagePingSelections(
  clientUuids: string[],
  bindings: HomepagePingTaskBindings,
  multiTaskIds: number[] = [],
  taskIdsByClient: HomepagePingTaskIdsByClient = {},
) {
  const normalizedMultiTaskIds =
    normalizeHomepageMultiPingTaskIds(multiTaskIds);
  const useMultiPing = isHomepageMultiPingConfigured(normalizedMultiTaskIds);
  const singleTaskIdsByClient = new Map<string, number[]>();
  const multiTaskIdsByClient = new Map<string, number[]>();
  const selectedByClient = resolveHomepagePingTaskIdsByClient(
    clientUuids,
    bindings,
    normalizedMultiTaskIds,
    taskIdsByClient,
  );
  for (const [uuid, taskIds] of selectedByClient) {
    const isCustom = Object.hasOwn(taskIdsByClient, uuid);
    if (useMultiPing || isCustom) multiTaskIdsByClient.set(uuid, taskIds);
    else if (taskIds.length > 0) singleTaskIdsByClient.set(uuid, taskIds);
  }

  return {
    singleTaskIdsByClient,
    multiTaskIdsByClient,
    requestedTaskIdsByClient: new Map([
      ...singleTaskIdsByClient,
      ...multiTaskIdsByClient,
    ]),
  };
}
