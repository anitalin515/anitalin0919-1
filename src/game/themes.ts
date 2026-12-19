import bgBeachUrl from '../assets/images/bg_beach_1797650349771.jpg';
import bgBlueSkyUrl from '../assets/images/bg_blue_sky_1797650350815.jpg';
import bgLakesideUrl from '../assets/images/bg_lakeside_1797650352115.jpg';
import bgMeadowUrl from '../assets/images/bg_meadow_1797650350818.jpg';
import bgMountainUrl from '../assets/images/bg_mountain_1797650351419.jpg';
import bgSunsetUrl from '../assets/images/bg_sunset_1797650351192.jpg';
import type { BackgroundId, BackgroundMeta, ThemeId, ThemeMeta } from './types';

export const THEMES: ThemeMeta[] = [
  {
    id: 'sakura',
    name: '櫻花',
    swatch: '#d86c8e',
    swatchSoft: '#fae0e8',
    railColor: '#c96989',
    accentColor: '#d86c8e',
    particleColors: ['#f9c5d5', '#ffd6a5', '#ffadad', '#d86c8e'],
  },
  {
    id: 'seasalt',
    name: '海鹽',
    swatch: '#4c96b8',
    swatchSoft: '#d7ebf5',
    railColor: '#4686a6',
    accentColor: '#4c96b8',
    particleColors: ['#9cd3eb', '#cdeaf7', '#ffd6a5', '#4c96b8'],
  },
  {
    id: 'mint',
    name: '薄荷',
    swatch: '#46a37d',
    swatchSoft: '#d3f0e3',
    railColor: '#409170',
    accentColor: '#46a37d',
    particleColors: ['#9ce0c4', '#fef3c7', '#a7f3d0', '#46a37d'],
  },
  {
    id: 'apricot',
    name: '暖杏',
    swatch: '#dc854e',
    swatchSoft: '#fae2cf',
    railColor: '#c9733f',
    accentColor: '#dc854e',
    particleColors: ['#fbc296', '#ffe4b5', '#f7b2ad', '#dc854e'],
  },
];

export const THEME_MAP: Record<ThemeId, ThemeMeta> = {
  sakura: THEMES[0],
  seasalt: THEMES[1],
  mint: THEMES[2],
  apricot: THEMES[3],
};

export function pickRandomThemeId(exclude?: ThemeId): ThemeId {
  const pool = exclude ? THEMES.filter((t) => t.id !== exclude) : THEMES;
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export const BACKGROUNDS: BackgroundMeta[] = [
  {
    id: 'beach',
    name: '海灘浪花',
    mood: '陽光 · 輕盈',
    imageUrl: bgBeachUrl,
    gradientFallback:
      'linear-gradient(180deg, #dff3fa 0%, #f4fafc 55%, #f6ead4 100%)',
    ambientTone: 'bubble',
    ambientColor: 'rgba(255, 255, 255, 0.7)',
  },
  {
    id: 'blue_sky',
    name: '藍天白雲',
    mood: '晴朗 · 悠閒',
    imageUrl: bgBlueSkyUrl,
    gradientFallback:
      'linear-gradient(180deg, #cfeaf8 0%, #eef8fc 65%, #ffffff 100%)',
    ambientTone: 'cloud',
    ambientColor: 'rgba(255, 255, 255, 0.65)',
  },
  {
    id: 'meadow',
    name: '野餐草地',
    mood: '放鬆 · 童趣',
    imageUrl: bgMeadowUrl,
    gradientFallback:
      'linear-gradient(180deg, #ebf5fa 0%, #f9fbf2 65%, #d6ecc3 100%)',
    ambientTone: 'pollen',
    ambientColor: 'rgba(255, 245, 200, 0.8)',
  },
  {
    id: 'mountain',
    name: '山邊薄霧',
    mood: '沉靜 · 清新',
    imageUrl: bgMountainUrl,
    gradientFallback:
      'linear-gradient(180deg, #e7f1f6 0%, #f7f4ee 60%, #cfe0d4 100%)',
    ambientTone: 'spark',
    ambientColor: 'rgba(255, 252, 235, 0.75)',
  },
  {
    id: 'sunset',
    name: '溫柔夕陽',
    mood: '暖橘 · 浪漫',
    imageUrl: bgSunsetUrl,
    gradientFallback:
      'linear-gradient(180deg, #f5dacb 0%, #fae9d4 52%, #bdd2dc 100%)',
    ambientTone: 'spark',
    ambientColor: 'rgba(255, 234, 190, 0.8)',
  },
  {
    id: 'lakeside',
    name: '粉彩湖畔',
    mood: '詩意 · 柔和',
    imageUrl: bgLakesideUrl,
    gradientFallback:
      'linear-gradient(180deg, #eaf2f7 0%, #fbf7f3 55%, #d2ece8 100%)',
    ambientTone: 'petal',
    ambientColor: 'rgba(247, 198, 212, 0.75)',
  },
];

export const BACKGROUND_MAP: Record<BackgroundId, BackgroundMeta> = {
  beach: BACKGROUNDS[0],
  blue_sky: BACKGROUNDS[1],
  meadow: BACKGROUNDS[2],
  mountain: BACKGROUNDS[3],
  sunset: BACKGROUNDS[4],
  lakeside: BACKGROUNDS[5],
};

export function pickRandomBackgroundId(exclude?: BackgroundId): BackgroundId {
  const pool = exclude
    ? BACKGROUNDS.filter((b) => b.id !== exclude)
    : BACKGROUNDS;
  return pool[Math.floor(Math.random() * pool.length)].id;
}
