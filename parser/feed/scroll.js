const label = "Spotify scroll: ";

function isAd(section, flat) {
  const fields = parseFields(section);
  // A lyrics card can share a section with an ad slot.
  if (fields.some(f => f.no === 5 && f.wire === 2)) return false;
  return fields.some(f => f.no === 30 && f.wire === 2 &&
    (!flat || hasTracker(payload(section, f))));
}

function stripAds(buf) {
  const fields = parseFields(buf);
  if (fields.filter(isMessage).length < 2) return filterList(buf, section => isAd(section, false), fields);
  // A flat response has repeated cards at the root. Require both slot and tracker.
  const kept = fields.filter(f => !isMessage(f) || !isAd(payload(buf, f), true));
  if (kept.length === fields.length) return null;
  removed += fields.length - kept.length;
  return concat(kept.map(f => f.raw));
}
