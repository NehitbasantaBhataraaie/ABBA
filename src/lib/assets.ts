/**
 * Resolves static public asset URLs against Vite's configured `base` path
 * (e.g. "/ABBA/" on GitHub Pages or "/" in local/custom deployments).
 * Also upgrades legacy root-relative paths stored in IndexedDB or Firestore.
 */
const RAW_BASE = import.meta.env.BASE_URL || '/';
export const APP_BASE_URL = RAW_BASE.endsWith('/') ? RAW_BASE : `${RAW_BASE}/`;

export function resolveAssetUrl(url?: string, fallbackPath = 'icon.svg'): string {
  const raw = String(url || '').trim();
  const target = raw || fallbackPath;

  // Keep inline data URLs, blob URLs, and absolute external URLs untouched
  if (
    target.startsWith('data:') ||
    target.startsWith('blob:') ||
    target.startsWith('http://') ||
    target.startsWith('https://') ||
    target.startsWith('//')
  ) {
    return target;
  }

  // Already prefixed with the configured base path
  if (APP_BASE_URL !== '/' && target.startsWith(APP_BASE_URL)) {
    return target;
  }

  const normalized = target.replace(/^\/+/, '');
  if (typeof window !== 'undefined') {
    const embedded = (window as unknown as { __AADRASH_EMBEDDED_ASSETS__?: Record<string, string> })
      .__AADRASH_EMBEDDED_ASSETS__;
    if (embedded && embedded[normalized]) {
      return embedded[normalized];
    }
  }
  return `${APP_BASE_URL}${normalized}`;
}

export const DEFAULT_LOGO_PATH = 'assets/school-logo.jpg';
export const DEFAULT_PRODUCER_PATH = 'assets/producer-photo.jpg';
export const LOCKED_PRODUCER_NAME = 'Ehitbasanta Bhataraaie';
export const FALLBACK_ICON_URL = resolveAssetUrl('icon.svg');

/**
 * Converts an uploaded signature image file into a compact PNG data URL
 * while preserving transparency for clean rendering on white Grade Sheets.
 */
export async function fileToSignatureDataUrl(file: File, maxWidth = 380): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1), 160 / Math.max(img.height, 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}
