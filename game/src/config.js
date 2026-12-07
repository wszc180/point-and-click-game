// Tuning numbers for The Keeper's Light.
export const CONFIG = {
  width: 1280,
  height: 800,
  // The storm clock: the SS Meridian reaches the rocks when it hits zero.
  stormSeconds: 480,
  // Scripted (deterministic) time costs, seconds, used by ?shot / ?sim only.
  cost: { travel: 10, pickup: 5, examine: 2, puzzle: 15, unlock: 10 },
  score: {
    key: 20, cloth: 20, matches: 20, crank: 20, oilcan: 20,
    unlock: 30, fill: 50, clean: 50, light: 100, wind: 100,
    glass: 50, goldBonus: 100,
  },
  seed: 20261206,
};
