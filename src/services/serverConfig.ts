import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ACTIVE_SERVER_URL_KEY,
  SERVER_OPTIONS_KEY,
} from "../config/storageKeys";
import {
  POSSIBLE_HOSTS,
  DEFAULT_API_HOST,
  getApiHost,
  normalizeApiHost,
  resetApiHostToDefault,
  setApiHost,
} from "../config/apiConfig";
import { stringifyError } from "./apiClient";

export type ServerOption = {
  id: string;
  label: string;
  url: string;
};

export type ServerConfigState = {
  servers: ServerOption[];
  activeUrl: string;
};

const makeId = () => `srv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

function getDefaultServers(): ServerOption[] {
  return Object.entries(POSSIBLE_HOSTS).map(([label, url]) => ({
    id: `default_${label.toLowerCase()}`,
    label,
    url: normalizeApiHost(url),
  }));
}

function dedupeServers(list: ServerOption[]): ServerOption[] {
  const map = new Map<string, ServerOption>();
  for (const item of list) {
    const url = normalizeApiHost(item.url);
    if (!map.has(url)) {
      map.set(url, {
        id: item.id || makeId(),
        label: item.label?.trim() || url,
        url,
      });
    }
  }
  return Array.from(map.values());
}

export async function hydrateServerConfig(): Promise<ServerConfigState> {
  const defaults = getDefaultServers();
  let storedServers: ServerOption[] = [];
  let activeUrl = getApiHost();

  try {
    const rawServers = await AsyncStorage.getItem(SERVER_OPTIONS_KEY);
    const parsed = rawServers ? JSON.parse(rawServers) : [];
    if (Array.isArray(parsed)) {
      storedServers = parsed;
    }
  } catch {}

  try {
    const rawActiveUrl = await AsyncStorage.getItem(ACTIVE_SERVER_URL_KEY);
    if (rawActiveUrl) activeUrl = rawActiveUrl;
  } catch {}

  const servers = dedupeServers([...defaults, ...storedServers]);
  const normalizedActive = normalizeApiHost(activeUrl || DEFAULT_API_HOST);
  const safeActive = servers.some((x) => x.url === normalizedActive)
    ? normalizedActive
    : servers[0]?.url || DEFAULT_API_HOST;

  setApiHost(safeActive);
  await AsyncStorage.setItem(SERVER_OPTIONS_KEY, JSON.stringify(servers));
  await AsyncStorage.setItem(ACTIVE_SERVER_URL_KEY, safeActive);

  return { servers, activeUrl: safeActive };
}

export async function saveServerConfig(next: ServerConfigState): Promise<ServerConfigState> {
  const servers = dedupeServers(next.servers);
  const normalizedActive = normalizeApiHost(next.activeUrl || DEFAULT_API_HOST);
  const safeActive = servers.some((x) => x.url === normalizedActive)
    ? normalizedActive
    : servers[0]?.url || DEFAULT_API_HOST;
  setApiHost(safeActive);
  await AsyncStorage.setItem(SERVER_OPTIONS_KEY, JSON.stringify(servers));
  await AsyncStorage.setItem(ACTIVE_SERVER_URL_KEY, safeActive);
  return { servers, activeUrl: safeActive };
}

export async function upsertServerOption(
  payload: Pick<ServerOption, "label" | "url">,
  existingId?: string
): Promise<ServerConfigState> {
  const current = await hydrateServerConfig();
  const normalizedUrl = normalizeApiHost(payload.url);
  const label = (payload.label || "").trim() || normalizedUrl;
  const servers = current.servers.filter((x) => x.id !== existingId);
  servers.push({ id: existingId || makeId(), label, url: normalizedUrl });
  const activeUrl = current.activeUrl === normalizeApiHost(payload.url) ? normalizedUrl : current.activeUrl;
  return saveServerConfig({ servers, activeUrl });
}

export async function setActiveServerUrl(url: string): Promise<ServerConfigState> {
  const current = await hydrateServerConfig();
  return saveServerConfig({ servers: current.servers, activeUrl: normalizeApiHost(url) });
}

export async function resetServerToDefault(): Promise<ServerConfigState> {
  resetApiHostToDefault();
  return saveServerConfig({
    servers: getDefaultServers(),
    activeUrl: DEFAULT_API_HOST,
  });
}

export async function probeServer(url: string): Promise<{ ok: boolean; status?: number; error?: string }> {
  const host = normalizeApiHost(url);
  const target = `${host}/api/v1/m/login`;
  try {
    const response = await fetch(target, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "__probe__", password: "__probe__" }),
    });
    return { ok: true, status: response.status };
  } catch (error: any) {
    return {
      ok: false,
      error: `Request URL: ${target}\n${stringifyError(error)}`,
    };
  }
}
