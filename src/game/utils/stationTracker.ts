const unlocked = new Set<string>();

// Unlocks belong to one round. Separate tabs and restarts start fresh.
export const stationTracker = {
  isStationUnlocked: (type: string) => type === 'warehouse' || unlocked.has(type),
  unlockStation(type: string) {
    if (unlocked.has(type)) return;
    unlocked.add(type);
    window.dispatchEvent(new CustomEvent('stationUnlocked', { detail: type }));
  },
  resetStations() {
    unlocked.clear();
    window.dispatchEvent(new Event('stationReset'));
  },
};
