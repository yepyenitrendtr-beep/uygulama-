import { useState } from 'react';
import { Award, Check, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { formatTime } from '../engine/sudokuEngine';
import {
  BRIDGE_META,
  DIFFICULTY_META,
  Difficulty,
  GameMode,
  MODE_META,
  PlayerStats,
  StonePalette,
  UserSettings,
} from '../types/game';

const VICTORY_CREST_SRC = '/src/assets/images/kilittas_victory_crest_1798113777696.jpg';

const PALETTE_OPTIONS: { id: StonePalette; label: string; swatch: string }[] = [
  { id: 'travertine', label: 'Traverten', swatch: 'bg-[#0F4C81]' },
  { id: 'iznik', label: 'İznik Çini', swatch: 'bg-[#0284C7]' },
  { id: 'emerald', label: 'Zümrüt Mermer', swatch: 'bg-emerald-700' },
  { id: 'obsidian', label: 'Kehribar Taş', swatch: 'bg-amber-600' },
];

interface VictoryModalProps {
  mode: GameMode;
  difficulty: Difficulty;
  elapsedSeconds: number;
  mistakes: number;
  score: number;
  crackedBridges: number;
  totalBridges: number;
  isDaily: boolean;
  currentStreak: number;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

export function VictoryModal({
  mode,
  difficulty,
  elapsedSeconds,
  mistakes,
  score,
  crackedBridges,
  totalBridges,
  isDaily,
  currentStreak,
  onPlayAgain,
  onGoHome,
}: VictoryModalProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xl animate-fade-up text-center">
        <div className="mx-auto w-28 h-28 rounded-full overflow-hidden border-2 border-amber-500/40 shadow-md bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center">
          {!imgError ? (
            <img
              src={VICTORY_CREST_SRC}
              alt="KilitTaş ustalık mührü madalyonu"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <Award className="w-12 h-12 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          )}
        </div>

        <p className="mt-5 text-xs font-medium text-amber-700 dark:text-amber-400">
          {isDaily ? 'Günlük Mühür Tamamlandı' : `${MODE_META[mode].label} · ${DIFFICULTY_META[difficulty].label}`}
        </p>
        <h2
          id="victory-title"
          className="mt-1 font-display text-3xl font-semibold text-slate-900 dark:text-slate-50 tracking-tight"
        >
          Tebrikler, Usta!
        </h2>

        <div className="mt-6 grid grid-cols-2 gap-4 py-4 border-y border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Süre</p>
            <p className="mt-0.5 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
              {formatTime(elapsedSeconds)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Puan</p>
            <p className="mt-0.5 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
              {score.toLocaleString('tr-TR')}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Kırılan Mühür</p>
            <p className="mt-0.5 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {totalBridges > 0 ? `${crackedBridges}/${totalBridges}` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Seri / Hata</p>
            <p className="mt-0.5 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {currentStreak} seri · {mistakes} hata
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex-1 min-h-[48px] px-5 rounded-xl bg-[#0F4C81] hover:bg-[#0c3f6b] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
          >
            Yeni Oyun
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="flex-1 min-h-[48px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold transition-colors cursor-pointer"
          >
            Ana Menü
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  onRestart: () => void;
  onGoHome: () => void;
}

export function GameOverModal({ onRestart, onGoHome }: GameOverModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xl animate-fade-up text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-950/70 flex items-center justify-center text-rose-700 dark:text-rose-300">
          <RotateCcw className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2
          id="gameover-title"
          className="mt-4 font-display text-2xl font-semibold text-slate-900 dark:text-slate-50"
        >
          Haklarınız Doldu
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Mühür dengesi bozuldu. Yeni bir tahtayla tekrar deneyebilir veya Ayarlar’dan Zen Modu açarak limitsiz oynayabilirsiniz.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[48px] rounded-xl bg-[#0F4C81] hover:bg-[#0c3f6b] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors cursor-pointer"
          >
            Tekrar Başla
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold transition-colors cursor-pointer"
          >
            Ana Menü
          </button>
        </div>
      </div>
    </div>
  );
}

interface InfoModalProps {
  initialTab: 'rules' | 'stats' | 'settings';
  stats: PlayerStats;
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onResetStats: () => void;
  onClose: () => void;
}

export function InfoModal({
  initialTab,
  stats,
  settings,
  onUpdateSettings,
  onResetStats,
  onClose,
}: InfoModalProps) {
  const [tab, setTab] = useState<'rules' | 'stats' | 'settings'>(initialTab);
  const winRate =
    stats.totalPlayed > 0 ? Math.round((stats.totalWon / stats.totalPlayed) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="KilitTaş Bilgi ve Ayarlar"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl animate-fade-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(
              [
                ['rules', 'Kurallar'],
                ['stats', 'İstatistik'],
                ['settings', 'Ayarlar'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap min-h-[36px] ${
                  tab === id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-5 text-sm">
          {tab === 'rules' && (
            <>
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                  KilitTaş Nasıl Oynanır?
                </h3>
                <p className="mt-1.5 text-slate-600 dark:text-slate-300 leading-relaxed">
                  Her satır, sütun ve 3×3 blok 1’den 9’a kadar tüm rakamları bir kez içermelidir. KilitTaş’ı benzersiz kılan ise komşu karelerin kenarlarındaki <strong>pirinç mühür köprüleridir</strong>:
                </p>
              </div>

              <div className="space-y-3">
                {(['sum10', 'consecutive', 'parity'] as const).map((type) => {
                  const meta = BRIDGE_META[type];
                  return (
                    <div
                      key={type}
                      className="flex items-start gap-3.5 py-3 border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                    >
                      <span className="shrink-0 w-9 h-9 rounded-full border-2 border-amber-700/80 dark:border-amber-400/80 bg-amber-50 dark:bg-slate-800 text-amber-900 dark:text-amber-300 font-bold text-sm flex items-center justify-center tabular-nums">
                        {meta.symbol}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {meta.label} Mührü
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {meta.rule}. İki kare doğru tamamlandığında mühür yeşile döner ve altın puan kazandırır.
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400">
                Klavye: Ok tuşları · 1-9 rakam · N not · Z geri · H ipucu · Sil temizle.
              </div>
            </>
          )}

          {tab === 'stats' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Çözülen</p>
                  <p className="mt-0.5 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {stats.totalWon}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Başarı</p>
                  <p className="mt-0.5 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    %{winRate}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">En İyi Seri</p>
                  <p className="mt-0.5 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {stats.bestStreak}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Mühür</p>
                  <p className="mt-0.5 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {stats.totalBridgesCracked}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                  Zorluğa Göre En İyi Süreler
                </h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(['easy', 'medium', 'hard', 'master'] as Difficulty[]).map((diff) => {
                    const rec = stats.byDifficulty[diff];
                    return (
                      <div key={diff} className="flex items-center justify-between py-2.5">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {DIFFICULTY_META[diff].label}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {rec.won} / {rec.played} oyun kazanıldı
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {rec.bestSeconds !== null ? formatTime(rec.bestSeconds) : '—'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={onResetStats}
                  className="text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 cursor-pointer py-2 px-3 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                >
                  İstatistikleri Sıfırla
                </button>
              </div>
            </>
          )}

          {tab === 'settings' && (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                  Taş Rengi & Doku
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {PALETTE_OPTIONS.map((opt) => {
                    const active = settings.palette === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ palette: opt.id })}
                        className={`flex items-center justify-between min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-slate-900 dark:border-sky-400 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className={`w-3.5 h-3.5 rounded-full ${opt.swatch}`} />
                          <span className="text-xs">{opt.label}</span>
                        </span>
                        {active && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                <ToggleRow
                  label="Ses Efektleri"
                  desc="Taş dokunuşu, mühür ve tamamlanma melodileri"
                  checked={settings.soundEnabled}
                  onChange={(v) => onUpdateSettings({ soundEnabled: v })}
                  icon={
                    settings.soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-400" />
                    )
                  }
                />
                <ToggleRow
                  label="Notları Otomatik Temizle"
                  desc="Doğru rakam girildiğinde aynı satır/sütun/blok notlarını sil"
                  checked={settings.autoEraseNotes}
                  onChange={(v) => onUpdateSettings({ autoEraseNotes: v })}
                />
                <ToggleRow
                  label="Aynı Rakamları Vurgula"
                  desc="Seçili rakamla eşleşen diğer kareleri belirginleştir"
                  checked={settings.highlightSameDigits}
                  onChange={(v) => onUpdateSettings({ highlightSameDigits: v })}
                />
                <ToggleRow
                  label="Hataları Anında Göster"
                  desc="Yanlış girilen rakamları kırmızı ile işaretle"
                  checked={settings.highlightMistakes}
                  onChange={(v) => onUpdateSettings({ highlightMistakes: v })}
                />
                <ToggleRow
                  label="Zen Modu (Sınırsız Hak)"
                  desc="Hata sınırı olmadan rahat bir tempo ile çöz"
                  checked={settings.zenMode}
                  onChange={(v) => onUpdateSettings({ zenMode: v })}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  desc,
  checked,
  onChange,
  icon,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (val: boolean) => void;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      className="w-full flex items-center justify-between gap-4 py-3.5 text-left cursor-pointer"
    >
      <div className="flex items-start gap-2.5">
        {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
        <div>
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{label}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{desc}</p>
        </div>
      </div>
      <span
        className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${
          checked ? 'bg-[#0F4C81] dark:bg-sky-500' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}
