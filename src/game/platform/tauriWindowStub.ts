/** Web-only no-op stub replacing `@tauri-apps/api/window` in browser builds. */

export function getCurrentWindow() {
  return {
    isFullscreen: async () => false,
    setFullscreen: async (_fullscreen: boolean) => {},
    setFocus: async () => {},
  };
}
