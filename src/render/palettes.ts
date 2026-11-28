import type { DayPhase, DisasterType, ZoneId } from '../sim/types';

export interface ScenePalette {
  skyTop: string;
  skyBottom: string;
  sunMoon: string;
  farRuins: string;
  nearRuins: string;
  ground: string;
  shoulder: string;
  road: string;
  laneLine: string;
  darknessAlpha: number;
  tintColor: string | null;
}

export function getScenePalette(
  phase: DayPhase,
  disaster: DisasterType,
  zone: ZoneId = 'highway_default',
): ScenePalette {
  if (disaster === 'extreme_blizzard') {
    return {
      skyTop: '#1d2d44',
      skyBottom: '#6a8eae',
      sunMoon: '#dbe9f4',
      farRuins: '#3e5c76',
      nearRuins: '#2b3d52',
      ground: '#7f9bb3',
      shoulder: '#9db4c7',
      road: '#36414d',
      laneLine: '#cbd8e3',
      darknessAlpha: 0.25,
      tintColor: 'rgba(180, 225, 255, 0.14)',
    };
  }
  if (disaster === 'extreme_heatwave') {
    return {
      skyTop: '#6e1d12',
      skyBottom: '#e07a38',
      sunMoon: '#fff1a8',
      farRuins: '#5c281b',
      nearRuins: '#3d1c14',
      ground: '#7d4b2a',
      shoulder: '#9c6638',
      road: '#3b3330',
      laneLine: '#f2c166',
      darknessAlpha: 0.08,
      tintColor: 'rgba(255, 110, 30, 0.15)',
    };
  }
  if (disaster === 'extreme_acid_storm') {
    return {
      skyTop: '#162619',
      skyBottom: '#3e5c30',
      sunMoon: '#b8f26b',
      farRuins: '#233622',
      nearRuins: '#192618',
      ground: '#334229',
      shoulder: '#455437',
      road: '#283029',
      laneLine: '#99c959',
      darknessAlpha: 0.34,
      tintColor: 'rgba(120, 230, 70, 0.12)',
    };
  }
  if (disaster === 'blackout_blood_moon') {
    return {
      skyTop: '#14060b',
      skyBottom: '#42101c',
      sunMoon: '#e63946',
      farRuins: '#1f0b12',
      nearRuins: '#12070b',
      ground: '#2b1b18',
      shoulder: '#3d2822',
      road: '#1f1c1e',
      laneLine: '#8a4f4f',
      darknessAlpha: 0.72,
      tintColor: 'rgba(160, 20, 40, 0.16)',
    };
  }

  // Zone-specific distinct backgrounds when no extreme disaster overrides the sky
  if (zone === 'zone_easy_forest') {
    const nightBoost = phase === 'night' ? 0.52 : phase === 'dusk' ? 0.22 : 0;
    return {
      skyTop: phase === 'night' ? '#0d1f1c' : '#244743',
      skyBottom: phase === 'night' ? '#1b3832' : '#7ea89a',
      sunMoon: phase === 'night' ? '#d4f4ff' : '#fff6cc',
      farRuins: '#2e5246',
      nearRuins: '#1e382e',
      ground: '#35593c',
      shoulder: '#52734d',
      road: '#323a38',
      laneLine: '#d8e6c3',
      darknessAlpha: nightBoost,
      tintColor: 'rgba(80, 180, 130, 0.08)',
    };
  }
  if (zone === 'zone_medium_desert') {
    const nightBoost = phase === 'night' ? 0.55 : phase === 'dusk' ? 0.24 : 0;
    return {
      skyTop: phase === 'night' ? '#1f1210' : '#78341e',
      skyBottom: phase === 'night' ? '#3d1e18' : '#d98a4e',
      sunMoon: '#ffe082',
      farRuins: '#693422',
      nearRuins: '#472116',
      ground: '#8c5330',
      shoulder: '#a86b3e',
      road: '#3d3532',
      laneLine: '#f2c166',
      darknessAlpha: nightBoost,
      tintColor: 'rgba(220, 120, 40, 0.09)',
    };
  }
  if (zone === 'zone_hard_inferno') {
    const nightBoost = phase === 'night' ? 0.5 : 0.22;
    return {
      skyTop: '#24070e',
      skyBottom: '#7a1924',
      sunMoon: '#ff4757',
      farRuins: '#3b0e16',
      nearRuins: '#24080e',
      ground: '#4a1c1c',
      shoulder: '#612521',
      road: '#261d21',
      laneLine: '#ff6b6b',
      darknessAlpha: nightBoost,
      tintColor: 'rgba(220, 40, 50, 0.14)',
    };
  }

  switch (phase) {
    case 'dawn':
      return {
        skyTop: '#2b3252',
        skyBottom: '#d97a54',
        sunMoon: '#ffd27d',
        farRuins: '#473c57',
        nearRuins: '#2f293b',
        ground: '#59483b',
        shoulder: '#78634d',
        road: '#343740',
        laneLine: '#d6c28f',
        darknessAlpha: 0.18,
        tintColor: null,
      };
    case 'day':
      return {
        skyTop: '#3c5a78',
        skyBottom: '#a69e8a',
        sunMoon: '#fff3c4',
        farRuins: '#5a5f6b',
        nearRuins: '#3d414a',
        ground: '#6b5b43',
        shoulder: '#877456',
        road: '#393d47',
        laneLine: '#e0c76b',
        darknessAlpha: 0,
        tintColor: null,
      };
    case 'dusk':
      return {
        skyTop: '#241c38',
        skyBottom: '#b84a39',
        sunMoon: '#ff8a5b',
        farRuins: '#3b2436',
        nearRuins: '#241724',
        ground: '#4f3a32',
        shoulder: '#694e40',
        road: '#2d2d36',
        laneLine: '#c9975b',
        darknessAlpha: 0.28,
        tintColor: null,
      };
    case 'night':
      return {
        skyTop: '#090c17',
        skyBottom: '#1a2238',
        sunMoon: '#d4e2ff',
        farRuins: '#141929',
        nearRuins: '#0d101c',
        ground: '#242329',
        shoulder: '#313038',
        road: '#1f222b',
        laneLine: '#6b6d78',
        darknessAlpha: 0.64,
        tintColor: null,
      };
  }
}
