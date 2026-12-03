(() => {
  'strict';

  const STORAGE_KEY = 'bta';
  const STORAGE_VERSION = 2;

  function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function isNonNegativeInteger(value) {
    return Number.isSafeInteger(value) && value >= 0;
  }

  function validateStats(value) {
    const fallback = {
      version: STORAGE_VERSION,
      visited: [],
      best: 0,
      earTotal: 0,
      earCorrect: 0
    };

    if (!isRecord(value)) return fallback;

    const visited = Array.isArray(value.visited)
      ? value.visited.filter(item => isNonNegativeInteger(item) && item >= 0 && item <= 10)
      : [];

    return {
      version: STORAGE_VERSION,
      visited: [...new Set(visited)],
      best: isNonNegativeInteger(value.best) ? value.best : 0,
      earTotal: isNonNegativeInteger(value.earTotal) ? value.earTotal : 0,
      earCorrect: isNonNegativeInteger(value.earCorrect)
        ? Math.min(value.earCorrect, isNonNegativeInteger(value.earTotal) ? value.earTotal : value.earCorrect)
        : 0
    };
  }

  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return validateStats(null);

      const parsed = JSON.parse(raw);
      const migrated = migrateStats(parsed);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    } catch (error) {
      console.warn('Lokaler Lernstand konnte nicht geladen werden.', error);
      return validateStats(null);
    }
  }

  function migrateStats(value) {
    if (!isRecord(value)) return validateStats(null);

    return validateStats({
      visited: Array.isArray(value.visited) ? value.visited : [],
      best: value.best,
      earTotal: value.earTotal,
      earCorrect: value.earCorrect
    });
  }

  function saveStats(stats) {
    const safeStats = validateStats(stats);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeStats));
      return true;
    } catch (error) {
      console.warn('Lokaler Lernstand konnte nicht gespeichert werden.', error);
      announce('Der Lernstand konnte auf diesem Gerät nicht gespeichert werden.', 'error');
      return false;
    }
  }

  function announce(message, type = 'status') {
    const region = document.getElementById('app-status');
    if (!region) return;
    region.textContent = '';
    window.setTimeout(() => {
      region.textContent = message;
      region.dataset.type = type;
    }, 20);
  }

  class BassAudioController {
    constructor() {
      this.context = null;
    }

    async getContext() {
      if (!this.context || this.context.state === 'closed') {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) throw new Error('Web Audio wird von diesem Browser nicht unterstützt.');
        this.context = new AudioContextClass();
      }

      if (this.context.state === 'suspended') await this.context.resume();
      return this.context;
    }

    async playNotes(notes, base = 36, together = false) {
      try {
        const context = await this.getContext();
        const start = context.currentTime + 0.04;

        notes.forEach((interval, index) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const time = start + (together ? 0 : index * 0.42);

          oscillator.type = 'triangle';
          oscillator.frequency.value = 440 * (2 ** (((base + interval) - 69) / 12));
          gain.gain.setValueAtTime(0.001, time);
          gain.gain.linearRampToValueAtTime(together ? 0.06 : 0.16, time + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, time + 0.39);

          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(time);
          oscillator.stop(time + 0.4);
        });
        announce('Tonbeispiel abgespielt.');
      } catch (error) {
        console.warn(error);
        announce('Audio konnte nicht gestartet werden. Tippe die Wiedergabe erneut an.', 'error');
      }
    }

    async playMetronome(pattern, bars = 1) {
      try {
        const context = await this.getContext();
        let time = context.currentTime + 0.04;

        for (let bar = 0; bar < bars; bar += 1) {
          for (const group of pattern) {
            for (let subdivision = 0; subdivision < group; subdivision += 1) {
              const oscillator = context.createOscillator();
              const gain = context.createGain();
              const accent = subdivision === 0;

              oscillator.type = 'sine';
              oscillator.frequency.value = accent ? 1000 : 500;
              gain.gain.setValueAtTime(0.13, time);
              gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
              oscillator.connect(gain);
              gain.connect(context.destination);
              oscillator.start(time);
              oscillator.stop(time + 0.09);
              time += 0.23;
            }
          }
        }
      } catch (error) {
        console.warn(error);
        announce('Metronom konnte nicht gestartet werden.', 'error');
      }
    }

    suspend() {
      if (this.context && this.context.state === 'running') {
        this.context.suspend().catch(() => {});
      }
    }
  }

  window.BassTheoryPhase1 = {
    STORAGE_KEY,
    STORAGE_VERSION,
    loadStats,
    saveStats,
    validateStats,
    announce,
    audio: new BassAudioController()
  };
})();
