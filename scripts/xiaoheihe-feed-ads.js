// News and home feeds use different containers. Keep pagination, notices and feed order.
(function () {
  // UTF-16 length undercounts Chinese and emoji in QX's byte budget.
  function fits(text) {
    if (text.length <= 341333) return true;
    let bytes = 0;
    for (const char of text) {
      const n = char.codePointAt(0);
      bytes += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
      if (bytes > 1024000) return false;
    }
    return true;
  }
  function clean() {
    const status = $response.statusCode ?? $response.status ?? 200;
    const body = $response.body;
    if (!/^(?:HTTP\/[\d.]+\s+)?200(?:\s|$)/i.test(String(status)) ||
        typeof body !== "string" || body.length > 1024000 ||
        !/(?:content_type|ad_report)/.test(body)) return {};
    const data = JSON.parse(body);
    if (!data || data.error || Array.isArray(data)) return {};

    function isAd(card) {
      if (!card || typeof card !== "object") return false;
      if (card.content_type === 27 || card.content_type === "27") return true;
      const report = card.ad_report;
      // Empty placeholders also occur on ordinary content.
      if (typeof report === "string") return !/^(?:|null|\[\]|\{\}|0|false)$/i.test(report.trim());
      return !!report && typeof report === "object" && Object.keys(report).length > 0;
    }

    let changed = false;
    for (const page of [data.result, data]) {
      if (!page || !Array.isArray(page.links)) continue;
      const kept = page.links.filter(card => !isAd(card));
      if (kept.length !== page.links.length) {
        page.links = kept;
        changed = true;
      }
    }
    if (!changed) return {};
    const headers = {};
    for (const [key, value] of Object.entries($response.headers || {})) {
      if (!/^(?:content-length|content-encoding|transfer-encoding|etag|digest|content-md5|content-digest|repr-digest|last-modified)$/i.test(key))
        headers[key] = value;
    }
    const output = JSON.stringify(data);
    if (!fits(output)) return {};
    return { body: output, headers };
  }
  let result;
  try { result = clean(); } catch (_) { result = {}; }
  $done(result);
})();
