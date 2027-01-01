const label = "Spotify home: ";
const mainFeed = typeof $request !== "undefined" &&
  /^https:\/\/[^/?#]+\/casita\/v\d+\/home\/default\/?(?:[?#]|$)/.test($request.url);
const hidePodcasts = mainFeed && option("hidePodcasts", false);

function unwantedId(data) {
  if (data.length > 1024 || data[0] !== 115) return false;
  const id = String.fromCharCode.apply(null, data);
  if (!/^spotify:section:[\x20-\x7e]+\|/i.test(id)) return false;
  return /\|(?:hpto|[a-z0-9-]+-ad)$/i.test(id) ||
    (hidePodcasts && /\|podcast-recs(?:-[^|]*)?$/i.test(id));
}

function stripAds(buf) {
  return filterList(buf, section => {
    const fields = parseFields(section);
    return fields.some(f => {
      if (f.wire !== 2) return false;
      const data = payload(section, f);
      // Keep ordinary cards in these slots unless the ad tracker is present.
      if (f.no === 20 || f.no === 21) return hasTracker(data);
      if (f.no !== 1) return false;
      if (unwantedId(data)) return true;
      return data[0] === 10 && parseFields(data).some(id =>
        isMessage(id) && unwantedId(payload(data, id)));
    });
  });
}
