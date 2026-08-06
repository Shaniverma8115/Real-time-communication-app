// utils/gridLayout.js
// -----------------------------------------------------------------------
// Purpose: Returns Tailwind grid classes tuned for the current number of
// video tiles, so the layout looks intentional whether it's a 1-on-1
// call or a 6-person group call, instead of always using the same
// fixed column count regardless of how many people are actually in
// the room.
// -----------------------------------------------------------------------

export const getGridClasses = (tileCount) => {
  if (tileCount <= 1) return "grid-cols-1 max-w-2xl mx-auto";
  if (tileCount === 2) return "grid-cols-1 sm:grid-cols-2";
  if (tileCount <= 4) return "grid-cols-2";
  if (tileCount <= 6) return "grid-cols-2 sm:grid-cols-3";
  return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";
};