export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface GraphicsPreset {
  quality: GraphicsQuality;
  label: string;
  shortLabel: string;
  parallaxLayers: number; // 1 = low, 2 = medium, 3 = high
  cloudsAndStars: boolean;
  streetDetails: boolean;
  smokePlumes: boolean;
  particleDensity: number; // 0.35 | 0.7 | 1.0
  lightingGlow: boolean;
}

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPreset> = {
  low: {
    quality: 'low',
    label: 'Tiết Kiệm',
    shortLabel: 'Tiết Kiệm',
    parallaxLayers: 1,
    cloudsAndStars: false,
    streetDetails: false,
    smokePlumes: false,
    particleDensity: 0.35,
    lightingGlow: false,
  },
  medium: {
    quality: 'medium',
    label: 'Vừa (Cân Bằng)',
    shortLabel: 'Vừa',
    parallaxLayers: 2,
    cloudsAndStars: true,
    streetDetails: true,
    smokePlumes: false,
    particleDensity: 0.7,
    lightingGlow: true,
  },
  high: {
    quality: 'high',
    label: 'Đẹp (Chi Tiết Cao)',
    shortLabel: 'Đẹp',
    parallaxLayers: 3,
    cloudsAndStars: true,
    streetDetails: true,
    smokePlumes: true,
    particleDensity: 1.0,
    lightingGlow: true,
  },
};

const STORAGE_KEY = 'gamest.graphics.v1';

export function loadGraphicsQuality(): GraphicsQuality {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw === 'low' || raw === 'medium' || raw === 'high') return raw;
  } catch {
    // ignore storage errors
  }
  return 'high'; // Default to High detail so pixel art shines immediately
}

export function saveGraphicsQuality(q: GraphicsQuality): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, q);
    }
  } catch {
    // ignore
  }
}

export function nextGraphicsQuality(q: GraphicsQuality): GraphicsQuality {
  if (q === 'high') return 'medium';
  if (q === 'medium') return 'low';
  return 'high';
}
