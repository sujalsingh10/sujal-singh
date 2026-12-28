import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Settings } from 'lucide-react';
import { ChessBoard } from './components/ChessBoard';
import { ChessPieceSvg } from './components/ChessPieceSvg';
import { ControlPanel } from './components/ControlPanel';
import { ProgressView } from './components/ProgressView';
import { RoundSummary } from './components/RoundSummary';
import { SettingsModal } from './components/SettingsModal';
import {
  PIECE_LABELS,
  createEmptyPieceStats,
  type AppView,
  type BoardMove,
  type DrillSettings,
  type FeedbackState,
  type GameState,
  type PieceStatsMap,
  type RoundRecord,
  type Square,
  type TargetPrompt,
} from './types';
import { formatSquare, generateNextPrompt, sameSquare } from './utils/chessDrill';
import { soundEngine } from './utils/sound';
import {
  clearHistory,
  getBestScore,
  loadHistory,
  loadSettings,
  saveRound,
  saveSettings,
} from './utils/storage';

export default function App() {
  const [view, setView] = useState<AppView>('trainer');
  const [settings, setSettings] = useState<DrillSettings>(() => loadSettings());
  const [history, setHistory] = useState<RoundRecord[]>(() => loadHistory());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [prompt, setPrompt] = useState<TargetPrompt | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState>({ kind: 'idle' });
  const [lastMove, setLastMove] = useState<BoardMove | null>(null);

  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [pieceStats, setPieceStats] = useState<PieceStatsMap>(() => createEmptyPieceStats());
  const [totalHitMs, setTotalHitMs] = useState(0);

  const [timeDisplay, setTimeDisplay] = useState<number>(() => settings.duration);
  const [wrongSquare, setWrongSquare] = useState<Square | null>(null);
  const [wrongToken, setWrongToken] = useState(0);
  const [lastHitSquare, setLastHitSquare] = useState<Square | null>(null);
  const [hitToken, setHitToken] = useState(0);

  const [lastRecord, setLastRecord] = useState<RoundRecord | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const elapsedMsRef = useRef<number>(0);
  const lastTickSecRef = useRef<number>(999);
  const lastTenthRef = useRef<number>(-1);
  const feedbackTimerRef = useRef<number | null>(null);
  const wrongClearTimerRef = useRef<number | null>(null);
  const boardColRef = useRef<HTMLDivElement | null>(null);
  const resizeDragRef = useRef<{ startX: number; startY: number; startSize: number } | null>(null);

  const statsRef = useRef({
    score: 0,
    misses: 0,
    bestStreak: 0,
    totalHitMs: 0,
    pieceStats: createEmptyPieceStats(),
  });

  useEffect(() => {
    statsRef.current = { score, misses, bestStreak, totalHitMs, pieceStats };
  }, [score, misses, bestStreak, totalHitMs, pieceStats]);

  useEffect(() => {
    saveSettings(settings);
    soundEngine.setTheme(settings.soundTheme);
  }, [settings]);

  const clearFeedbackTimers = useCallback(() => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    if (wrongClearTimerRef.current !== null) {
      window.clearTimeout(wrongClearTimerRef.current);
      wrongClearTimerRef.current = null;
    }
  }, []);

  const stopTimer = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopTimer();
      clearFeedbackTimers();
    };
  }, [stopTimer, clearFeedbackTimers]);

  const resetToIdle = useCallback(
    (nextSettings?: DrillSettings) => {
      const cfg = nextSettings ?? settings;
      stopTimer();
      clearFeedbackTimers();
      elapsedMsRef.current = 0;
      lastTickSecRef.current = 999;
      lastTenthRef.current = -1;
      setGameState('TITLE_MENU');
      setPrompt(null);
      setLastMove(null);
      setScore(0);
      setMisses(0);
      setStreak(0);
      setBestStreak(0);
      setTotalHitMs(0);
      setPieceStats(createEmptyPieceStats());
      setWrongSquare(null);
      setLastHitSquare(null);
      setLastRecord(null);
      setIsNewBest(false);
      setFeedback({ kind: 'idle' });
      setTimeDisplay(cfg.mode === 'timed' ? cfg.duration : 0);
    },
    [settings, stopTimer, clearFeedbackTimers]
  );

  const finishRound = useCallback(() => {
    stopTimer();
    clearFeedbackTimers();

    const snap = statsRef.current;
    const elapsedSec = Math.max(
      settings.mode === 'timed' ? settings.duration : elapsedMsRef.current / 1000,
      0.5
    );
    const totalAttempts = snap.score + snap.misses;
    const accuracy = totalAttempts > 0 ? Math.round((snap.score / totalAttempts) * 100) : 0;
    const avgMs = snap.score > 0 ? Math.round(snap.totalHitMs / snap.score) : 0;
    const movesPerSec = snap.score / elapsedSec;

    const prevBest = getBestScore(
      history,
      settings.duration,
      settings.pieceFilter,
      settings.drillType
    );
    const newBest =
      settings.mode === 'timed' && snap.score > 0 && snap.score > prevBest;

    const record: RoundRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      playedAt: new Date().toISOString(),
      drillType: settings.drillType,
      mode: settings.mode,
      duration: settings.mode === 'timed' ? settings.duration : null,
      pieceFilter: settings.pieceFilter,
      spawnMode: settings.spawnMode,
      inputMode: settings.inputMode,
      score: snap.score,
      misses: snap.misses,
      accuracy,
      avgMs,
      bestStreak: snap.bestStreak,
      movesPerSec,
      pieceStats: snap.pieceStats,
    };

    if (snap.score > 0 || snap.misses > 0) {
      const updated = saveRound(record);
      setHistory(updated);
    }

    setLastRecord(record);
    setIsNewBest(newBest);
    setGameState('ROUND_SUMMARY');
    setFeedback({ kind: 'done' });
    setTimeDisplay(settings.mode === 'timed' ? 0 : elapsedMsRef.current / 1000);
    if (settings.soundEnabled) soundEngine.playFinish();
  }, [stopTimer, clearFeedbackTimers, settings, history]);

  const startRound = useCallback(
    (overrideSettings?: DrillSettings) => {
      const cfg = overrideSettings ?? settings;
      if (cfg.soundEnabled) {
        soundEngine.unlock();
        soundEngine.playStart();
      }
      stopTimer();
      clearFeedbackTimers();
      elapsedMsRef.current = 0;
      lastTickSecRef.current = 999;
      lastTenthRef.current = -1;

      setView('trainer');
      setScore(0);
      setMisses(0);
      setStreak(0);
      setBestStreak(0);
      setTotalHitMs(0);
      setPieceStats(createEmptyPieceStats());
      setLastMove(null);
      setWrongSquare(null);
      setLastHitSquare(null);
      setLastRecord(null);
      setIsNewBest(false);
      setTimeDisplay(cfg.mode === 'timed' ? cfg.duration : 0);
      setFeedback({ kind: 'ready' });
      setPrompt(
        generateNextPrompt({
          drillType: cfg.drillType,
          pieceFilter: cfg.pieceFilter,
          pieceColor: cfg.pieceColor,
          allowPawnCaptures: cfg.allowPawnCaptures,
          spawnMode: cfg.spawnMode,
          previous: null,
        })
      );
      setGameState('PLAYING');
    },
    [settings, stopTimer, clearFeedbackTimers]
  );

  // Accurate requestAnimationFrame countdown
  useEffect(() => {
    if (gameState !== 'PLAYING') {
      stopTimer();
      return;
    }

    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      const dt = now - lastFrameRef.current;
      lastFrameRef.current = now;
      elapsedMsRef.current += dt;

      if (settings.mode === 'timed') {
        const remaining = Math.max(0, settings.duration - elapsedMsRef.current / 1000);
        const tenth = Math.round(remaining * 10);
        if (tenth !== lastTenthRef.current) {
          lastTenthRef.current = tenth;
          setTimeDisplay(remaining);
        }

        const secCeil = Math.ceil(remaining);
        if (secCeil <= 5 && secCeil >= 1 && secCeil < lastTickSecRef.current) {
          lastTickSecRef.current = secCeil;
          if (settings.soundEnabled) soundEngine.playTick();
        }

        if (remaining <= 0) {
          finishRound();
          return;
        }
      } else {
        const elapsedSec = elapsedMsRef.current / 1000;
        const tenth = Math.round(elapsedSec * 10);
        if (tenth !== lastTenthRef.current) {
          lastTenthRef.current = tenth;
          setTimeDisplay(elapsedSec);
        }
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => stopTimer();
  }, [gameState, settings.mode, settings.duration, settings.soundEnabled, stopTimer, finishRound]);

  const togglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'PLAYING') {
        setFeedback({ kind: 'paused' });
        return 'PAUSED';
      }
      if (prev === 'PAUSED') {
        setFeedback({ kind: 'ready' });
        setPrompt((p) => (p ? { ...p, spawnedAt: performance.now() } : p));
        return 'PLAYING';
      }
      return prev;
    });
  }, []);

  const handleAttemptMove = useCallback(
    (target: Square) => {
      if (gameState !== 'PLAYING' || !prompt) return;

      const isVision = prompt.drillType === 'vision';
      const isCorrect = isVision
        ? sameSquare(target, prompt.visionSquare)
        : sameSquare(target, prompt.to);
      const reactionMs = Math.max(40, Math.min(12000, Math.round(performance.now() - prompt.spawnedAt)));

      clearFeedbackTimers();

      if (isCorrect) {
        setScore((s) => s + 1);
        setStreak((st) => {
          const next = st + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
        setTotalHitMs((ms) => ms + reactionMs);

        if (!isVision) {
          setPieceStats((prev) => ({
            ...prev,
            [prompt.piece]: {
              hits: prev[prompt.piece].hits + 1,
              misses: prev[prompt.piece].misses,
              totalMs: prev[prompt.piece].totalMs + reactionMs,
            },
          }));
          setLastMove({ from: prompt.from, to: prompt.to });
        }

        setWrongSquare(null);
        setLastHitSquare(target);
        setHitToken((n) => n + 1);

        // Multi-step Capture Rush progression
        if (prompt.drillType === 'capture_rush' && prompt.rushTargets && prompt.rushTargets.length > 1) {
          const remainingTargets = prompt.rushTargets.slice(1);
          if (settings.soundEnabled) soundEngine.playMove(true);
          setFeedback({ kind: 'hit', label: `${3 - remainingTargets.length}/3 Captured` });
          setPrompt({
            ...prompt,
            from: prompt.to,
            to: remainingTargets[0].square,
            rushTargets: remainingTargets,
            spawnedAt: performance.now(),
          });
        }
        // Multi-step Premove Chain progression
        else if (
          prompt.drillType === 'sequence' &&
          prompt.sequencePath &&
          (prompt.sequenceStep ?? 0) + 1 < prompt.sequencePath.length
        ) {
          const nextStep = (prompt.sequenceStep ?? 0) + 1;
          if (settings.soundEnabled) soundEngine.playMove(false);
          setFeedback({ kind: 'hit', label: `Step ${nextStep}/${prompt.sequencePath.length}` });
          setPrompt({
            ...prompt,
            from: prompt.to,
            to: prompt.sequencePath[nextStep],
            sequenceStep: nextStep,
            spawnedAt: performance.now(),
          });
        }
        // Completed prompt or chain -> spawn fresh prompt
        else {
          const finishedChain = prompt.drillType === 'capture_rush' || prompt.drillType === 'sequence';
          if (settings.soundEnabled) {
            if (prompt.drillType === 'capture_rush') {
              soundEngine.playMove(true);
            } else if (prompt.drillType === 'sequence') {
              soundEngine.playChainComplete();
            } else {
              soundEngine.playMove(prompt.isCaptureHint);
            }
          }
          setFeedback({
            kind: 'hit',
            label: finishedChain ? 'Cleared!' : reactionMs < 520 ? 'Snappy!' : 'Nice!',
          });

          const nextPrompt = generateNextPrompt({
            drillType: settings.drillType,
            pieceFilter: settings.pieceFilter,
            pieceColor: settings.pieceColor,
            allowPawnCaptures: settings.allowPawnCaptures,
            spawnMode: settings.spawnMode,
            previous: prompt,
          });
          setPrompt(nextPrompt);

          // In respawn mode (or vision / new chain), clear yellow highlight when a different piece spawns
          if (
            nextPrompt.drillType === 'vision' ||
            nextPrompt.drillType === 'capture_rush' ||
            nextPrompt.drillType === 'sequence' ||
            (nextPrompt.drillType === 'target' && settings.spawnMode === 'respawn')
          ) {
            setLastMove(null);
          }
        }

        feedbackTimerRef.current = window.setTimeout(() => {
          setFeedback((f) => (f.kind === 'hit' ? { kind: 'ready' } : f));
        }, 300);
      } else {
        if (settings.soundEnabled) soundEngine.playWrong();

        setMisses((m) => m + 1);
        setStreak(0);
        if (!isVision) {
          setPieceStats((prev) => ({
            ...prev,
            [prompt.piece]: {
              hits: prev[prompt.piece].hits,
              misses: prev[prompt.piece].misses + 1,
              totalMs: prev[prompt.piece].totalMs,
            },
          }));
        }

        setWrongSquare(target);
        setWrongToken((n) => n + 1);
        setFeedback({ kind: 'wrong' });

        feedbackTimerRef.current = window.setTimeout(() => {
          setFeedback((f) => (f.kind === 'wrong' ? { kind: 'try_again' } : f));
        }, 550);

        wrongClearTimerRef.current = window.setTimeout(() => {
          setWrongSquare(null);
        }, 560);
      }
    },
    [gameState, prompt, settings, clearFeedbackTimers]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen) return;
      if (view !== 'trainer') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const ignoreKeys = new Set(['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'CapsLock']);
      if (ignoreKeys.has(e.key)) return;

      if (e.key.toLowerCase() === 'f' && gameState !== 'TITLE_MENU') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, boardFlipped: !prev.boardFlipped }));
        return;
      }

      if (gameState === 'TITLE_MENU') {
        e.preventDefault();
        startRound();
        return;
      }

      if (gameState === 'ROUND_SUMMARY') {
        if (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'r') {
          e.preventDefault();
          startRound();
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        togglePause();
        return;
      }

      if (e.key.toLowerCase() === 'r' && (gameState === 'PLAYING' || gameState === 'PAUSED')) {
        e.preventDefault();
        startRound();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, view, gameState, startRound, togglePause]);

  const handleUpdateSetting = useCallback(
    <K extends keyof DrillSettings>(key: K, value: DrillSettings[K]) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: value };
        const structuralChange =
          key === 'drillType' ||
          key === 'mode' ||
          key === 'duration' ||
          key === 'pieceFilter' ||
          key === 'spawnMode' ||
          key === 'allowPawnCaptures';

        if (structuralChange && gameState !== 'TITLE_MENU') {
          window.setTimeout(() => resetToIdle(next), 0);
        } else if (key === 'duration' && gameState === 'TITLE_MENU' && next.mode === 'timed') {
          setTimeDisplay(value as number);
        } else if (key === 'mode' && gameState === 'TITLE_MENU') {
          setTimeDisplay(value === 'timed' ? next.duration : 0);
        } else if (key === 'pieceColor' && prompt) {
          const opp = value === 'w' ? 'b' : 'w';
          setPrompt({
            ...prompt,
            color: value as DrillSettings['pieceColor'],
            rushTargets: prompt.rushTargets?.map((t) => ({ ...t, color: opp })),
          });
        }

        return next;
      });
    },
    [gameState, prompt, resetToIdle]
  );

  const handleClearHistory = useCallback(() => {
    clearHistory();
    setHistory([]);
  }, []);

  const handleStartRequest = useCallback(() => {
    startRound();
  }, [startRound]);

  const handleOpenSettings = useCallback(() => {
    setSettingsOpen(true);
  }, []);

  const handleResizePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const col = boardColRef.current;
      const currentWidth = col ? col.getBoundingClientRect().width : settings.boardSize;
      resizeDragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startSize: currentWidth,
      };
      document.body.style.cursor = 'nwse-resize';

      const onMove = (ev: PointerEvent) => {
        const drag = resizeDragRef.current;
        if (!drag || !boardColRef.current) return;
        const dx = ev.clientX - drag.startX;
        const dy = ev.clientY - drag.startY;
        const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
        const maxAllowed = Math.min(820, window.innerWidth - 48);
        const clamped = Math.round(Math.max(360, Math.min(maxAllowed, drag.startSize + delta)));
        boardColRef.current.style.maxWidth = `${clamped}px`;
      };

      const onUp = () => {
        const drag = resizeDragRef.current;
        resizeDragRef.current = null;
        document.body.style.cursor = '';
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (drag && boardColRef.current) {
          const finalSize = Math.round(boardColRef.current.getBoundingClientRect().width);
          setSettings((prev) => ({
            ...prev,
            boardSize: Math.max(360, Math.min(820, finalSize)),
          }));
        }
      };

      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp);
    },
    [settings.boardSize]
  );

  const handleResizeReset = useCallback(() => {
    if (boardColRef.current) {
      boardColRef.current.style.maxWidth = '590px';
    }
    setSettings((prev) => ({ ...prev, boardSize: 590 }));
  }, []);

  const bestScore = useMemo(
    () => getBestScore(history, settings.duration, settings.pieceFilter, settings.drillType),
    [history, settings.duration, settings.pieceFilter, settings.drillType]
  );

  const totalAttempts = score + misses;
  const accuracy = totalAttempts > 0 ? Math.round((score / totalAttempts) * 100) : 100;
  const avgMs = score > 0 ? Math.round(totalHitMs / score) : 0;

  const formattedTimer =
    gameState === 'TITLE_MENU' && settings.mode === 'timed'
      ? `${settings.duration}`
      : timeDisplay.toFixed(1);

  const isLowTime = settings.mode === 'timed' && gameState === 'PLAYING' && timeDisplay <= 5;

  const banner = useMemo(() => {
    switch (feedback.kind) {
      case 'idle':
        return {
          text: 'Press any key to start',
          bg: '#0c4e82',
          border: '#5fa0d6',
          clickable: true,
          emphasis: false,
        };
      case 'hit':
        return {
          text: feedback.label,
          bg: '#1c6b3b',
          border: '#6ee7a0',
          clickable: false,
          emphasis: false,
        };
      case 'wrong':
        return {
          text: 'Wrong',
          bg: '#b91c1c',
          border: '#fca5a5',
          clickable: false,
          emphasis: false,
        };
      case 'try_again':
        return {
          text: 'Try again',
          bg: '#c77c02',
          border: '#fde68a',
          clickable: false,
          emphasis: false,
        };
      case 'paused':
        return {
          text: 'Paused',
          bg: '#3f3d37',
          border: '#a8a298',
          clickable: true,
          emphasis: false,
        };
      case 'done':
        return {
          text: "Time's up!",
          bg: '#0c4e82',
          border: '#7cc4fa',
          clickable: true,
          emphasis: false,
        };
      default: {
        if (!prompt) {
          return {
            text: 'Move piece',
            bg: '#24221d',
            border: '#444038',
            clickable: false,
            emphasis: false,
          };
        }
        if (prompt.drillType === 'vision' && prompt.visionSquare) {
          return {
            text: `Find ${formatSquare(prompt.visionSquare)}`,
            bg: '#1e3a5f',
            border: '#60a5fa',
            clickable: false,
            emphasis: true,
          };
        }
        if (prompt.drillType === 'capture_rush') {
          return {
            text: `Capture ${formatSquare(prompt.to)}`,
            bg: '#24221d',
            border: '#555046',
            clickable: false,
            emphasis: false,
          };
        }
        if (prompt.drillType === 'sequence' && prompt.sequencePath) {
          const step = (prompt.sequenceStep ?? 0) + 1;
          return {
            text: `${PIECE_LABELS[prompt.piece]} ${step}/${prompt.sequencePath.length} → ${formatSquare(prompt.to)}`,
            bg: '#24221d',
            border: '#555046',
            clickable: false,
            emphasis: false,
          };
        }
        return {
          text: `${PIECE_LABELS[prompt.piece]} → ${formatSquare(prompt.to)}`,
          bg: '#24221d',
          border: '#4e493e',
          clickable: false,
          emphasis: false,
        };
      }
    }
  }, [feedback, prompt]);

  return (
    <div className="min-h-screen flex flex-col bg-[#161512] text-[#f3f1ec]">
      {/* Clean 3-zone Top Bar */}
      <header className="w-full border-b border-white/8">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#trainer"
            onClick={(e) => {
              e.preventDefault();
              setView('trainer');
            }}
            className="font-display text-xl font-bold tracking-tight text-[#f3f1ec] whitespace-nowrap shrink-0"
          >
            SquareSprint
          </a>

          <nav className="flex items-center gap-6 text-sm font-medium">
            <button
              onClick={() => setView('trainer')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                view === 'trainer'
                  ? 'border-[#5a9bd5] text-[#f3f1ec]'
                  : 'border-transparent text-[#9e978b] hover:text-[#e6e2da]'
              }`}
            >
              Trainer
            </button>
            <button
              onClick={() => setView('progress')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                view === 'progress'
                  ? 'border-[#5a9bd5] text-[#f3f1ec]'
                  : 'border-transparent text-[#9e978b] hover:text-[#e6e2da]'
              }`}
            >
              Progress
            </button>
          </nav>

          <button
            onClick={() => startRound()}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1e6091] hover:bg-[#2472ad] transition-colors rounded-md whitespace-nowrap shrink-0"
          >
            {gameState === 'PLAYING' ? 'Restart' : 'New Round'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {view === 'progress' ? (
          <ProgressView
            history={history}
            onClearHistory={handleClearHistory}
            onStartTraining={() => setView('trainer')}
          />
        ) : (
          <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-8 lg:gap-11">
            {/* Primary Board Column */}
            <div
              ref={boardColRef}
              className="relative w-full flex flex-col gap-3 shrink-0"
              style={{ maxWidth: `${settings.boardSize || 590}px` }}
            >
              {/* 3-slot HUD matching original screenshot */}
              <div className="grid grid-cols-[minmax(76px,auto)_1fr_minmax(60px,auto)] items-center gap-3 sm:gap-4 min-h-[60px]">
                <div
                  className={`font-mono text-4xl sm:text-[46px] font-semibold leading-none tabular-nums text-left transition-colors ${
                    isLowTime ? 'text-[#f87171]' : 'text-[#f3f1ec]'
                  }`}
                  aria-live="off"
                >
                  {formattedTimer}
                </div>

                {banner.clickable ? (
                  <button
                    onClick={() => {
                      if (gameState === 'PAUSED') togglePause();
                      else startRound();
                    }}
                    className="h-12 sm:h-14 px-4 flex items-center justify-center rounded-[4px] text-base sm:text-xl font-medium text-white transition-colors duration-150 hover:brightness-110 active:scale-[0.99] whitespace-nowrap truncate"
                    style={{
                      backgroundColor: banner.bg,
                      border: `1px solid ${banner.border}`,
                    }}
                  >
                    {banner.text}
                  </button>
                ) : (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`h-12 sm:h-14 px-4 flex items-center justify-center gap-2 rounded-[4px] text-white transition-colors duration-150 whitespace-nowrap truncate ${
                      banner.emphasis
                        ? 'font-mono text-2xl sm:text-3xl font-bold tracking-wide'
                        : 'text-base sm:text-xl font-medium'
                    }`}
                    style={{
                      backgroundColor: banner.bg,
                      border: `1px solid ${banner.border}`,
                    }}
                  >
                    {feedback.kind === 'ready' &&
                    prompt &&
                    prompt.drillType !== 'vision' &&
                    settings.notationMode === 'figurine' ? (
                      <>
                        <div className="w-7 h-7 shrink-0">
                          <ChessPieceSvg
                            piece={prompt.piece}
                            color={prompt.color}
                            pieceStyle={settings.pieceStyle}
                            className="w-full h-full"
                          />
                        </div>
                        <span className="font-mono font-semibold">
                          {prompt.drillType === 'sequence' && prompt.sequencePath
                            ? `${(prompt.sequenceStep ?? 0) + 1}/${prompt.sequencePath.length} → ${formatSquare(prompt.to)}`
                            : `→ ${formatSquare(prompt.to)}`}
                        </span>
                      </>
                    ) : (
                      banner.text
                    )}
                  </div>
                )}

                <div
                  className="font-mono text-4xl sm:text-[46px] font-semibold leading-none tabular-nums text-right text-[#f3f1ec]"
                  aria-live="off"
                >
                  {score}
                </div>
              </div>

              {/* Board or Round Summary + Chess.com gear icon at board corner */}
              {gameState === 'ROUND_SUMMARY' && lastRecord ? (
                <RoundSummary
                  record={lastRecord}
                  isNewBest={isNewBest}
                  onPlayAgain={() => startRound()}
                  onViewProgress={() => setView('progress')}
                />
              ) : (
                <div className="relative">
                  <button
                    onClick={() => setSettingsOpen(true)}
                    title="Board & Sound Settings"
                    aria-label="Open board settings"
                    className="hidden sm:flex items-center justify-center w-7 h-7 rounded text-[#8c877d] hover:text-white hover:bg-white/10 transition-colors absolute -top-0 -right-9"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <ChessBoard
                    prompt={prompt}
                    gameState={gameState}
                    boardThemeId={settings.boardTheme}
                    pieceStyle={settings.pieceStyle}
                    inputMode={settings.inputMode}
                    boardFlipped={settings.boardFlipped}
                    coordinateMode={settings.coordinateMode}
                    showLegalHints={settings.showLegalHints}
                    allowPawnCaptures={settings.allowPawnCaptures}
                    lastMove={lastMove}
                    wrongSquare={wrongSquare}
                    wrongToken={wrongToken}
                    lastHitSquare={lastHitSquare}
                    hitToken={hitToken}
                    onAttemptMove={handleAttemptMove}
                    onStartRequest={handleStartRequest}
                  />
                  {/* Chess.com bottom-right diagonal resize handle */}
                  <button
                    type="button"
                    onPointerDown={handleResizePointerDown}
                    onDoubleClick={handleResizeReset}
                    title="Drag to resize board (double-click to reset)"
                    aria-label="Resize chessboard"
                    className="hidden sm:flex items-end justify-end w-6 h-6 p-0.5 absolute -bottom-1.5 -right-6 cursor-nwse-resize text-[#7e786e] hover:text-[#e6e2da] transition-colors touch-none select-none"
                  >
                    <svg viewBox="0 0 12 12" className="w-3.5 h-3.5" aria-hidden="true">
                      <path
                        d="M 11,3 L 3,11 M 11,7 L 7,11"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </div>

            {/* Right Control Panel */}
            <ControlPanel
              settings={settings}
              onUpdate={handleUpdateSetting}
              onOpenSettings={handleOpenSettings}
              bestScore={bestScore}
              accuracy={accuracy}
              avgMs={avgMs}
              streak={streak}
              misses={misses}
              isPlaying={gameState === 'PLAYING' || gameState === 'PAUSED'}
              onPauseToggle={togglePause}
              onFinishEndless={finishRound}
            />
          </div>
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={(next) => {
          setSettings(next);
          soundEngine.setTheme(next.soundTheme);
        }}
      />
    </div>
  );
}
