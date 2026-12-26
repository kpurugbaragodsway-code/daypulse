(function () {
  'use strict';

  const STORAGE_KEY = 'daypulse_pwa_state_v1';
  const RING_CIRCUMFERENCE = 2 * Math.PI * 23; // 144.51
  const ORIGINAL_TITLE = document.title;

  const QUOTES = [
    { text: 'Small promises kept daily turn ordinary days into remarkable lives.', author: 'DayPulse Focus' },
    { text: 'Discipline is choosing between what you want now and what you want most.', author: 'Abraham Lincoln' },
    { text: 'You do not have to see the whole staircase, just take the first step.', author: 'Martin Luther King Jr.' },
    { text: 'Action is the foundational key to all success.', author: 'Pablo Picasso' },
    { text: 'Energy follows focus. Guard your next thirty minutes like treasure.', author: 'DayPulse Focus' },
    { text: 'Done is infinitely better than perfect sitting in tomorrow.', author: 'DayPulse Focus' },
    { text: 'Success is the sum of small efforts, repeated day in and day out.', author: 'Robert Collier' },
    { text: 'A five-minute start beats a five-hour plan.', author: 'DayPulse Focus' },
    { text: 'Future you will be deeply grateful for what you finish today.', author: 'DayPulse Focus' },
    { text: 'Consistency builds trust with yourself—one checked box at a time.', author: 'DayPulse Focus' }
  ];

  const LEVEL_MOTIVATION = {
    1: [
      'Start with just 2 minutes — momentum handles the rest.',
      'Show up lightly. Even partial progress keeps the streak alive.',
      'Right on cue! Knock this out while your mind is fresh.'
    ],
    2: [
      'Still waiting for you — one focused push clears it off your mind.',
      'You snoozed this earlier. Give it 10 honest minutes right now.',
      'Procrastination grows heavier each hour. Finishing feels lighter.'
    ],
    3: [
      'Final accountability nudge: decide now — complete it or intentionally skip it.',
      'This task matters to you. Close distractions and make the first move.',
      'No more drifting — take ownership of your day right this second.'
    ]
  };

  const PRIORITY_META = {
    high: { label: 'High', cls: 'tone-danger' },
    normal: { label: 'Normal', cls: 'tone-primary' },
    low: { label: 'Low', cls: 'tone-muted' }
  };

  const ICONS = {
    soundOn: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>',
    soundOff: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>',
    pause: '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>',
    play: '<polygon points="5 3 19 12 5 21 5 3"></polygon>'
  };

  // Helpers
  function pad2(n) { return String(n).padStart(2, '0'); }

  function todayKey(d = new Date()) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function timeOffsetHHMM(offsetMinutes) {
    const d = new Date(Date.now() + offsetMinutes * 60000);
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function parseHHMMToday(hhmm) {
    const [h, m] = (hhmm || '09:00').split(':').map(Number);
    const d = new Date();
    d.setHours(Number.isFinite(h) ? h : 9, Number.isFinite(m) ? m : 0, 0, 0);
    return d.getTime();
  }

  function formatDisplayTime(hhmm) {
    if (!hhmm) return '--:--';
    const [h, m] = hhmm.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    return `${h % 12 || 12}:${pad2(m)} ${ampm}`;
  }

  function formatTimestamp(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const h = d.getHours();
    return `${h % 12 || 12}:${pad2(d.getMinutes())} ${h >= 12 ? 'PM' : 'AM'}`;
  }

  function formatDurationShort(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    if (totalSec < 60) return `${totalSec}s`;
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}h ${pad2(m)}m`;
    if (m >= 10) return `${m}m`;
    return `${m}m ${pad2(s)}s`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid() {
    return 't_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function createSampleTasks() {
    const now = Date.now();
    return [
      {
        id: uid(),
        title: 'Hydrate & morning stretch',
        note: 'Sets calm energy before checking any screens.',
        time: timeOffsetHHMM(-95),
        priority: 'high',
        repeat: 'daily',
        status: 'completed',
        snoozeUntil: null,
        snoozeCount: 0,
        completedAt: new Date(now - 85 * 60000).toISOString(),
        skippedAt: null,
        skipReason: null,
        lastAlertAt: now - 95 * 60000
      },
      {
        id: uid(),
        title: 'Deep work: finish top priority',
        note: 'One finished task beats ten half-started ones.',
        time: timeOffsetHHMM(-12),
        priority: 'high',
        repeat: 'daily',
        status: 'pending',
        snoozeUntil: null,
        snoozeCount: 1,
        completedAt: null,
        skippedAt: null,
        skipReason: null,
        lastAlertAt: now
      },
      {
        id: uid(),
        title: 'Review goals & plan afternoon',
        note: 'Stay intentional instead of reacting to pings.',
        time: timeOffsetHHMM(18),
        priority: 'normal',
        repeat: 'daily',
        status: 'todo',
        snoozeUntil: null,
        snoozeCount: 0,
        completedAt: null,
        skippedAt: null,
        skipReason: null,
        lastAlertAt: null
      },
      {
        id: uid(),
        title: '30-minute walk or workout',
        note: 'Clear head, stronger mood, better sleep tonight.',
        time: timeOffsetHHMM(140),
        priority: 'normal',
        repeat: 'daily',
        status: 'todo',
        snoozeUntil: null,
        snoozeCount: 0,
        completedAt: null,
        skippedAt: null,
        skipReason: null,
        lastAlertAt: null
      },
      {
        id: uid(),
        title: 'Organize old email folders',
        note: 'Quick digital reset when energy is low.',
        time: timeOffsetHHMM(-45),
        priority: 'low',
        repeat: 'once',
        status: 'skipped',
        snoozeUntil: null,
        snoozeCount: 0,
        completedAt: null,
        skippedAt: new Date(now - 30 * 60000).toISOString(),
        skipReason: 'Rescheduled',
        lastAlertAt: now - 45 * 60000
      }
    ];
  }

  function defaultState() {
    return {
      lastResetDate: todayKey(),
      streak: 3,
      quoteIndex: 0,
      activeTab: 'all',
      installBannerDismissed: false,
      settings: {
        alarmArmed: true,
        soundEnabled: true,
        tone: 'chime',
        volume: 70,
        vibrateEnabled: true,
        nagEnabled: true,
        nagIntervalMs: 300000,
        escalationEnabled: true,
        wakeLockEnabled: false,
        theme: 'system'
      },
      tasks: createSampleTasks()
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const def = defaultState();
      return {
        ...def,
        ...parsed,
        settings: { ...def.settings, ...(parsed.settings || {}) },
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : def.tasks
      };
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  let activeAlarmId = null;
  let alarmQueue = [];
  let alarmMutedForCurrent = false;
  let alarmTimerHandle = null;
  let alarmStartedAt = 0;
  let titleBlinkHandle = null;
  let titleBlinkFlag = false;
  let skipTargetTaskId = null;
  let audioCtx = null;
  let swRegistration = null;
  let deferredInstallPrompt = null;
  let wakeLockSentinel = null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }

  // =========================================================
  // THEME MANAGEMENT
  // =========================================================
  const mediaDark = window.matchMedia('(prefers-color-scheme: dark)');

  function applyTheme() {
    const pref = state.settings.theme || 'system';
    const isDark = pref === 'dark' || (pref === 'system' && mediaDark.matches);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    const meta = document.getElementById('metaThemeColor');
    if (meta) meta.setAttribute('content', isDark ? '#0D1117' : '#0F766E');
  }

  mediaDark.addEventListener('change', () => {
    if (state.settings.theme === 'system') applyTheme();
  });

  // =========================================================
  // PWA INSTALL PROMPT & SERVICE WORKER
  // =========================================================
  function isStandaloneMode() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function updateInstallUI() {
    const banner = document.getElementById('installBanner');
    const settingsBtn = document.getElementById('btnSettingsInstall');
    const settingsTxt = document.getElementById('installStatusText');
    const installed = isStandaloneMode();

    if (installed) {
      banner.classList.add('hidden');
      settingsBtn.textContent = 'Installed';
      settingsBtn.disabled = true;
      settingsTxt.textContent = 'Running as an installed app';
      return;
    }

    settingsBtn.disabled = false;
    settingsBtn.textContent = 'Install';
    settingsTxt.textContent = deferredInstallPrompt
      ? 'Ready to install to your home screen'
      : 'Add DayPulse to your Android home screen';

    if (!state.installBannerDismissed) {
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  async function triggerInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try {
        const { outcome } = await deferredInstallPrompt.userChoice;
        if (outcome === 'accepted') {
          showToast('Installing DayPulse to your phone...', 'success');
          document.getElementById('installBanner').classList.add('hidden');
        }
      } catch {
        // ignore prompt error
      }
      deferredInstallPrompt = null;
      updateInstallUI();
    } else {
      document.getElementById('installGuideModal').classList.remove('hidden');
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    state.installBannerDismissed = false;
    updateInstallUI();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    showToast('DayPulse installed on your home screen!', 'success');
    updateInstallUI();
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        swRegistration = reg;
        const statusEl = document.getElementById('offlineStatusText');
        if (statusEl) statusEl.textContent = 'Offline mode ready · Daily tasks reset each new day.';
      }).catch(() => {});
    });

    navigator.serviceWorker.addEventListener('message', (event) => {
      const msg = event.data;
      if (msg && msg.type === 'NOTIFICATION_ACTION' && msg.taskId) {
        if (msg.action === 'complete') completeTask(msg.taskId);
        else if (msg.action === 'snooze') snoozeTask(msg.taskId, 5);
        else enqueueAlarm(msg.taskId, true);
      }
    });
  }

  // =========================================================
  // WAKE LOCK (Android screen-on option)
  // =========================================================
  async function syncWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
      if (state.settings.wakeLockEnabled && document.visibilityState === 'visible') {
        if (!wakeLockSentinel) {
          wakeLockSentinel = await navigator.wakeLock.request('screen');
          wakeLockSentinel.addEventListener('release', () => { wakeLockSentinel = null; });
        }
      } else if (wakeLockSentinel) {
        await wakeLockSentinel.release();
        wakeLockSentinel = null;
      }
    } catch {
      wakeLockSentinel = null;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncWakeLock();
      schedulerTick();
    }
  });

  // =========================================================
  // AUDIO & VIBRATION ENGINE
  // =========================================================
  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playNote(freq, startOffset, duration, type = 'sine', gainPeak = 0.22) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const t = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  function playAlarmPattern(toneName, level = 1) {
    if (!state.settings.soundEnabled) return;
    const volScale = (state.settings.volume / 100) * (level === 3 ? 1.0 : level === 2 ? 0.85 : 0.72);
    const g = Math.min(0.42, 0.3 * volScale);
    if (toneName === 'chime') {
      playNote(523.25, 0.0, 0.45, 'sine', g);
      playNote(659.25, 0.16, 0.45, 'sine', g);
      playNote(783.99, 0.32, 0.65, 'sine', g * 0.9);
      if (level >= 2) playNote(1046.5, 0.48, 0.55, 'triangle', g * 0.7);
    } else if (toneName === 'bell') {
      playNote(880, 0.0, 0.35, 'triangle', g);
      playNote(1760, 0.0, 0.22, 'sine', g * 0.35);
      playNote(880, 0.28, 0.45, 'triangle', g);
      if (level >= 3) playNote(1174.66, 0.55, 0.35, 'triangle', g * 0.95);
    } else if (toneName === 'pulse') {
      playNote(440, 0.0, 0.16, 'square', g * 0.45);
      playNote(554.37, 0.2, 0.16, 'square', g * 0.45);
      playNote(659.25, 0.4, 0.22, 'square', g * 0.45);
      if (level >= 2) playNote(880, 0.64, 0.2, 'square', g * 0.5);
    } else {
      playNote(987.77, 0.0, 0.14, 'sawtooth', g * 0.4);
      playNote(987.77, 0.18, 0.14, 'sawtooth', g * 0.4);
      playNote(1318.51, 0.42, 0.2, 'sawtooth', g * 0.42);
    }
  }

  function triggerVibration(level = 1) {
    if (!state.settings.vibrateEnabled || !('vibrate' in navigator)) return;
    try {
      if (level === 3) navigator.vibrate([260, 120, 260, 120, 380]);
      else if (level === 2) navigator.vibrate([220, 140, 220]);
      else navigator.vibrate([180, 120, 120]);
    } catch {
      // ignore if blocked
    }
  }

  function stopVibration() {
    if ('vibrate' in navigator) {
      try { navigator.vibrate(0); } catch {}
    }
  }

  function playSuccessChime() {
    if (!state.settings.soundEnabled) return;
    const g = 0.16 * (state.settings.volume / 100);
    playNote(523.25, 0.0, 0.22, 'sine', g);
    playNote(659.25, 0.09, 0.24, 'sine', g);
    playNote(1046.5, 0.18, 0.4, 'sine', g);
  }

  window.addEventListener('pointerdown', () => { ensureAudioCtx(); }, { once: true });

  // =========================================================
  // MICRO CELEBRATION + TOAST
  // =========================================================
  function celebrateAt(el) {
    let cx = window.innerWidth / 2;
    let cy = window.innerHeight / 2;
    if (el && el.getBoundingClientRect) {
      const r = el.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
    }
    const colors = ['var(--success)', 'var(--primary)', 'var(--warning-solid)'];
    for (let i = 0; i < 12; i++) {
      const dot = document.createElement('span');
      dot.className = 'burst-dot';
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.3;
      const dist = 34 + Math.random() * 44;
      dot.style.left = `${cx}px`;
      dot.style.top = `${cy}px`;
      dot.style.backgroundColor = colors[i % colors.length];
      dot.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      dot.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
      document.body.appendChild(dot);
      setTimeout(() => dot.remove(), 700);
    }
  }

  function showToast(message, variant = 'default') {
    const host = document.getElementById('toastHost');
    const toast = document.createElement('div');
    toast.className = `toast ${variant}`;
    toast.textContent = message;
    host.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.24s ease';
      setTimeout(() => toast.remove(), 250);
    }, 2700);
  }

  // =========================================================
  // DAILY ROLLOVER
  // =========================================================
  function performDailyReset(manual = false) {
    const today = todayKey();
    const completedCount = state.tasks.filter(t => t.status === 'completed').length;
    if (!manual && state.lastResetDate === today) return;

    if (manual) {
      if (completedCount > 0) state.streak += 1;
    } else {
      const prevDate = new Date(state.lastResetDate + 'T00:00:00');
      const currDate = new Date(today + 'T00:00:00');
      const dayDiff = Math.round((currDate - prevDate) / 86400000);
      if (dayDiff === 1 && completedCount > 0) state.streak += 1;
      else if (dayDiff > 1) state.streak = 0;
    }

    state.tasks = state.tasks
      .filter(t => !(t.repeat === 'once' && t.status === 'completed'))
      .map(t => {
        if (t.repeat === 'daily') {
          return {
            ...t,
            status: 'todo',
            snoozeUntil: null,
            snoozeCount: 0,
            completedAt: null,
            skippedAt: null,
            skipReason: null,
            lastAlertAt: null
          };
        }
        return {
          ...t,
          status: t.status === 'skipped' ? 'todo' : t.status,
          snoozeUntil: null,
          lastAlertAt: null
        };
      });

    state.lastResetDate = today;
    state.quoteIndex = (state.quoteIndex + 1) % QUOTES.length;
    dismissActiveAlarm(false);
    alarmQueue = [];
    saveState();
    render();
    if (manual) showToast('Fresh day ready! Daily tasks reset.', 'success');
  }

  // =========================================================
  // ALARM ENGINE
  // =========================================================
  function getEscalationLevel(task) {
    if (!state.settings.escalationEnabled) return 1;
    const snoozes = task?.snoozeCount || 0;
    const elapsedSec = activeAlarmId === task?.id ? (Date.now() - alarmStartedAt) / 1000 : 0;
    if (snoozes >= 2 || elapsedSec >= 45) return 3;
    if (snoozes >= 1 || elapsedSec >= 20) return 2;
    return 1;
  }

  function enqueueAlarm(taskId, immediate = false) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task || task.status === 'completed' || task.status === 'skipped') return;
    if (activeAlarmId === taskId) return;
    if (!alarmQueue.includes(taskId)) {
      if (immediate) alarmQueue.unshift(taskId);
      else alarmQueue.push(taskId);
    }
    if (!activeAlarmId) showNextQueuedAlarm();
    else updateAlarmQueueBadge();
  }

  function updateAlarmQueueBadge() {
    const badge = document.getElementById('alarmQueueBadge');
    if (alarmQueue.length > 0) {
      badge.classList.remove('hidden');
      badge.textContent = `+${alarmQueue.length} more due`;
    } else {
      badge.classList.add('hidden');
    }
  }

  function updateAlarmOverlayUI(task) {
    const level = getEscalationLevel(task);
    const meta = {
      1: { text: 'Gentle Nudge · Level 1', cls: 'tone-primary', color: 'var(--primary)' },
      2: { text: 'Persistent Reminder · Level 2', cls: 'tone-warning', color: 'var(--warning-solid)' },
      3: { text: 'Urgent Alert · Level 3', cls: 'tone-danger', color: 'var(--danger)' }
    }[level];

    const badge = document.getElementById('alarmLevelBadge');
    badge.className = `chip ${meta.cls}`;
    badge.textContent = meta.text;

    const iconWrap = document.getElementById('alarmIconWrap');
    iconWrap.className = `bell-box ${meta.cls}`;
    document.getElementById('alarmWave1').style.borderColor = meta.color;
    document.getElementById('alarmWave2').style.borderColor = meta.color;

    const pLabel = PRIORITY_META[task.priority]?.label || 'Normal';
    document.getElementById('alarmMetaLine').textContent = `Scheduled ${formatDisplayTime(task.time)} · ${pLabel} Priority`;
    document.getElementById('alarmTaskTitle').textContent = task.title;

    const noteEl = document.getElementById('alarmTaskNote');
    if (task.note && task.note.trim()) {
      noteEl.classList.remove('hidden');
      noteEl.textContent = `"${task.note.trim()}"`;
    } else {
      noteEl.classList.add('hidden');
    }

    const pool = LEVEL_MOTIVATION[level];
    document.getElementById('alarmMotivationText').textContent = pool[(task.snoozeCount + task.title.length) % pool.length];

    const histEl = document.getElementById('alarmSnoozeHistory');
    histEl.textContent = task.snoozeCount > 0
      ? `Snoozed ${task.snoozeCount} ${task.snoozeCount === 1 ? 'time' : 'times'} today — let's break the loop.`
      : 'Check it off once done, or snooze to keep it pending.';

    document.getElementById('alarmMuteLabel').textContent = alarmMutedForCurrent ? 'Unmute Ring' : 'Mute Ring';
    updateAlarmQueueBadge();
  }

  function startAlarmRingLoop(taskId) {
    stopAlarmRingLoop();
    const ringOnce = () => {
      const t = state.tasks.find(x => x.id === taskId);
      if (!t || activeAlarmId !== taskId) { stopAlarmRingLoop(); return; }
      const level = getEscalationLevel(t);
      updateAlarmOverlayUI(t);
      if (!alarmMutedForCurrent) {
        if (state.settings.soundEnabled) {
          playAlarmPattern(level === 3 && state.settings.tone === 'chime' ? 'bell' : state.settings.tone, level);
        }
        triggerVibration(level);
      }
      const cadenceMs = level === 3 ? 2200 : level === 2 ? 3200 : 4200;
      alarmTimerHandle = setTimeout(ringOnce, cadenceMs);
    };
    ringOnce();

    titleBlinkHandle = setInterval(() => {
      const t = state.tasks.find(x => x.id === taskId);
      if (!t) return;
      titleBlinkFlag = !titleBlinkFlag;
      document.title = titleBlinkFlag ? `ALARM: ${t.title}` : ORIGINAL_TITLE;
    }, 1000);
  }

  function stopAlarmRingLoop() {
    if (alarmTimerHandle) { clearTimeout(alarmTimerHandle); alarmTimerHandle = null; }
    if (titleBlinkHandle) { clearInterval(titleBlinkHandle); titleBlinkHandle = null; }
    stopVibration();
    document.title = ORIGINAL_TITLE;
  }

  function notifySystem(task) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const body = task.note || `Scheduled for ${formatDisplayTime(task.time)}. Time to take action!`;
    const opts = {
      body,
      icon: './icons/icon-192.png',
      badge: './icons/icon-192.png',
      tag: `daypulse-${task.id}`,
      renotify: true,
      requireInteraction: true,
      vibrate: [240, 120, 240],
      data: { taskId: task.id },
      actions: [
        { action: 'complete', title: 'Complete' },
        { action: 'snooze', title: 'Snooze 5m' }
      ]
    };
    if (swRegistration && swRegistration.showNotification) {
      swRegistration.showNotification(`DayPulse: ${task.title}`, opts).catch(() => {});
    } else {
      try {
        new Notification(`DayPulse: ${task.title}`, { body, icon: opts.icon, tag: opts.tag });
      } catch {}
    }
  }

  function showNextQueuedAlarm() {
    while (alarmQueue.length > 0) {
      const nextId = alarmQueue.shift();
      const task = state.tasks.find(t => t.id === nextId);
      if (task && task.status !== 'completed' && task.status !== 'skipped') {
        activeAlarmId = task.id;
        alarmMutedForCurrent = false;
        alarmStartedAt = Date.now();
        task.status = 'pending';
        task.snoozeUntil = null;
        task.lastAlertAt = Date.now();
        saveState();
        render();

        document.getElementById('alarmSkipReasons').classList.add('hidden');
        document.getElementById('alarmOverlay').classList.remove('hidden');
        updateAlarmOverlayUI(task);
        startAlarmRingLoop(task.id);
        notifySystem(task);
        return;
      }
    }
    activeAlarmId = null;
    stopAlarmRingLoop();
    document.getElementById('alarmOverlay').classList.add('hidden');
  }

  function dismissActiveAlarm(advance = true) {
    stopAlarmRingLoop();
    activeAlarmId = null;
    document.getElementById('alarmOverlay').classList.add('hidden');
    if (advance && alarmQueue.length > 0) {
      setTimeout(showNextQueuedAlarm, 220);
    }
  }

  function schedulerTick() {
    const now = new Date();
    const nowMs = now.getTime();

    document.getElementById('liveClock').textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    document.getElementById('liveSeconds').textContent = pad2(now.getSeconds());

    if (todayKey(now) !== state.lastResetDate) {
      performDailyReset(false);
    }

    let changed = false;

    if (state.settings.alarmArmed) {
      for (const task of state.tasks) {
        if (task.status === 'completed' || task.status === 'skipped') continue;
        if (task.id === activeAlarmId) continue;

        const scheduledMs = parseHHMMToday(task.time);

        if (task.status === 'todo' && nowMs >= scheduledMs && !task.lastAlertAt) {
          task.status = 'pending';
          task.lastAlertAt = nowMs;
          changed = true;
          enqueueAlarm(task.id);
        } else if (task.status === 'pending') {
          if (task.snoozeUntil && nowMs >= task.snoozeUntil) {
            task.snoozeUntil = null;
            task.lastAlertAt = nowMs;
            changed = true;
            enqueueAlarm(task.id, true);
          } else if (!task.snoozeUntil && state.settings.nagEnabled) {
            if (nowMs - (task.lastAlertAt || 0) >= state.settings.nagIntervalMs) {
              task.lastAlertAt = nowMs;
              changed = true;
              enqueueAlarm(task.id);
            }
          }
        }
      }
    }

    if (changed) {
      saveState();
      render();
    } else {
      updateNextAlarmCountdown();
      document.querySelectorAll('[data-countdown-until]').forEach(el => {
        const target = Number(el.getAttribute('data-countdown-until'));
        if (target > nowMs) el.textContent = `Snoozed · ${formatDurationShort(target - nowMs)}`;
      });
    }
  }

  // =========================================================
  // TASK MUTATIONS
  // =========================================================
  function completeTask(id, triggerEl = null) {
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;
    task.status = 'completed';
    task.completedAt = new Date().toISOString();
    task.snoozeUntil = null;
    task.skipReason = null;
    task.skippedAt = null;
    saveState();
    playSuccessChime();
    celebrateAt(triggerEl);

    if (activeAlarmId === id) dismissActiveAlarm(true);
    alarmQueue = alarmQueue.filter(q => q !== id);

    render();
    const remaining = state.tasks.filter(t => t.status === 'todo' || t.status === 'pending').length;
    showToast(remaining === 0 && state.tasks.length > 0 ? 'All tasks finished! Strong day.' : `Completed: ${task.title}`, 'success');
  }

  function snoozeTask(id, minutes) {
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;
    task.status = 'pending';
    task.snoozeUntil = Date.now() + minutes * 60000;
    task.snoozeCount = (task.snoozeCount || 0) + 1;
    task.lastAlertAt = Date.now();
    saveState();

    if (activeAlarmId === id) dismissActiveAlarm(true);
    alarmQueue = alarmQueue.filter(q => q !== id);

    render();
    showToast(`Pending — will re-alarm in ${minutes}m`, 'warning');
  }

  function skipTask(id, reason = 'Skipped') {
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;
    task.status = 'skipped';
    task.skippedAt = new Date().toISOString();
    task.skipReason = reason;
    task.snoozeUntil = null;
    saveState();

    if (activeAlarmId === id) dismissActiveAlarm(true);
    alarmQueue = alarmQueue.filter(q => q !== id);

    render();
    showToast(`Skipped: ${task.title}`);
  }

  function restoreTask(id) {
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;
    const isPast = Date.now() >= parseHHMMToday(task.time);
    task.status = isPast ? 'pending' : 'todo';
    task.completedAt = null;
    task.skippedAt = null;
    task.skipReason = null;
    task.snoozeUntil = null;
    task.lastAlertAt = isPast ? Date.now() : null;
    saveState();
    render();
    showToast(`Moved back to ${task.status === 'pending' ? 'Pending' : 'To Do'}`);
  }

  function deleteTask(id) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    if (activeAlarmId === id) dismissActiveAlarm(true);
    alarmQueue = alarmQueue.filter(q => q !== id);
    saveState();
    render();
    showToast('Task removed');
  }

  // =========================================================
  // RENDERING
  // =========================================================
  function updateHeaderAndStatus() {
    document.getElementById('headerDateLine').textContent = new Date().toLocaleDateString(undefined, {
      weekday: 'long', month: 'long', day: 'numeric'
    });

    const armed = state.settings.alarmArmed;
    const chip = document.getElementById('alarmStatusChip');
    chip.className = `chip ${armed ? 'tone-success' : 'tone-muted'}`;
    document.getElementById('alarmStatusText').textContent = armed ? 'Armed' : 'Paused';
    document.getElementById('labelArm').textContent = armed ? 'Pause' : 'Resume';
    document.getElementById('iconArm').innerHTML = armed ? ICONS.pause : ICONS.play;

    const nagText = document.getElementById('nagBarText');
    if (!armed) {
      nagText.textContent = 'Alarms paused — tap Resume to reactivate reminders.';
    } else if (!state.settings.nagEnabled) {
      nagText.textContent = 'Single reminder mode — alerts once at scheduled time.';
    } else {
      const ms = state.settings.nagIntervalMs;
      const lbl = ms < 60000 ? `${Math.round(ms / 1000)} sec` : `${Math.round(ms / 60000)} min`;
      nagText.textContent = `Non-stop repeat: pending tasks re-alarm every ${lbl}${state.settings.escalationEnabled ? ' (escalating)' : ''}.`;
    }

    document.getElementById('quickAudioIcon').innerHTML = state.settings.soundEnabled ? ICONS.soundOn : ICONS.soundOff;
    document.getElementById('quickAudioLabel').textContent = state.settings.soundEnabled ? 'Sound On' : 'Muted';
  }

  function updateNextAlarmCountdown() {
    const nowMs = Date.now();
    let nextTask = null;
    let nextAt = Infinity;

    for (const t of state.tasks) {
      if (t.status === 'completed' || t.status === 'skipped') continue;
      let candidate = null;
      if (t.status === 'pending' && t.snoozeUntil && t.snoozeUntil > nowMs) candidate = t.snoozeUntil;
      else if (t.status === 'todo') {
        const sched = parseHHMMToday(t.time);
        if (sched >= nowMs) candidate = sched;
      } else if (t.status === 'pending' && state.settings.nagEnabled && t.lastAlertAt) {
        candidate = t.lastAlertAt + state.settings.nagIntervalMs;
      }
      if (candidate !== null && candidate < nextAt) { nextAt = candidate; nextTask = t; }
    }

    const titleEl = document.getElementById('nextAlarmTitle');
    const badgeEl = document.getElementById('nextAlarmCountdown');

    if (!state.settings.alarmArmed) {
      titleEl.textContent = 'Alarms currently paused';
      badgeEl.textContent = 'Paused';
      badgeEl.className = 'countdown-pill tone-muted tabular';
      return;
    }
    if (!nextTask) {
      titleEl.textContent = 'All clear for today';
      badgeEl.textContent = 'Done';
      badgeEl.className = 'countdown-pill tone-success tabular';
      return;
    }
    titleEl.textContent = nextTask.title;
    badgeEl.textContent = formatDurationShort(nextAt - nowMs);
    badgeEl.className = `countdown-pill tabular ${nextTask.status === 'pending' ? 'tone-warning' : 'tone-primary'}`;
  }

  function updateMotivationAndStats() {
    const total = state.tasks.length;
    const todo = state.tasks.filter(t => t.status === 'todo').length;
    const pending = state.tasks.filter(t => t.status === 'pending').length;
    const completed = state.tasks.filter(t => t.status === 'completed').length;
    const skipped = state.tasks.filter(t => t.status === 'skipped').length;

    document.getElementById('countTodo').textContent = todo;
    document.getElementById('countPending').textContent = pending;
    document.getElementById('countCompleted').textContent = completed;
    document.getElementById('countSkipped').textContent = skipped;

    document.querySelectorAll('[data-filter-jump]').forEach(card => {
      card.classList.toggle('is-active', card.getAttribute('data-filter-jump') === state.activeTab);
    });

    const counts = { all: total, todo, pending, completed, skipped };
    document.querySelectorAll('.tab-btn').forEach(btn => {
      const tab = btn.getAttribute('data-tab');
      btn.querySelector('.tab-count').textContent = counts[tab] ?? 0;
      const active = tab === state.activeTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const denom = Math.max(1, total - skipped);
    const pct = total === 0 ? 0 : Math.min(100, Math.round((completed / denom) * 100));
    document.getElementById('progressRingCircle').style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - pct / 100));
    document.getElementById('progressRingLabel').textContent = `${pct}%`;

    const q = QUOTES[state.quoteIndex % QUOTES.length];
    document.getElementById('motivationQuote').textContent = `"${q.text}"`;
    document.getElementById('motivationAuthor').textContent = `— ${q.author}`;

    let msg = 'Add your first task to put today on autopilot.';
    if (total > 0) {
      if (completed === total - skipped && (total - skipped) > 0) {
        msg = 'Every active task is complete — you earned this calm!';
      } else if (pending > 0) {
        msg = `${pending} pending ${pending === 1 ? 'task awaits' : 'tasks await'} you — finish one right now.`;
      } else if (pct >= 60) {
        msg = `Strong pace at ${pct}% complete. Keep cruising to the finish line.`;
      } else if (completed > 0) {
        msg = `On the board (${completed} done) — one more keeps the streak glowing.`;
      } else {
        msg = 'First step is the hardest. Knock out your earliest task to start strong.';
      }
    }
    document.getElementById('momentumMessage').textContent = msg;
    document.getElementById('streakLabel').textContent = `${state.streak}-day streak`;
    document.getElementById('allDoneBanner').classList.toggle('hidden', !(total > 0 && todo === 0 && pending === 0 && completed > 0));
  }

  function sortTasks(list) {
    const rank = { pending: 0, todo: 1, completed: 2, skipped: 3 };
    return [...list].sort((a, b) => {
      if (state.activeTab === 'all' && rank[a.status] !== rank[b.status]) {
        return rank[a.status] - rank[b.status];
      }
      return (a.time || '').localeCompare(b.time || '');
    });
  }

  function renderTaskRow(task) {
    const nowMs = Date.now();
    const isCompleted = task.status === 'completed';
    const isSkipped = task.status === 'skipped';
    const isPending = task.status === 'pending';
    const pMeta = PRIORITY_META[task.priority] || PRIORITY_META.normal;

    let statusBadge = '';
    if (isCompleted) {
      statusBadge = `<span class="chip tone-success">Completed${task.completedAt ? ' · ' + formatTimestamp(task.completedAt) : ''}</span>`;
    } else if (isSkipped) {
      statusBadge = `<span class="chip tone-muted">Skipped${task.skipReason ? ' · ' + escapeHtml(task.skipReason) : ''}</span>`;
    } else if (isPending) {
      if (task.snoozeUntil && task.snoozeUntil > nowMs) {
        statusBadge = `<span data-countdown-until="${task.snoozeUntil}" class="chip tone-warning tabular">Snoozed · ${formatDurationShort(task.snoozeUntil - nowMs)}</span>`;
      } else {
        statusBadge = '<span class="chip tone-warning">Pending · Action due</span>';
      }
    } else {
      statusBadge = '<span class="chip tone-primary">To Do</span>';
    }

    const repeatTag = task.repeat === 'daily'
      ? '<span style="display:inline-flex;align-items:center;gap:4px"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path></svg>Daily</span>'
      : '<span>Once</span>';

    const checkBtn = isCompleted
      ? `<button type="button" data-action="restore" data-id="${task.id}" class="check-circle is-completed" title="Move back" aria-label="Mark incomplete"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></button>`
      : isSkipped
        ? `<button type="button" data-action="restore" data-id="${task.id}" class="check-circle is-skipped" title="Restore" aria-label="Restore task"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg></button>`
        : `<button type="button" data-action="complete" data-id="${task.id}" class="check-circle ${isPending ? 'is-pending' : ''}" title="Complete" aria-label="Mark completed"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></button>`;

    const actions = (isCompleted || isSkipped)
      ? `<button type="button" data-action="restore" data-id="${task.id}" class="btn btn-sm">Restore</button>`
      : `<button type="button" data-action="ring" data-id="${task.id}" class="btn btn-sm btn-warning">Ring</button>
         <button type="button" data-action="snooze5" data-id="${task.id}" class="btn btn-sm">Snooze</button>
         <button type="button" data-action="skip" data-id="${task.id}" class="btn btn-sm btn-ghost">Skip</button>`;

    return `
      <div class="task-row ${isPending ? 'is-pending' : ''}">
        <div class="task-main">
          ${checkBtn}
          <div class="task-content">
            <div class="task-title-row">
              <span class="task-title ${isCompleted || isSkipped ? 'is-done' : ''}">${escapeHtml(task.title)}</span>
              ${statusBadge}
            </div>
            ${task.note ? `<p class="task-note">${escapeHtml(task.note)}</p>` : ''}
            <div class="task-meta">
              <span class="task-time tabular">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                ${formatDisplayTime(task.time)}
              </span>
              <span class="priority-tag ${pMeta.cls}">${pMeta.label}</span>
              ${repeatTag}
              ${task.snoozeCount > 0 && !isCompleted ? `<span class="snooze-tag tabular">Snoozed ${task.snoozeCount}×</span>` : ''}
            </div>
          </div>
        </div>
        <div class="task-actions">
          ${actions}
          <button type="button" data-action="edit" data-id="${task.id}" class="btn btn-ghost btn-icon" style="width:30px;min-height:30px" title="Edit" aria-label="Edit task">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
          </button>
          <button type="button" data-action="delete" data-id="${task.id}" class="btn btn-ghost btn-icon btn-danger-text" style="width:30px;min-height:30px" title="Delete" aria-label="Delete task">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>
          </button>
        </div>
      </div>
    `;
  }

  function renderTaskList() {
    const host = document.getElementById('taskList');
    const filtered = state.activeTab === 'all' ? state.tasks : state.tasks.filter(t => t.status === state.activeTab);
    const sorted = sortTasks(filtered);

    if (sorted.length === 0) {
      const emptyCopy = {
        all: { title: 'Your day is a blank canvas', sub: 'Add a task with an alarm time and let DayPulse keep you on track.' },
        todo: { title: 'No upcoming tasks', sub: 'Everything scheduled is pending, completed, or skipped.' },
        pending: { title: 'Zero pending tasks', sub: 'Nice! Nothing is nagging you right now.' },
        completed: { title: 'No completed tasks yet', sub: 'Finish one small task to get your first win today.' },
        skipped: { title: 'Nothing skipped today', sub: 'Full follow-through so far — keep it up!' }
      }[state.activeTab];

      host.innerHTML = `
        <div class="empty-state">
          <p class="empty-title">${emptyCopy.title}</p>
          <p class="empty-sub">${emptyCopy.sub}</p>
          ${state.activeTab === 'all' ? '<button type="button" id="emptyAddBtn" class="btn btn-primary" style="margin-top:8px">Add your first task</button>' : ''}
        </div>
      `;
      const btn = document.getElementById('emptyAddBtn');
      if (btn) btn.addEventListener('click', () => openTaskModal());
      return;
    }

    host.innerHTML = sorted.map(renderTaskRow).join('');
  }

  function render() {
    applyTheme();
    updateInstallUI();
    updateHeaderAndStatus();
    updateMotivationAndStats();
    updateNextAlarmCountdown();
    renderTaskList();
  }

  // =========================================================
  // MODALS
  // =========================================================
  function openTaskModal(taskId = null) {
    const form = document.getElementById('taskForm');
    form.reset();
    if (taskId) {
      const t = state.tasks.find(x => x.id === taskId);
      if (!t) return;
      document.getElementById('taskModalTitle').textContent = 'Edit Task';
      document.getElementById('btnSaveTask').textContent = 'Update Task';
      document.getElementById('fieldTaskId').value = t.id;
      document.getElementById('fieldTitle').value = t.title;
      document.getElementById('fieldTime').value = t.time;
      document.getElementById('fieldPriority').value = t.priority;
      document.getElementById('fieldNote').value = t.note || '';
      const r = form.querySelector(`input[name="fieldRepeat"][value="${t.repeat}"]`);
      if (r) r.checked = true;
    } else {
      document.getElementById('taskModalTitle').textContent = 'Add Daily Task';
      document.getElementById('btnSaveTask').textContent = 'Save Task';
      document.getElementById('fieldTaskId').value = '';
      document.getElementById('fieldTime').value = timeOffsetHHMM(15);
      document.getElementById('fieldPriority').value = 'normal';
    }
    document.getElementById('taskModal').classList.remove('hidden');
    setTimeout(() => document.getElementById('fieldTitle').focus(), 40);
  }

  function closeTaskModal() { document.getElementById('taskModal').classList.add('hidden'); }

  function openSkipModal(taskId) {
    const t = state.tasks.find(x => x.id === taskId);
    if (!t) return;
    skipTargetTaskId = taskId;
    document.getElementById('skipModalTaskName').textContent = t.title;
    document.getElementById('skipModal').classList.remove('hidden');
  }

  function closeSkipModal() {
    skipTargetTaskId = null;
    document.getElementById('skipModal').classList.add('hidden');
  }

  function updateNotifUI() {
    const txt = document.getElementById('notifStatusText');
    const btn = document.getElementById('btnRequestNotif');
    if (!('Notification' in window)) {
      txt.textContent = 'Not supported in this browser';
      btn.disabled = true;
      btn.textContent = 'N/A';
    } else if (Notification.permission === 'granted') {
      txt.textContent = 'Enabled — alerts include Complete / Snooze';
      btn.disabled = true;
      btn.textContent = 'Active';
    } else if (Notification.permission === 'denied') {
      txt.textContent = 'Blocked in browser site settings';
      btn.disabled = true;
      btn.textContent = 'Blocked';
    } else {
      txt.textContent = 'Alert with Complete / Snooze actions';
      btn.disabled = false;
      btn.textContent = 'Enable';
    }
  }

  function openSettingsModal() {
    document.getElementById('optSoundEnabled').checked = state.settings.soundEnabled;
    document.getElementById('optTone').value = state.settings.tone;
    document.getElementById('optVolume').value = state.settings.volume;
    document.getElementById('optVolumeLabel').textContent = `${state.settings.volume}%`;
    document.getElementById('optVibrate').checked = state.settings.vibrateEnabled;
    document.getElementById('optNagEnabled').checked = state.settings.nagEnabled;
    document.getElementById('optNagInterval').value = String(state.settings.nagIntervalMs);
    document.getElementById('optEscalation').checked = state.settings.escalationEnabled;
    document.getElementById('optWakeLock').checked = state.settings.wakeLockEnabled;
    const tRadio = document.querySelector(`input[name="optTheme"][value="${state.settings.theme || 'system'}"]`);
    if (tRadio) tRadio.checked = true;
    updateNotifUI();
    updateInstallUI();
    document.getElementById('settingsModal').classList.remove('hidden');
  }

  function closeSettingsModal() { document.getElementById('settingsModal').classList.add('hidden'); }

  // =========================================================
  // EVENT WIRING
  // =========================================================
  document.getElementById('btnToggleArm').addEventListener('click', () => {
    state.settings.alarmArmed = !state.settings.alarmArmed;
    saveState();
    render();
    showToast(state.settings.alarmArmed ? 'Intelligent alarms armed' : 'Alarms paused');
  });

  function triggerTestAlarm() {
    ensureAudioCtx();
    const candidate = state.tasks.find(t => t.status === 'pending')
      || state.tasks.find(t => t.status === 'todo')
      || state.tasks[0];
    if (!candidate) {
      showToast('Add a task first to test the alarm.', 'warning');
      return;
    }
    if (candidate.status === 'completed' || candidate.status === 'skipped') {
      candidate.status = 'pending';
      saveState();
      render();
    }
    enqueueAlarm(candidate.id, true);
  }

  document.getElementById('btnTestAlarm').addEventListener('click', triggerTestAlarm);

  document.getElementById('btnInstallApp').addEventListener('click', triggerInstall);
  document.getElementById('btnSettingsInstall').addEventListener('click', triggerInstall);
  document.getElementById('btnDismissInstall').addEventListener('click', () => {
    state.installBannerDismissed = true;
    saveState();
    updateInstallUI();
  });
  document.getElementById('btnCloseInstallGuide').addEventListener('click', () => document.getElementById('installGuideModal').classList.add('hidden'));
  document.getElementById('btnGotItInstall').addEventListener('click', () => document.getElementById('installGuideModal').classList.add('hidden'));
  document.getElementById('installGuideModal').addEventListener('click', (e) => {
    if (e.target.id === 'installGuideModal') document.getElementById('installGuideModal').classList.add('hidden');
  });

  document.getElementById('btnQuickAudio').addEventListener('click', () => {
    state.settings.soundEnabled = !state.settings.soundEnabled;
    saveState();
    render();
    if (state.settings.soundEnabled) playSuccessChime();
  });

  document.getElementById('btnNextQuote').addEventListener('click', () => {
    state.quoteIndex = (state.quoteIndex + 1) % QUOTES.length;
    saveState();
    updateMotivationAndStats();
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.getAttribute('data-tab');
      saveState();
      render();
    });
  });

  document.querySelectorAll('[data-filter-jump]').forEach(card => {
    card.addEventListener('click', () => {
      state.activeTab = card.getAttribute('data-filter-jump');
      saveState();
      render();
    });
  });

  document.getElementById('taskList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    const id = btn.getAttribute('data-id');
    if (action === 'complete') completeTask(id, btn);
    else if (action === 'restore') restoreTask(id);
    else if (action === 'ring') { ensureAudioCtx(); enqueueAlarm(id, true); }
    else if (action === 'snooze5') snoozeTask(id, 5);
    else if (action === 'skip') openSkipModal(id);
    else if (action === 'edit') openTaskModal(id);
    else if (action === 'delete') deleteTask(id);
  });

  // Add/Edit Task Modal
  document.getElementById('btnAddTask').addEventListener('click', () => openTaskModal());
  document.getElementById('fabAddTask').addEventListener('click', () => openTaskModal());
  document.getElementById('btnCloseTaskModal').addEventListener('click', closeTaskModal);
  document.getElementById('btnCancelTaskModal').addEventListener('click', closeTaskModal);
  document.getElementById('taskModal').addEventListener('click', (e) => { if (e.target.id === 'taskModal') closeTaskModal(); });

  document.getElementById('taskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('fieldTaskId').value;
    const title = document.getElementById('fieldTitle').value.trim();
    const time = document.getElementById('fieldTime').value;
    const priority = document.getElementById('fieldPriority').value;
    const repeat = document.querySelector('input[name="fieldRepeat"]:checked')?.value || 'daily';
    const note = document.getElementById('fieldNote').value.trim();
    if (!title || !time) return;

    if (id) {
      const t = state.tasks.find(x => x.id === id);
      if (t) {
        const timeChanged = t.time !== time;
        t.title = title; t.time = time; t.priority = priority; t.repeat = repeat; t.note = note;
        if (timeChanged && t.status !== 'completed' && t.status !== 'skipped') {
          t.snoozeUntil = null;
          t.status = Date.now() < parseHHMMToday(time) ? 'todo' : 'pending';
          t.lastAlertAt = t.status === 'todo' ? null : Date.now();
        }
      }
      showToast('Task updated', 'success');
    } else {
      const isFuture = parseHHMMToday(time) > Date.now();
      state.tasks.push({
        id: uid(), title, note, time, priority, repeat,
        status: isFuture ? 'todo' : 'pending',
        snoozeUntil: null, snoozeCount: 0,
        completedAt: null, skippedAt: null, skipReason: null,
        lastAlertAt: isFuture ? null : Date.now()
      });
      showToast(`Alarm set for ${formatDisplayTime(time)}`, 'success');
    }
    saveState();
    closeTaskModal();
    render();
  });

  // Skip Modal
  document.getElementById('btnCancelSkipModal').addEventListener('click', closeSkipModal);
  document.getElementById('skipModal').addEventListener('click', (e) => { if (e.target.id === 'skipModal') closeSkipModal(); });
  document.querySelectorAll('.modal-skip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (skipTargetTaskId) skipTask(skipTargetTaskId, btn.getAttribute('data-modal-skip'));
      closeSkipModal();
    });
  });

  // Alarm Overlay
  document.getElementById('btnAlarmComplete').addEventListener('click', (e) => { if (activeAlarmId) completeTask(activeAlarmId, e.currentTarget); });
  document.querySelectorAll('.snooze-btn').forEach(btn => {
    btn.addEventListener('click', () => { if (activeAlarmId) snoozeTask(activeAlarmId, Number(btn.getAttribute('data-snooze'))); });
  });
  document.getElementById('btnAlarmMute').addEventListener('click', () => {
    alarmMutedForCurrent = !alarmMutedForCurrent;
    if (alarmMutedForCurrent) stopVibration();
    document.getElementById('alarmMuteLabel').textContent = alarmMutedForCurrent ? 'Unmute Ring' : 'Mute Ring';
  });
  document.getElementById('btnAlarmSkip').addEventListener('click', () => {
    document.getElementById('alarmSkipReasons').classList.toggle('hidden');
  });
  document.querySelectorAll('.alarm-skip-reason').forEach(btn => {
    btn.addEventListener('click', () => { if (activeAlarmId) skipTask(activeAlarmId, btn.getAttribute('data-skip-reason')); });
  });

  // Settings Modal
  document.getElementById('btnOpenSettings').addEventListener('click', openSettingsModal);
  document.getElementById('btnCloseSettings').addEventListener('click', closeSettingsModal);
  document.getElementById('btnSettingsDone').addEventListener('click', closeSettingsModal);
  document.getElementById('settingsModal').addEventListener('click', (e) => { if (e.target.id === 'settingsModal') closeSettingsModal(); });

  document.getElementById('optSoundEnabled').addEventListener('change', (e) => { state.settings.soundEnabled = e.target.checked; saveState(); render(); });
  document.getElementById('optTone').addEventListener('change', (e) => { state.settings.tone = e.target.value; saveState(); });
  document.getElementById('optVolume').addEventListener('input', (e) => {
    state.settings.volume = Number(e.target.value);
    document.getElementById('optVolumeLabel').textContent = `${state.settings.volume}%`;
    saveState();
  });
  document.getElementById('btnPreviewTone').addEventListener('click', () => {
    ensureAudioCtx();
    const prev = state.settings.soundEnabled;
    state.settings.soundEnabled = true;
    playAlarmPattern(document.getElementById('optTone').value, 1);
    triggerVibration(1);
    state.settings.soundEnabled = prev;
  });
  document.getElementById('optVibrate').addEventListener('change', (e) => {
    state.settings.vibrateEnabled = e.target.checked;
    saveState();
    if (e.target.checked) triggerVibration(1);
  });
  document.getElementById('optNagEnabled').addEventListener('change', (e) => { state.settings.nagEnabled = e.target.checked; saveState(); render(); });
  document.getElementById('optNagInterval').addEventListener('change', (e) => { state.settings.nagIntervalMs = Number(e.target.value); saveState(); render(); });
  document.getElementById('optEscalation').addEventListener('change', (e) => { state.settings.escalationEnabled = e.target.checked; saveState(); render(); });
  document.getElementById('optWakeLock').addEventListener('change', (e) => {
    state.settings.wakeLockEnabled = e.target.checked;
    saveState();
    syncWakeLock();
    if (e.target.checked && !('wakeLock' in navigator)) {
      showToast('Screen wake lock not supported on this browser.', 'warning');
    }
  });
  document.querySelectorAll('input[name="optTheme"]').forEach(r => {
    r.addEventListener('change', (e) => { state.settings.theme = e.target.value; saveState(); applyTheme(); });
  });
  document.getElementById('btnRequestNotif').addEventListener('click', () => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(updateNotifUI).catch(updateNotifUI);
    }
  });

  // Export / Import Backup
  document.getElementById('btnExportData').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daypulse-backup-${todayKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
    showToast('Backup exported', 'success');
  });

  document.getElementById('inputImportData').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.tasks)) throw new Error('Invalid format');
        const def = defaultState();
        state = {
          ...def,
          ...parsed,
          settings: { ...def.settings, ...(parsed.settings || {}) }
        };
        saveState();
        render();
        showToast(`Imported ${state.tasks.length} tasks`, 'success');
      } catch {
        showToast('Invalid backup file', 'warning');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  document.getElementById('btnRestoreSamples').addEventListener('click', () => {
    state.tasks = createSampleTasks();
    state.activeTab = 'all';
    dismissActiveAlarm(false);
    alarmQueue = [];
    saveState();
    closeSettingsModal();
    render();
    showToast('Sample day restored', 'success');
  });

  document.getElementById('btnFooterNewDay').addEventListener('click', () => performDailyReset(true));
  document.getElementById('btnStartNewDayBanner').addEventListener('click', () => performDailyReset(true));

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!document.getElementById('taskModal').classList.contains('hidden')) closeTaskModal();
      else if (!document.getElementById('skipModal').classList.contains('hidden')) closeSkipModal();
      else if (!document.getElementById('settingsModal').classList.contains('hidden')) closeSettingsModal();
      else if (!document.getElementById('installGuideModal').classList.contains('hidden')) document.getElementById('installGuideModal').classList.add('hidden');
    }
  });

  // Handle PWA launcher shortcut (?action=add or ?action=test)
  const params = new URLSearchParams(location.search);
  const launchAction = params.get('action');

  // Boot
  if (state.lastResetDate !== todayKey()) performDailyReset(false);
  render();
  syncWakeLock();
  schedulerTick();
  setInterval(schedulerTick, 1000);

  if (launchAction === 'add') {
    setTimeout(() => openTaskModal(), 150);
    history.replaceState({}, '', location.pathname);
  } else if (launchAction === 'test') {
    setTimeout(() => triggerTestAlarm(), 250);
    history.replaceState({}, '', location.pathname);
  }
})();
