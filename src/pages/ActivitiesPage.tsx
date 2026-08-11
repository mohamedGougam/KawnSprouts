import { useState } from 'react';
import { waterYourKawniee, myKawniee } from '../config/terminology';
import { AnimatePresence, motion } from 'framer-motion';
import { useGameStore } from '../app/store/gameStore';
import { QUIET_TIME_MESSAGES } from '../config/gameConfig';
import { playActivitySound, unlockAudio, type ActivitySoundId } from '../services/audioService';

export function ActivitiesPage() {
  const waterSprout = useGameStore((s) => s.waterSprout);
  const feedBirds = useGameStore((s) => s.feedBirds);
  const quietTime = useGameStore((s) => s.quietTime);
  const completeGardenSong = useGameStore((s) => s.completeGardenSong);
  const sprout = useGameStore((s) => s.sprout);
  const missions = useGameStore((s) => s.missions);
  const claimMissionReward = useGameStore((s) => s.claimMissionReward);
  const streak = useGameStore((s) => s.streak);
  const applyWarmWelcomeStreak = useGameStore((s) => s.applyWarmWelcomeStreak);
  const soundEnabled = useGameStore((s) => s.settings.soundEffectsEnabled);

  const [quietActive, setQuietActive] = useState(false);
  const [quietMessage, setQuietMessage] = useState('');
  const [songStep, setSongStep] = useState(0);
  const [songActive, setSongActive] = useState(false);
  const [birdsActive, setBirdsActive] = useState(false);
  const [waterAnim, setWaterAnim] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [burst, setBurst] = useState<{ id: number; kind: ActivitySoundId } | null>(null);

  const songSequence = [0, 2, 1, 3];

  const playFx = (kind: ActivitySoundId) => {
    unlockAudio();
    playActivitySound(kind, soundEnabled);
    setBurst({ id: Date.now(), kind });
    window.setTimeout(() => setBurst(null), 900);
  };

  const handleWater = () => {
    playFx('water');
    setWaterAnim(true);
    const result = waterSprout();
    setFeedback(result.message ?? (result.success ? 'Splish splash!' : ''));
    setTimeout(() => setWaterAnim(false), 2000);
  };

  const handleBirds = () => {
    playFx('feed');
    setBirdsActive(true);
    const result = feedBirds();
    setFeedback(result.message ?? (result.success ? 'Birds are happy!' : ''));
    setTimeout(() => setBirdsActive(false), 3000);
  };

  const handleQuiet = () => {
    playFx('quiet');
    const result = quietTime();
    if (result.success) {
      setQuietActive(true);
      setQuietMessage(result.message ?? QUIET_TIME_MESSAGES[0]);
      setTimeout(() => setQuietActive(false), 4000);
    } else {
      setFeedback(result.message ?? '');
    }
  };

  const handleSongTap = (note: number) => {
    playActivitySound('tap', soundEnabled);
    if (!songActive) setSongActive(true);
    if (songSequence[songStep] === note) {
      const next = songStep + 1;
      if (next >= songSequence.length) {
        playFx('song');
        completeGardenSong();
        setFeedback('Beautiful melody!');
        setSongStep(0);
        setSongActive(false);
      } else {
        setSongStep(next);
      }
    } else {
      setSongStep(0);
      setFeedback('Try again — tap the flowers in order!');
    }
  };

  return (
    <div className={`relative p-4 ${quietActive ? 'opacity-80' : ''}`}>
      <h1 className="mb-2 text-xl font-bold text-gray-800">{myKawniee()}</h1>
      <p className="mb-6 text-sm text-gray-600">Gentle ways to care for {sprout.name}</p>

      <section className="mb-6 space-y-3">
        <ActivityCard
          title={waterYourKawniee()}
          actionLabel="Water"
          accent="sky"
          onAction={handleWater}
        >
          {waterAnim && (
            <div className="mt-3 flex justify-center gap-2 overflow-hidden">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="text-2xl"
                  initial={{ y: -8, opacity: 0, scale: 0.6 }}
                  animate={{ y: [0, 18, 28], opacity: [1, 1, 0], scale: [0.8, 1.1, 0.9] }}
                  transition={{ duration: 1.1, delay: i * 0.12, ease: 'easeIn' }}
                >
                  💧
                </motion.span>
              ))}
            </div>
          )}
        </ActivityCard>

        <ActivityCard title="Feed the birds" actionLabel="Feed" accent="amber" onAction={handleBirds}>
          {birdsActive && (
            <div className="mt-3 flex justify-center gap-3 text-2xl">
              {['🐦', '🐤', '🐦'].map((b, i) => (
                <motion.span
                  key={i}
                  initial={{ y: 6, opacity: 0 }}
                  animate={{ x: [0, 14, -8, 0], y: [0, -6, 0], opacity: 1 }}
                  transition={{ duration: 1.4, delay: i * 0.2, repeat: 1 }}
                >
                  {b}
                </motion.span>
              ))}
            </div>
          )}
        </ActivityCard>

        <ActivityCard title={`Sit with ${sprout.name}`} actionLabel="Sit" accent="lavender" onAction={handleQuiet}>
          {quietActive && (
            <motion.p
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 text-center text-sm italic text-gray-600"
            >
              {quietMessage}
            </motion.p>
          )}
        </ActivityCard>

        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <h3 className="mb-2 font-semibold">Garden song</h3>
          <p className="mb-3 text-xs text-gray-500">Tap the flowers in sequence</p>
          <div className="flex justify-center gap-3">
            {['🌸', '🌼', '🌷', '🌻'].map((f, i) => (
              <motion.button
                key={i}
                type="button"
                whileTap={{ scale: 0.86, rotate: [-6, 6, 0] }}
                onClick={() => handleSongTap(i)}
                className={`focus-ring text-3xl transition ${
                  songActive && songSequence[songStep] === i
                    ? 'scale-110 rounded-full ring-2 ring-mint-400'
                    : ''
                }`}
                aria-label={`Flower note ${i + 1}`}
              >
                {f}
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {feedback && (
        <motion.p
          key={feedback}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 text-center text-sm text-gray-600"
          role="status"
        >
          {feedback}
        </motion.p>
      )}

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold">Little things to enjoy today</h2>
        {streak.warmWelcomeAvailable && (
          <button
            type="button"
            onClick={applyWarmWelcomeStreak}
            className="focus-ring mb-3 w-full rounded-xl bg-peach-100 p-3 text-sm text-peach-400"
          >
            Warm Welcome — Your garden kept your place warm. Your caring streak continues.
          </button>
        )}
        <ul className="space-y-3">
          {missions.missions.map((m) => (
            <li key={m.id} className="rounded-xl bg-gray-50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">{m.description}</span>
                <span className="text-xs text-gray-400">
                  {m.progress}/{m.targetCount}
                </span>
              </div>
              {m.completed && !m.claimed && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => {
                    playActivitySound('claim', soundEnabled);
                    claimMissionReward(m.id);
                  }}
                  className="focus-ring mt-2 rounded-full bg-mint-400 px-4 py-1 text-xs font-semibold text-white shadow-sm"
                >
                  Claim {m.reward.label}
                </motion.button>
              )}
              {m.claimed && <span className="mt-1 block text-xs text-mint-500">Claimed ✓</span>}
            </li>
          ))}
        </ul>
      </section>

      <AnimatePresence>
        {burst && <FxBurst key={burst.id} kind={burst.kind} />}
      </AnimatePresence>
    </div>
  );
}

