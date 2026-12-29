(function () {
  try {
    if (Number($response.statusCode || $response.status || 200) !== 200)
      return $done({});
    const data = JSON.parse($response.body);
    const links = data && data.result && data.result.links;
    if (!Array.isArray(links)) return $done({});
    const kept = links.filter(
      (item) =>
        !item || (item.content_type !== 27 && item.content_type !== "27"),
    );
    if (kept.length === links.length) return $done({});
    data.result.links = kept;
    const headers = {};
    for (const [key, value] of Object.entries($response.headers || {})) {
      if (
        !/^(content-length|content-encoding|transfer-encoding|etag|digest|content-md5)$/i.test(
          key,
        )
      )
        headers[key] = value;
    }
    $done({ body: JSON.stringify(data), headers });
  } catch (_) {
    $done({});
  }
})();
