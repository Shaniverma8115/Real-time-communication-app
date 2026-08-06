// utils/generateRoomId.js
// -----------------------------------------------------------------------
// Purpose: Generates a short, URL-safe, Google-Meet-style room ID
// (e.g. "abc-defg-hij") instead of a raw MongoDB ObjectId, which makes
// meeting links shorter and easier to read/share/type.
// -----------------------------------------------------------------------

const crypto = require("crypto");

// Excludes visually-confusing characters (0/O, 1/l/I) so IDs are easy
// to read aloud or retype correctly.
const CHARS = "abcdefghjkmnpqrstuvwxyz23456789";

const randomSegment = (length) => {
  let segment = "";
  for (let i = 0; i < length; i++) {
    const index = crypto.randomInt(0, CHARS.length);
    segment += CHARS[index];
  }
  return segment;
};

/**
 * Returns a room ID in the form "xxx-xxxx-xxx", e.g. "kqp-mvbz-xhn".
 * Collision probability is extremely low (32^10 possibilities), but
 * the controller still double-checks uniqueness against the DB before
 * saving, just to be safe.
 */
const generateRoomId = () => {
  return `${randomSegment(3)}-${randomSegment(4)}-${randomSegment(3)}`;
};

module.exports = generateRoomId;
