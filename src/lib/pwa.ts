export interface PwaPlatformInfo {
  isIos: boolean;
  isAndroid: boolean;
  isSafari: boolean;
  isStandalone: boolean;
}

export function detectPwaPlatform(
  userAgent: string,
  isStandalone: boolean,
): PwaPlatformInfo {
  const ua = userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua);
  const isAndroid = /android/.test(ua);
  const isSafari =
    isIos &&
    /safari/.test(ua) &&
    !/crios|fxios|edgios|opios/.test(ua);

  return {
    isIos,
    isAndroid,
    isSafari,
    isStandalone,
  };
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone =
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return mediaStandalone || iosStandalone;
}

export function registerServiceWorker(): void {
  if (typeof window === 'undefined') return;
  if (!import.meta.env.PROD) return;
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // Registro silencioso: la app sigue operando en línea normalmente
    });
  });
}
