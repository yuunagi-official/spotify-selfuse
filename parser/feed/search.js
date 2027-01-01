const label = "Spotify search: ";

// New sponsored sections can be much smaller than the old field-6 block.
function stripAds(buf) {
  let filtered = null;
  try {
    filtered = filterList(buf, section => {
      if (section.indexOf(97) < 0) return false;
      // Require a complete section message before discarding it.
      return parseFields(section).some(f => f.wire === 2 && hasTracker(payload(section, f)));
    });
  } catch (_) {
    // A valid legacy response can have an opaque field 1.
  }
  if (!option("legacySearch", true)) return filtered;
  return legacyBlocks(filtered || buf) || filtered;
}

// Only descend into payloads that parse as complete messages. Keep opaque bytes.
function legacyBlocks(buf, depth = 0) {
  const fields = parseFields(buf);
  let changed = false;
  const parts = fields.map((f) => {
    if (f.wire !== 2 || f.no === 1000) return f.raw;
    const data = buf.subarray(f.payloadStart, f.payloadEnd);
    if (f.no === 6 && data.length > 12000) {
      changed = true;
      removed++;
      return wrap(1000, data);
    }
    if (depth < 3 && data.length > 12000) {
      try {
        const inner = legacyBlocks(data, depth + 1);
        if (inner) {
          changed = true;
          return wrap(f.no, inner);
        }
      } catch (_) {
        /* Not a nested message. */
      }
    }
    return f.raw;
  });
  return changed ? concat(parts) : null;
}
