import type { UltraEncyclopediaEntry } from '@/data/ultramanEncyclopedia';

export type MoveArchetype =
  | 'tiga_zeperion'
  | 'zero_sluggers'
  | 'z_slash_blast'
  | 'taro_rainbow_nova'
  | 'blazar_spiral_spear'
  | 'ultraman_slash_discs'
  | 'seven_emerium_slugger'
  | 'geed_wrecking_vortex'
  | 'leo_meteor_kick'
  | 'belial_space_rift'
  | 'gomora_sonic_waves'
  | 'baltan_clones_freeze'
  | 'zetton_fireball_barrier'
  | 'eleking_thunder_crescents'
  | 'pigmon_heart_bubbles'
  | 'kanegon_coin_fountain';

export type HeroCutInMotion = 'hero_left' | 'dive_kick' | 'center_nova' | 'clones' | 'cheer_bounce';

export interface MoveThemeConfig {
  archetype: MoveArchetype;
  cutInMotion: HeroCutInMotion;
  sfxStyle: 'beam' | 'electric' | 'flame' | 'sonic' | 'cheer';
  coreColor: string;
  primaryColor: string;
  secondaryColor: string;
  sparkColor: string;
  badgeGradient: string;
  subtitleTag: string;
  screenShake: boolean;
}

