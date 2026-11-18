/**
 * @dt/app-shell
 *
 * Shared composition layer used by both the web and the desktop app. Owns
 * Pinia stores, vue-router workspaces (`/ops`, `/admin/*`), the layout, and
 * the wiring between UI panels and the engine SDK. Consumers must inject an
 * `ApiClient` via `provideApiClient(app, client)` and install the router via
 * `app.use(createAppRouter())` before mounting `AppShell`.
 */

import { createApp, type App } from 'vue';

import AppShell from './AppShell.vue';
import { provideApiClient } from './stores/api-store.js';

import type { ApiClient } from '@dt/api-client';
import type { DocumentModulesRegisterOptions } from '@dt/document-modules';
import type { RealtimeStream } from '@dt/realtime';
import type { PluginRegistration } from '@dt/plugin-runtime';

export { default as AppShell } from './AppShell.vue';
export { useDeviceStore } from './stores/device-store.js';
export { useSceneStore } from './stores/scene-store.js';
export { useAuthStore } from './stores/auth-store.js';
export { usePluginStore } from './stores/plugin-store.js';
export {
  useAppearanceStore,
  APPEARANCE_STORAGE_KEY,
} from './stores/appearance-store.js';
export { provideApiClient, ApiClientKey } from './stores/api-store.js';
export { EngineOptionsKey } from './injection/engine-options.js';
export { applyAccent, contrastRatio, isAccentUsable } from './theme/apply-accent.js';
export {
  applyResolvedTheme,
  DEFAULT_COLOR_MODE,
  isColorMode,
  resolveColorMode,
} from './theme/apply-theme.js';
export type { ColorMode, ResolvedColorMode } from './theme/apply-theme.js';
export {
  ACCENT_PRESETS,
  DEFAULT_ACCENT_ID,
  findAccentPreset,
} from './theme/accent-presets.js';
export type { AccentPreset } from './theme/accent-presets.js';
export { default as DevicePanel } from './components/DevicePanel.vue';
export { default as DeviceTreePanel } from './components/DeviceTreePanel.vue';
export { default as DeviceDetailDrawer } from './components/DeviceDetailDrawer.vue';
export { default as OpsSidebar } from './components/OpsSidebar.vue';
export { default as SceneViewport } from './components/SceneViewport.vue';
export { default as TopToolbar } from './components/TopToolbar.vue';
export { default as PluginPanelHost } from './components/PluginPanelHost.vue';
export { default as MarketplacePanel } from './components/MarketplacePanel.vue';
export { useDeviceStream } from './composables/useDeviceStream.js';
export { useCurrentUser } from './composables/useCurrentUser.js';
export { useOIDCStart, AuthModeKey, BffBaseUrlKey } from './composables/useOIDCStart.js';
export type { AuthMode } from './composables/useOIDCStart.js';
export { usePermission } from './composables/usePermission.js';
export { usePluginPanels } from './composables/usePluginPanels.js';
export {
  useMarketplaceInstall,
  createFetchMarketplaceApi,
  isOfficialCatalogVendor,
} from './composables/useMarketplaceInstall.js';
export type {
  MarketplaceApi,
  UseMarketplaceInstallHandle,
  CatalogPlugin,
  CatalogPluginVersion,
} from './composables/useMarketplaceInstall.js';
export { useAdminMarketplace } from './composables/useAdminMarketplace.js';
export type {
  MarketplaceFilterId,
  UseAdminMarketplaceHandle,
} from './composables/useAdminMarketplace.js';
export { usePluginMenu } from './composables/usePluginMenu.js';
export { default as LoginButton } from './components/LoginButton.vue';
export { createAppRouter, adminNavigationGuard, routes } from './router/index.js';

export {
  createBffDocumentPort,
  type BffDocumentPortOptions,
} from '@dt/document-shell/runtime';

/**
 * Install vxe document workbench + register document modules
 * (SPEC 0001). Call once before `createAppRouter` / mount — required
 * for both `bootstrapAppShell` and the web entry's manual boot path.
 */
export async function setupDocumentWorkbench(
  app: App,
  opts?: DocumentModulesRegisterOptions,
): Promise<void> {
  const { installDocumentShell } = await import('@dt/document-shell');
  const { registerAllDocumentModules } = await import('@dt/document-modules');
  installDocumentShell(app);
  registerAllDocumentModules(opts);
}

/**
 * Bootstrap helper. Creates a Vue app, installs Pinia + vue-router,
 * provides the API client, hydrates the auth store from sessionStorage
 * + /api/auth/me, activates any registered plugins, and mounts
 * `AppShell` into the given host element.
 *
 * Activation order matters: auth hydration must finish before plugin
 * activation so the permission gate has current-user state. The
 * realtime stream is attached before activation too, so plugins that
 * `ctx.subscribe` during `activate` receive a working subscription.
 */
export async function bootstrapAppShell(opts: {
  apiClient: ApiClient;
  host: HTMLElement;
  plugins?: readonly PluginRegistration[];
  realtime?: RealtimeStream;
}): Promise<App> {
  const { createPinia } = await import('pinia');
  const { useAuthStore } = await import('./stores/auth-store.js');
  const { usePluginStore } = await import('./stores/plugin-store.js');
  const { createPluginRegistry } = await import('@dt/plugin-runtime');
  const { createAppRouter } = await import('./router/index.js');

  const app = createApp(AppShell);
  const pinia = createPinia();
  app.use(pinia);
  await setupDocumentWorkbench(app);
  app.use(createAppRouter());
  provideApiClient(app, opts.apiClient);

  // 1. Hydrate auth from sessionStorage + /api/auth/me.
  const authStore = useAuthStore(pinia);
  await authStore.refresh();

  // 2. Build the plugin registry, attach the realtime stream,
  //    then activate. Permissions gate the activation; missing
  //    permissions send a plugin to `errored` rather than
  //    blocking the host.
  const pluginStore = usePluginStore(pinia);
  const registry = createPluginRegistry();
  for (const reg of opts.plugins ?? []) registry.register(reg);
  pluginStore.setRegistry(registry);
  pluginStore.attachRealtime(opts.realtime);
  await pluginStore.activateAll([...authStore.permissions]);

  app.mount(opts.host);
  return app;
}
