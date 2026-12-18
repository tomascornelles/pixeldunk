/** Registra el service worker y expone la comprobación manual de actualización. */
export function registerServiceWorker(): void {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}

/** Busca una versión nueva online y recarga cuando el service worker nuevo toma el control. */
export async function checkForUpdate(): Promise<boolean> {
  if (!("serviceWorker" in navigator)) return false;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return false;
  await registration.update();
  if (registration.waiting || registration.installing) {
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
    return true;
  }
  return false;
}