const THEME_BY_ID: Record<string, MoveThemeConfig> = {
  tiga: {
    archetype: 'tiga_zeperion',
    cutInMotion: 'hero_left',
    sfxStyle: 'beam',
    coreColor: '#FFFFFF',
    primaryColor: '#A855F7',
    secondaryColor: '#38BDF8',
    sparkColor: '#FDE047',
    badgeGradient: 'from-violet-400 via-sky-300 to-amber-300',
    subtitleTag: '超古代闪耀星光必杀',
    screenShake: true,
  },
  zero: {
    archetype: 'zero_sluggers',
    cutInMotion: 'hero_left',
    sfxStyle: 'electric',
    coreColor: '#FFFFFF',
    primaryColor: '#38BDF8',
    secondaryColor: '#34D399',
    sparkColor: '#FDE047',
    badgeGradient: 'from-sky-400 via-emerald-300 to-amber-300',
    subtitleTag: '赛罗双头镖交叉连斩',
    screenShake: true,
  },
  z: {
    archetype: 'z_slash_blast',
    cutInMotion: 'hero_left',
    sfxStyle: 'electric',
    coreColor: '#FFFFFF',
    primaryColor: '#0EA5E9',
    secondaryColor: '#67E8F9',
    sparkColor: '#FACC15',
    badgeGradient: 'from-cyan-300 via-sky-400 to-indigo-400',
    subtitleTag: 'Z字圣纹雷霆斩爆',
    screenShake: true,
  },
  taro: {
    archetype: 'taro_rainbow_nova',
    cutInMotion: 'center_nova',
    sfxStyle: 'flame',
    coreColor: '#FFFFFF',
    primaryColor: '#EF4444',
    secondaryColor: '#FACC15',
    sparkColor: '#38BDF8',
    badgeGradient: 'from-rose-500 via-amber-300 to-cyan-300',
    subtitleTag: '360°彩虹斯特利姆超新星',
    screenShake: true,
  },
  blazar: {
    archetype: 'blazar_spiral_spear',
    cutInMotion: 'hero_left',
    sfxStyle: 'electric',
    coreColor: '#E0F2FE',
    primaryColor: '#2563EB',
    secondaryColor: '#EF4444',
    sparkColor: '#67E8F9',
    badgeGradient: 'from-blue-400 via-cyan-300 to-rose-400',
    subtitleTag: '投掷螺旋光矛 × 彩虹光轮',
    screenShake: true,
  },
  ultraman: {
    archetype: 'ultraman_slash_discs',
    cutInMotion: 'hero_left',
    sfxStyle: 'beam',
    coreColor: '#FFFFFF',
    primaryColor: '#38BDF8',
    secondaryColor: '#F43F5E',
    sparkColor: '#FEF08A',
    badgeGradient: 'from-sky-300 via-white to-rose-400',
    subtitleTag: '八分光轮三连飞盘斩',
    screenShake: true,
  },
  seven: {
    archetype: 'seven_emerium_slugger',
    cutInMotion: 'hero_left',
    sfxStyle: 'beam',
    coreColor: '#ECFDF5',
    primaryColor: '#10B981',
    secondaryColor: '#EF4444',
    sparkColor: '#FDE047',
    badgeGradient: 'from-emerald-300 via-teal-400 to-amber-300',
    subtitleTag: '额头翠绿激光 × 冰斧回旋',
    screenShake: false,
  },
  geed: {
    archetype: 'geed_wrecking_vortex',
    cutInMotion: 'hero_left',
    sfxStyle: 'flame',
    coreColor: '#FFF1F2',
    primaryColor: '#E11D48',
    secondaryColor: '#6366F1',
    sparkColor: '#FBBF24',
    badgeGradient: 'from-rose-500 via-fuchsia-500 to-indigo-400',
    subtitleTag: '超载漩涡毁灭爆裂',
    screenShake: true,
  },
  leo: {
    archetype: 'leo_meteor_kick',
    cutInMotion: 'dive_kick',
    sfxStyle: 'flame',
    coreColor: '#FEF9C3',
    primaryColor: '#EF4444',
    secondaryColor: '#F97316',
    sparkColor: '#FDE047',
    badgeGradient: 'from-red-500 via-orange-400 to-yellow-300',
    subtitleTag: '高空烈焰流星飞踢',
    screenShake: true,
  },
  belial: {
    archetype: 'belial_space_rift',
    cutInMotion: 'hero_left',
    sfxStyle: 'flame',
    coreColor: '#FFE4E6',
    primaryColor: '#DC2626',
    secondaryColor: '#7E22CE',
    sparkColor: '#F43F5E',
    badgeGradient: 'from-red-600 via-rose-500 to-purple-500',
    subtitleTag: '终极战斗仪暗黑撕裂',
    screenShake: true,
  },
  gomora: {
    archetype: 'gomora_sonic_waves',
    cutInMotion: 'hero_left',
    sfxStyle: 'sonic',
    coreColor: '#FEF3C7',
    primaryColor: '#F59E0B',
    secondaryColor: '#EA580C',
    sparkColor: '#FDE047',
    badgeGradient: 'from-amber-400 via-orange-500 to-yellow-300',
    subtitleTag: '新月角超振动震荡波',
    screenShake: true,
  },
  baltan: {
    archetype: 'baltan_clones_freeze',
    cutInMotion: 'clones',
    sfxStyle: 'sonic',
    coreColor: '#ECFEFF',
    primaryColor: '#06B6D4',
    secondaryColor: '#818CF8',
    sparkColor: '#E0F2FE',
    badgeGradient: 'from-cyan-300 via-sky-300 to-indigo-400',
    subtitleTag: '忍者五重分身 × 冰晶雪花',
    screenShake: false,
  },
  zetton: {
    archetype: 'zetton_fireball_barrier',
    cutInMotion: 'hero_left',
    sfxStyle: 'flame',
    coreColor: '#FFFBEB',
    primaryColor: '#F97316',
    secondaryColor: '#DC2626',
    sparkColor: '#FDE047',
    badgeGradient: 'from-amber-300 via-orange-500 to-red-600',
    subtitleTag: '八角反射盾 × 一兆度三连火球',
    screenShake: true,
  },
  eleking: {
    archetype: 'eleking_thunder_crescents',
    cutInMotion: 'hero_left',
    sfxStyle: 'electric',
    coreColor: '#FEFCE8',
    primaryColor: '#EAB308',
    secondaryColor: '#38BDF8',
    sparkColor: '#FEF08A',
    badgeGradient: 'from-yellow-300 via-amber-400 to-sky-300',
    subtitleTag: '50万伏特全屏分支雷暴 × 月牙光刃',
    screenShake: true,
  },
  pigmon: {
    archetype: 'pigmon_heart_bubbles',
    cutInMotion: 'cheer_bounce',
    sfxStyle: 'cheer',
    coreColor: '#FFF1F2',
    primaryColor: '#FB7185',
    secondaryColor: '#F472B6',
    sparkColor: '#FDE047',
    badgeGradient: 'from-pink-400 via-rose-300 to-amber-300',
    subtitleTag: '满屏彩虹泡泡 × 爱心音符',
    screenShake: false,
  },
  kanegon: {
    archetype: 'kanegon_coin_fountain',
    cutInMotion: 'cheer_bounce',
    sfxStyle: 'cheer',
    coreColor: '#FEF9C3',
    primaryColor: '#FACC15',
    secondaryColor: '#10B981',
    sparkColor: '#FDE047',
    badgeGradient: 'from-amber-300 via-yellow-400 to-emerald-400',
    subtitleTag: '叮当金币喷泉 × 幸运计数器',
    screenShake: false,
  },
};

export function getMoveTheme(entry: UltraEncyclopediaEntry): MoveThemeConfig {
  return THEME_BY_ID[entry.id] ?? THEME_BY_ID.tiga;
}
