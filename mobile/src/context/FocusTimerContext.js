import React, {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  scheduleFocusTimerNotification,
  cancelScheduledNotification,
} from '../utils/notifications';

const TIMER_STATE_KEY = 'classly_focus_timer_state';
const DAILY_SUMMARY_KEY = 'classly_focus_daily_summary';

export const FOCUS_MODES = {
  focus: {
    key: 'focus',
    label: 'Focus',
    minutes: 25,
    durationMs: 25 * 60 * 1000,
    message: "Stay focused. You've got this.",
    completionTitle: 'Focus Session Completed',
    completionMessage: 'Great work! Your 25-minute study session is complete.',
  },
  shortBreak: {
    key: 'shortBreak',
    label: 'Short Break',
    minutes: 5,
    durationMs: 5 * 60 * 1000,
    message: 'Take a breath and recharge.',
    completionTitle: 'Short Break Finished',
    completionMessage: 'Your 5-minute break is up. Ready for another round?',
  },
  longBreak: {
    key: 'longBreak',
    label: 'Long Break',
    minutes: 15,
    durationMs: 15 * 60 * 1000,
    message: "You've earned a longer rest.",
    completionTitle: 'Long Break Finished',
    completionMessage: 'Your 15-minute break is complete. Welcome back!',
  },
};

export const MODE_LIST = [
  FOCUS_MODES.focus,
  FOCUS_MODES.shortBreak,
  FOCUS_MODES.longBreak,
];

const getLocalDateKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const createEmptySummary = (dateKey = getLocalDateKey()) => ({
  dateKey,
  completedSessions: 0,
  totalFocusMinutes: 0,
});

export const FocusTimerContext = createContext({
  mode: 'focus',
  status: 'Ready',
  remainingMs: FOCUS_MODES.focus.durationMs,
  totalDurationMs: FOCUS_MODES.focus.durationMs,
  dailySummary: createEmptySummary(),
  completionNotice: null,
  selectMode: async () => false,
  startOrResume: async () => {},
  pause: async () => {},
  reset: async () => {},
  dismissCompletionNotice: () => {},
});