const ACCENT: Record<string, string> = {
  sky: 'bg-sky-400 text-white shadow-sky-200',
  amber: 'bg-amber-400 text-amber-950 shadow-amber-200',
  lavender: 'bg-violet-300 text-violet-950 shadow-violet-200',
  mint: 'bg-mint-400 text-white shadow-mint-200',
};

function ActivityCard({
  title,
  actionLabel,
  accent = 'mint',
  onAction,
  children,
}: {
  title: string;
  actionLabel: string;
  accent?: keyof typeof ACCENT;
  onAction: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-gray-800">{title}</h3>
        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.88, y: 1 }}
          transition={{ type: 'spring', stiffness: 520, damping: 18 }}
          onClick={onAction}
          className={`focus-ring relative overflow-hidden rounded-full px-5 py-2 text-sm font-bold shadow-md ${ACCENT[accent] ?? ACCENT.mint}`}
        >
          <motion.span
            className="pointer-events-none absolute inset-0 bg-white/35"
            initial={false}
            whileTap={{ opacity: [0, 0.55, 0], scale: [0.4, 1.4] }}
            transition={{ duration: 0.35 }}
          />
          <span className="relative z-10">{actionLabel}</span>
        </motion.button>
      </div>
      {children}
    </div>
  );
}

function FxBurst({ kind }: { kind: ActivitySoundId }) {
  const glyphs =
    kind === 'water'
      ? ['💧', '✨', '💧', '🫧', '✨']
      : kind === 'feed'
        ? ['🌾', '✨', '🐦', '💛', '✨']
        : kind === 'quiet'
          ? ['💤', '✨', '🌙', '✨']
          : kind === 'song'
            ? ['🎵', '🌸', '✨', '🎶']
            : ['✨', '💛', '✨'];

  return (
    <div className="pointer-events-none absolute inset-x-0 top-24 z-20 flex justify-center">
      <div className="relative h-16 w-40">
        {glyphs.map((g, i) => (
          <motion.span
            key={`${g}-${i}`}
            className="absolute left-1/2 top-1/2 text-xl"
            initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
            animate={{
              opacity: [0, 1, 0],
              x: (i - glyphs.length / 2) * 22,
              y: -18 - (i % 3) * 14,
              scale: [0.5, 1.15, 0.8],
              rotate: [-12, 8, 0],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, delay: i * 0.04, ease: 'easeOut' }}
          >
            {g}
          </motion.span>
        ))}
      </div>
    </div>
  );
}
