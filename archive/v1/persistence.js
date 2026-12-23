(function () {
  "use strict";
  const KEY = "clops-demo-save-v2";
  const VERSION = 2;
  const defaults = () => ({
    version: VERSION,
    unlocked: 1,
    results: {},
    settings: { music: 0.35, effects: 0.7, muted: false, reducedEffects: false, speed: 1 },
    stats: { sessions: 0, levels: {} },
  });

  function load() {
    let data;
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (_) { data = null; }
    if (!data || data.version !== VERSION) {
      const legacy = safelyRead("clops-save");
      data = defaults();
      if (legacy && Number.isFinite(legacy.unlocked)) data.unlocked = Math.max(1, Math.min(20, legacy.unlocked));
    }
    const base = defaults();
    return {
      ...base,
      ...data,
      unlocked: Math.max(1, Math.min(20, Number(data.unlocked) || 1)),
      results: data.results && typeof data.results === "object" ? data.results : {},
      settings: { ...base.settings, ...(data.settings || {}) },
      stats: { ...base.stats, ...(data.stats || {}), levels: data.stats?.levels || {} },
    };
  }

  function safelyRead(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } }
  function write(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (_) { return false; } }
  function resetProgress(data) { const fresh = defaults(); data.unlocked = fresh.unlocked; data.results = {}; write(data); }
  function resetStats(data) { data.stats = defaults().stats; write(data); }
  function levelStat(data, id) {
    if (!data.stats.levels[id]) data.stats.levels[id] = { starts: 0, attempts: 0, restarts: 0, completions: 0, bestSaved: 0, bestStars: 0, activeSeconds: 0, scrollsRemaining: 0 };
    return data.stats.levels[id];
  }
  function exportSummary(data) {
    return JSON.stringify({ exportedAt: new Date().toISOString(), version: VERSION, unlocked: data.unlocked, results: data.results, playtest: data.stats }, null, 2);
  }
  window.ClopsSave = { load, write, resetProgress, resetStats, levelStat, exportSummary, key: KEY };
})();
