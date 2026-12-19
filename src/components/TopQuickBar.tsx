import { Image as ImageIcon, Music, Palette, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { soundEngine } from '../game/audio';
import { BACKGROUNDS, THEME_MAP, THEMES } from '../game/themes';
import type { BackgroundId, ThemeId } from '../game/types';

interface TopQuickBarProps {
  themeId: ThemeId;
  backgroundId: BackgroundId;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  onChangeTheme: (id: ThemeId) => void;
  onChangeBackground: (id: BackgroundId) => void;
  onToggleSfx: () => void;
  onToggleBgm: () => void;
  compact?: boolean;
}

export function TopQuickBar({
  themeId,
  backgroundId,
  sfxEnabled,
  bgmEnabled,
  onChangeTheme,
  onChangeBackground,
  onToggleSfx,
  onToggleBgm,
  compact = false,
}: TopQuickBarProps) {
  const [openMenu, setOpenMenu] = useState<'theme' | 'bg' | null>(null);

  const toggleMenu = (kind: 'theme' | 'bg') => {
    soundEngine.playClick();
    setOpenMenu((prev) => (prev === kind ? null : kind));
  };

  return (
    <div className="relative flex items-center gap-1.5 sm:gap-2">
      {/* Theme switcher */}
      <div className="relative">
        <button
          type="button"
          onClick={() => toggleMenu('theme')}
          className="btn-soft min-h-[42px] px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          title="切換粉彩主題"
          aria-label="切換粉彩主題"
        >
          <span
            className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
            style={{ backgroundColor: THEME_MAP[themeId].swatch }}
          />
          {!compact && <span className="hidden sm:inline">{THEME_MAP[themeId].name}</span>}
          {compact && <Palette className="w-4 h-4 hidden sm:block opacity-75" />}
        </button>

        {openMenu === 'theme' && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpenMenu(null)}
            />
            <div className="soft-card-strong absolute right-0 top-[calc(100%+8px)] z-50 w-44 p-2 rounded-2xl animate-fade-in">
              <div className="px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)]">
                粉彩主題
              </div>
              <div className="grid grid-cols-1 gap-1 mt-0.5">
                {THEMES.map((t) => {
                  const active = t.id === themeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangeTheme(t.id);
                        setOpenMenu(null);
                      }}
                      className={`min-h-[40px] w-full px-2.5 rounded-xl flex items-center gap-2.5 text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--ink)]'
                          : 'hover:bg-[var(--surface-soft)] text-[var(--ink)]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <span className="flex-1 text-left">{t.name}</span>
                      {active && (
                        <span className="text-xs text-[var(--accent-strong)]">
                          目前
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Scenic watercolor background switcher */}
      <div className="relative">
        <button
          type="button"
          onClick={() => toggleMenu('bg')}
          className="btn-soft min-h-[42px] px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          title="切換水彩風景背景"
          aria-label="切換水彩風景背景"
        >
          <ImageIcon className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          {!compact && (
            <span className="hidden md:inline">
              {BACKGROUNDS.find((b) => b.id === backgroundId)?.name}
            </span>
          )}
        </button>

        {openMenu === 'bg' && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpenMenu(null)}
            />
            <div className="soft-card-strong absolute right-0 top-[calc(100%+8px)] z-50 w-64 p-2.5 rounded-2xl animate-fade-in">
              <div className="px-2 py-1 text-xs font-medium text-[var(--ink-muted)]">
                水彩風景背景
              </div>
              <div className="grid grid-cols-2 gap-1.5 mt-1">
                {BACKGROUNDS.map((bg) => {
                  const active = bg.id === backgroundId;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangeBackground(bg.id);
                        setOpenMenu(null);
                      }}
                      className={`group relative overflow-hidden rounded-xl border text-left transition-transform active:scale-95 cursor-pointer ${
                        active
                          ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/35'
                          : 'border-[var(--border)] hover:border-[var(--accent)]/60'
                      }`}
                    >
                      <div
                        className="h-12 w-full bg-cover bg-center"
                        style={{
                          backgroundImage: `url(${bg.imageUrl}), ${bg.gradientFallback}`,
                        }}
                      />
                      <div className="px-2 py-1 bg-[var(--surface-strong)] text-xs font-medium truncate">
                        {bg.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {/* BGM toggle */}
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick();
          onToggleBgm();
        }}
        className={`btn-soft min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center cursor-pointer ${
          bgmEnabled ? '' : 'opacity-55'
        }`}
        title={bgmEnabled ? '關閉背景音樂' : '開啟背景音樂'}
        aria-label={bgmEnabled ? '關閉背景音樂' : '開啟背景音樂'}
      >
        <div className="relative flex items-center justify-center">
          <Music className="w-4 h-4" />
          {!bgmEnabled && (
            <span className="absolute w-5 h-[2px] bg-[var(--danger)] rotate-45 rounded-full" />
          )}
        </div>
      </button>

      {/* SFX toggle */}
      <button
        type="button"
        onClick={() => {
          const next = !sfxEnabled;
          onToggleSfx();
          if (next) {
            setTimeout(() => soundEngine.playClick(), 30);
          }
        }}
        className={`btn-soft min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center cursor-pointer ${
          sfxEnabled ? '' : 'opacity-55'
        }`}
        title={sfxEnabled ? '關閉音效' : '開啟音效'}
        aria-label={sfxEnabled ? '關閉音效' : '開啟音效'}
      >
        {sfxEnabled ? (
          <Volume2 className="w-4 h-4" />
        ) : (
          <VolumeX className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}
