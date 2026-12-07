/** Runtime helper bridging browser Fullscreen API and Tauri 2 desktop window management. */

export function isTauriDesktop(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__);
}

export async function getDesktopFullscreenState(): Promise<boolean> {
  if (!isTauriDesktop()) {
    return Boolean(document.fullscreenElement);
  }
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    return await getCurrentWindow().isFullscreen();
  } catch {
    return Boolean(document.fullscreenElement);
  }
}

export async function toggleDesktopFullscreen(): Promise<boolean> {
  if (!isTauriDesktop()) {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.();
      return true;
    }
    await document.exitFullscreen?.();
    return false;
  }

  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const win = getCurrentWindow();
    const current = await win.isFullscreen();
    const next = !current;
    await win.setFullscreen(next);
    return next;
  } catch {
    return Boolean(document.fullscreenElement);
  }
}

export async function ensureDesktopWindowFocus(): Promise<void> {
  if (!isTauriDesktop()) return;
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().setFocus();
  } catch {
    // Ignore focus permission or closed-window race conditions
  }
}