export const FocusTimerProvider = ({ children }) => {
  const [mode, setMode] = useState('focus');
  const [status, setStatus] = useState('Ready');
  const [remainingMs, setRemainingMs] = useState(FOCUS_MODES.focus.durationMs);
  const [endTimeMs, setEndTimeMs] = useState(null);
  const [dailySummary, setDailySummary] = useState(() => createEmptySummary());
  const [completionNotice, setCompletionNotice] = useState(null);

  const notificationIdRef = useRef(null);
  const completionHandledRef = useRef(false);
  const hydratedRef = useRef(false);

  const saveTimerState = useCallback(async (nextState) => {
    try {
      await AsyncStorage.setItem(TIMER_STATE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore local persistence errors
    }
  }, []);

  const saveDailySummary = useCallback(async (summary) => {
    try {
      await AsyncStorage.setItem(DAILY_SUMMARY_KEY, JSON.stringify(summary));
    } catch {
      // Ignore local persistence errors
    }
  }, []);

  const ensureCurrentDaySummary = useCallback(async () => {
    const today = getLocalDateKey();
    setDailySummary((prev) => {
      if (prev.dateKey === today) return prev;
      const fresh = createEmptySummary(today);
      saveDailySummary(fresh);
      return fresh;
    });
  }, [saveDailySummary]);

  const completeSession = useCallback(
    async (completedMode) => {
      if (completionHandledRef.current) return;
      completionHandledRef.current = true;

      const scheduledId = notificationIdRef.current;
      notificationIdRef.current = null;
      await cancelScheduledNotification(scheduledId);

      setStatus('Completed');
      setRemainingMs(0);
      setEndTimeMs(null);

      const modeConfig = FOCUS_MODES[completedMode] || FOCUS_MODES.focus;
      setCompletionNotice({
        title: modeConfig.completionTitle,
        message: modeConfig.completionMessage,
        mode: completedMode,
      });

      await saveTimerState({
        mode: completedMode,
        status: 'Completed',
        remainingMs: 0,
        endTimeMs: null,
        notificationId: null,
      });

      if (completedMode === 'focus') {
        const today = getLocalDateKey();
        setDailySummary((prev) => {
          const base = prev.dateKey === today ? prev : createEmptySummary(today);
          const updated = {
            dateKey: today,
            completedSessions: base.completedSessions + 1,
            totalFocusMinutes: base.totalFocusMinutes + FOCUS_MODES.focus.minutes,
          };
          saveDailySummary(updated);
          return updated;
        });
      }
    },
    [saveDailySummary, saveTimerState]
  );

  // Hydrate timer and daily summary when the app launches
  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      try {
        const [rawTimer, rawSummary] = await Promise.all([
          AsyncStorage.getItem(TIMER_STATE_KEY),
          AsyncStorage.getItem(DAILY_SUMMARY_KEY),
        ]);

        if (!mounted) return;

        const today = getLocalDateKey();
        let nextSummary = createEmptySummary(today);
        if (rawSummary) {
          const parsedSummary = JSON.parse(rawSummary);
          if (parsedSummary?.dateKey === today) {
            nextSummary = {
              dateKey: today,
              completedSessions: Number(parsedSummary.completedSessions) || 0,
              totalFocusMinutes: Number(parsedSummary.totalFocusMinutes) || 0,
            };
          } else {
            await saveDailySummary(nextSummary);
          }
        }
        setDailySummary(nextSummary);

        if (rawTimer) {
          const saved = JSON.parse(rawTimer);
          const savedMode = FOCUS_MODES[saved?.mode] ? saved.mode : 'focus';
          const defaultDuration = FOCUS_MODES[savedMode].durationMs;
          notificationIdRef.current = saved?.notificationId || null;
          setMode(savedMode);

          if (saved?.status === 'Running' && typeof saved?.endTimeMs === 'number') {
            const left = saved.endTimeMs - Date.now();
            if (left <= 0) {
              completionHandledRef.current = false;
              await completeSession(savedMode);
            } else {
              completionHandledRef.current = false;
              setStatus('Running');
              setEndTimeMs(saved.endTimeMs);
              setRemainingMs(left);
            }
          } else if (saved?.status === 'Paused' && typeof saved?.remainingMs === 'number') {
            setStatus('Paused');
            setRemainingMs(Math.max(0, Math.min(defaultDuration, saved.remainingMs)));
            setEndTimeMs(null);
          } else if (saved?.status === 'Completed') {
            setStatus('Completed');
            setRemainingMs(0);
            setEndTimeMs(null);
          } else {
            setStatus('Ready');
            setRemainingMs(defaultDuration);
            setEndTimeMs(null);
          }
        }
      } catch {
        // Fallback safely to default Ready state
      } finally {
        hydratedRef.current = true;
      }
    };

    hydrate();
    return () => {
      mounted = false;
    };
  }, [completeSession, saveDailySummary]);

  // Timestamp-based countdown tick while running
  useEffect(() => {
    if (status !== 'Running' || !endTimeMs) return undefined;

    const syncRemaining = () => {
      const left = endTimeMs - Date.now();
      if (left <= 0) {
        completeSession(mode);
      } else {
        setRemainingMs(left);
      }
    };

    syncRemaining();
    const intervalId = setInterval(syncRemaining, 250);
    return () => clearInterval(intervalId);
  }, [status, endTimeMs, mode, completeSession]);

  // Recalculate accurately when app returns from background or device unlock
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState !== 'active') return;
      ensureCurrentDaySummary();

      if (status === 'Running' && endTimeMs) {
        const left = endTimeMs - Date.now();
        if (left <= 0) {
          completeSession(mode);
        } else {
          setRemainingMs(left);
        }
      }
    });

    return () => subscription.remove();
  }, [status, endTimeMs, mode, completeSession, ensureCurrentDaySummary]);

  const startOrResume = useCallback(async () => {
    const baseRemaining =
      status === 'Completed' || remainingMs <= 0
        ? FOCUS_MODES[mode].durationMs
        : remainingMs;

    const targetEndTime = Date.now() + baseRemaining;
    completionHandledRef.current = false;

    if (notificationIdRef.current) {
      await cancelScheduledNotification(notificationIdRef.current);
      notificationIdRef.current = null;
    }

    setCompletionNotice(null);
    setRemainingMs(baseRemaining);
    setEndTimeMs(targetEndTime);
    setStatus('Running');

    const scheduledId = await scheduleFocusTimerNotification({
      mode,
      endTimeMs: targetEndTime,
    });
    notificationIdRef.current = scheduledId;

    await saveTimerState({
      mode,
      status: 'Running',
      remainingMs: baseRemaining,
      endTimeMs: targetEndTime,
      notificationId: scheduledId,
    });
  }, [mode, remainingMs, saveTimerState, status]);

  const pause = useCallback(async () => {
    if (status !== 'Running' || !endTimeMs) return;

    const left = Math.max(0, endTimeMs - Date.now());
    const scheduledId = notificationIdRef.current;
    notificationIdRef.current = null;
    await cancelScheduledNotification(scheduledId);

    setStatus('Paused');
    setEndTimeMs(null);
    setRemainingMs(left);

    await saveTimerState({
      mode,
      status: 'Paused',
      remainingMs: left,
      endTimeMs: null,
      notificationId: null,
    });
  }, [endTimeMs, mode, saveTimerState, status]);

  const reset = useCallback(async () => {
    const scheduledId = notificationIdRef.current;
    notificationIdRef.current = null;
    await cancelScheduledNotification(scheduledId);

    completionHandledRef.current = false;
    const defaultDuration = FOCUS_MODES[mode].durationMs;

    setCompletionNotice(null);
    setStatus('Ready');
    setEndTimeMs(null);
    setRemainingMs(defaultDuration);

    await saveTimerState({
      mode,
      status: 'Ready',
      remainingMs: defaultDuration,
      endTimeMs: null,
      notificationId: null,
    });
  }, [mode, saveTimerState]);

  const selectMode = useCallback(
    async (nextMode) => {
      if (!FOCUS_MODES[nextMode]) return false;
      if (status === 'Running') {
        return false;
      }

      const scheduledId = notificationIdRef.current;
      notificationIdRef.current = null;
      await cancelScheduledNotification(scheduledId);

      completionHandledRef.current = false;
      const defaultDuration = FOCUS_MODES[nextMode].durationMs;

      setCompletionNotice(null);
      setMode(nextMode);
      setStatus('Ready');
      setEndTimeMs(null);
      setRemainingMs(defaultDuration);

      await saveTimerState({
        mode: nextMode,
        status: 'Ready',
        remainingMs: defaultDuration,
        endTimeMs: null,
        notificationId: null,
      });

      return true;
    },
    [saveTimerState, status]
  );

  const dismissCompletionNotice = useCallback(() => {
    setCompletionNotice(null);
  }, []);

  return (
    <FocusTimerContext.Provider
      value={{
        mode,
        status,
        remainingMs,
        totalDurationMs: FOCUS_MODES[mode].durationMs,
        dailySummary,
        completionNotice,
        selectMode,
        startOrResume,
        pause,
        reset,
        dismissCompletionNotice,
      }}
    >
      {children}
    </FocusTimerContext.Provider>
  );
};

