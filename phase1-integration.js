/* Phase-1 integration for the existing app.js implementation. */
(() => {
  'use strict';

  const storageKey = 'bta';
  const phase1 = window.BassTheoryPhase1;

  if (phase1) {
    phase1.loadStats();

    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key !== storageKey) return originalSetItem.call(this, key, value);

      try {
        const parsed = typeof value === 'string' ? JSON.parse(value) : null;
        const safe = phase1.validateStats(parsed);
        return originalSetItem.call(this, key, JSON.stringify(safe));
      } catch (error) {
        return originalSetItem.call(this, key, JSON.stringify(phase1.validateStats(null)));
      }
    };
  }

  if (phase1) {
    window.play = function(notes, base = 36 + window.root, together = false) {
      return phase1.audio.playNotes(notes, base, together);
    };

    window.beat = function() {
      const patterns = window.patterns;
      const index = window.ri;
      if (!Array.isArray(patterns) || !patterns[index]) return;
      return phase1.audio.playMetronome(patterns[index][1], 3);
    };
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && phase1) phase1.audio.suspend();
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(error => {
        console.warn('Service Worker konnte nicht registriert werden.', error);
      });
    });
  }
})();
