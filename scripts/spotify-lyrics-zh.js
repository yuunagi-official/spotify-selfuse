(function () {
  var CONFIG = {
    targetLang: "zh-CN",
    altLangCode: "zh",
    mode: "alternatives",
    preferHuman: true,
    maxBatchLines: 50,
    maxBatchBytes: 3200,
    metaTimeoutMs: 1800,
    extSearchTimeoutMs: 1800,
    extLyricTimeoutMs: 1800,
    timeoutMs: 4000,
    fallbackTimeoutMs: 3200,
    minHighConfRatio: 0.35,
    minMatchRatio: 0.60,
    cacheMaxEntries: 3,
    cacheKey: "spotify_lyrics_zh_cache_v2",
    debug: false
  };

  try {
    var rawArg = (typeof $argument === "undefined" || $argument === null) ? "" : String($argument).trim();
    if (rawArg) {
      if (rawArg.charAt(0) === "{") {
        var parsedArg = JSON.parse(rawArg);
        if (parsedArg && typeof parsedArg === "object") {
          if (parsedArg.mode === "inline" || parsedArg.mode === "alternatives") CONFIG.mode = parsedArg.mode;
          if (parsedArg.preferHuman === false || parsedArg.preferHuman === "false" || parsedArg.preferHuman === 0) CONFIG.preferHuman = false;
          if (parsedArg.debug === true || parsedArg.debug === "true" || parsedArg.debug === 1) CONFIG.debug = true;
          if (typeof parsedArg.altLangCode === "string" && parsedArg.altLangCode) CONFIG.altLangCode = parsedArg.altLangCode;
        }
      } else {
        var pairs = rawArg.split("&");
        for (var ai = 0; ai < pairs.length; ai++) {
          var kv = pairs[ai].split("=");
          var k = decodeURIComponent(kv[0] || "").trim();
          var v = decodeURIComponent(kv.slice(1).join("=") || "").trim();
          if (k === "mode" && (v === "inline" || v === "alternatives")) CONFIG.mode = v;
          if (k === "preferHuman") CONFIG.preferHuman = !(v === "false" || v === "0");
          if (k === "debug") CONFIG.debug = (v === "true" || v === "1");
          if (k === "altLangCode" && v) CONFIG.altLangCode = v;
        }
      }
    }
  } catch (e) {}

  // Quantumult X exposes script URL fragment parameters as strings here.
  var variables = typeof $environment !== "undefined" && $environment && $environment.variables;
  if (variables && typeof variables === "object" && !Array.isArray(variables)) {
    if (variables.mode === "inline" || variables.mode === "alternatives") CONFIG.mode = variables.mode;
    if (variables.preferHuman === "0" || variables.preferHuman === "false") CONFIG.preferHuman = false;
    if (variables.preferHuman === "1" || variables.preferHuman === "true") CONFIG.preferHuman = true;
    if (variables.timeoutMs === "2500" || variables.timeoutMs === "4000" || variables.timeoutMs === "6000") {
      CONFIG.timeoutMs = Number(variables.timeoutMs);
    }
  }

  function log(msg) {
    if (CONFIG.debug) {
      try { console.log("[spotify-lyrics-zh] " + msg); } catch (e) {}
    }
  }

  // Bound the cumulative cost of sequential lookups, not just each request.
  var deadline = Date.now() + 9000;
  var finished = false;
  function finish(payload) {
    if (finished) return;
    finished = true;
    if (payload && (payload.bodyBytes || payload.body)) {
      var size = payload.bodyBytes ? payload.bodyBytes.byteLength :
        (typeof payload.body === "string" ? utf8Encode(payload.body).length : payload.body.byteLength);
      if (size > 1024000) return $done({});
      var headers = {};
      var src = $response.headers || {};
      Object.keys(src).forEach(function(k) {
        if (!/^(?:content-length|content-encoding|transfer-encoding|etag|digest|content-md5)$/i.test(k)) headers[k] = src[k];
      });
      payload.headers = headers;
    }
    $done(payload || {});
  }

  function parseStatusCode(obj, fallback) {
    if (!obj || typeof obj !== "object") return fallback;
    if (obj.statusCode != null) return /^\d{3}$/.test(String(obj.statusCode)) ? Number(obj.statusCode) : 0;
    if (typeof obj.status === "number") return obj.status;
    if (typeof obj.status === "string") {
      var m = obj.status.match(/\b(\d{3})\b/);
      if (m) return parseInt(m[1], 10);
    }
    return fallback;
  }

  function getStatusCode() {
    return (typeof $response === "undefined" || !$response) ? 0 : parseStatusCode($response, 200);
  }

  function getHeader(headers, name) {
    if (!headers || typeof headers !== "object") return "";
    var target = name.toLowerCase();
    for (var k in headers) {
      if (Object.prototype.hasOwnProperty.call(headers, k) && String(k).toLowerCase() === target) {
        return String(headers[k] || "");
      }
    }
    return "";
  }

  function isArrayBufferLike(v) {
    return !!v && (v instanceof ArrayBuffer || Object.prototype.toString.call(v) === "[object ArrayBuffer]");
  }

  function readResponseBytes() {
    var bb = (typeof $response !== "undefined" && $response) ? $response.bodyBytes : null;
    if (bb) {
      if (isArrayBufferLike(bb)) return new Uint8Array(bb);
      if (ArrayBuffer.isView(bb)) return new Uint8Array(bb.buffer, bb.byteOffset || 0, bb.byteLength);
    }
    var body = (typeof $response !== "undefined" && $response) ? $response.body : null;
    if (body instanceof Uint8Array) return body;
    if (isArrayBufferLike(body)) return new Uint8Array(body);
    return null;
  }

  function doneBinary(bytes) {
    var ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    if (typeof $task !== "undefined") {
      finish({ bodyBytes: ab });
    } else {
      finish({ body: bytes });
    }
  }

  function utf8Encode(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var cp = str.charCodeAt(i);
      if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < str.length) {
        var lo = str.charCodeAt(i + 1);
        if (lo >= 0xdc00 && lo <= 0xdfff) {
          cp = 0x10000 + ((cp - 0xd800) << 10) + (lo - 0xdc00);
          i++;
        }
      }
      if (cp < 0x80) {
        out.push(cp);
      } else if (cp < 0x800) {
        out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
      } else if (cp < 0x10000) {
        out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else {
        out.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
      }
    }
    return new Uint8Array(out);
  }

  function utf8Decode(bytes) {
    var out = [];
    var i = 0;
    var len = bytes.length;
    while (i < len) {
      var b0 = bytes[i++];
      if (b0 < 0x80) {
        out.push(String.fromCharCode(b0));
      } else if ((b0 & 0xe0) === 0xc0 && i < len) {
        var b1 = bytes[i++];
        out.push(String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f)));
      } else if ((b0 & 0xf0) === 0xe0 && i + 1 < len) {
        var c1 = bytes[i++];
        var c2 = bytes[i++];
        out.push(String.fromCharCode(((b0 & 0x0f) << 12) | ((c1 & 0x3f) << 6) | (c2 & 0x3f)));
      } else if ((b0 & 0xf8) === 0xf0 && i + 2 < len) {
        var d1 = bytes[i++];
        var d2 = bytes[i++];
        var d3 = bytes[i++];
        var cp = ((b0 & 0x07) << 18) | ((d1 & 0x3f) << 12) | ((d2 & 0x3f) << 6) | (d3 & 0x3f);
        cp -= 0x10000;
        out.push(String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff)));
      } else {
        out.push("\ufffd");
      }
    }
    return out.join("");
  }

  var B64_LOOKUP = (function () {
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var tbl = new Int16Array(128);
    for (var i = 0; i < 128; i++) tbl[i] = -1;
    for (var j = 0; j < chars.length; j++) tbl[chars.charCodeAt(j)] = j;
    return tbl;
  })();

  function base64DecodeUtf8(b64) {
    if (!b64 || typeof b64 !== "string") return "";
    var out = [];
    var buf = 0;
    var bits = 0;
    for (var i = 0; i < b64.length; i++) {
      var code = b64.charCodeAt(i);
      if (code === 61) break;
      if (code >= 128) continue;
      var val = B64_LOOKUP[code];
      if (val < 0) continue;
      buf = (buf << 6) | val;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        out.push((buf >> bits) & 0xff);
      }
    }
    return utf8Decode(new Uint8Array(out));
  }

  function decodeHtmlEntities(s) {
    if (!s) return "";
    return String(s)
      .replace(/&apos;|&#39;|&#x27;/gi, "'")
      .replace(/&quot;|&#34;/gi, '"')
      .replace(/&lt;|&#60;/gi, "<")
      .replace(/&gt;|&#62;/gi, ">")
      .replace(/&nbsp;/gi, " ")
      .replace(/&ldquo;/gi, "\u201c")
      .replace(/&rdquo;/gi, "\u201d")
      .replace(/&mdash;/gi, "\u2014")
      .replace(/&hellip;/gi, "\u2026")
      .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(parseInt(n, 10)); })
      .replace(/&amp;/gi, "&");
  }

  function readVarint(buf, pos) {
    var val = 0;
    var shift = 0;
    for (var n = 0; n < 10; n++) {
      if (pos >= buf.length) throw new Error("truncated varint");
      var b = buf[pos++];
      if (n === 9 && b > 1) throw new Error("invalid varint");
      if (shift >= 53 || (shift === 49 && (b & 0x7f) > 15)) throw new Error("unsafe varint");
      val += (b & 0x7f) * Math.pow(2, shift);
      if ((b & 0x80) === 0) return { value: val, pos: pos };
      shift += 7;
    }
    throw new Error("varint overflow");
  }

  function skipVarint(buf, pos) {
    for (var n = 0; n < 10; n++) {
      if (pos >= buf.length) throw new Error("truncated varint");
      var b = buf[pos++];
      if (n === 9 && b > 1) throw new Error("invalid varint");
      if ((b & 0x80) === 0) return pos;
    }
    throw new Error("varint overflow");
  }

  function writeVarint(val) {
    var out = [];
    while (val >= 0x80) {
      out.push((val % 0x80) | 0x80);
      val = Math.floor(val / 0x80);
    }
    out.push(val);
    return new Uint8Array(out);
  }

  function concatBytes(chunks) {
    var total = 0;
    for (var i = 0; i < chunks.length; i++) total += chunks[i].length;
    var out = new Uint8Array(total);
    var offset = 0;
    for (var j = 0; j < chunks.length; j++) {
      out.set(chunks[j], offset);
      offset += chunks[j].length;
    }
    return out;
  }

  function encodeVarintField(fieldNo, val) {
    return concatBytes([writeVarint(fieldNo * 8 + 0), writeVarint(val)]);
  }

  function encodeLengthDelimited(fieldNo, payload) {
    return concatBytes([writeVarint(fieldNo * 8 + 2), writeVarint(payload.length), payload]);
  }

  function encodeStringField(fieldNo, str) {
    return encodeLengthDelimited(fieldNo, utf8Encode(str));
  }

  function parseMessageFields(buf) {
    var fields = [];
    var pos = 0;
    var len = buf.length;
    while (pos < len) {
      var start = pos;
      var tag = readVarint(buf, pos);
      pos = tag.pos;
      var wireType = tag.value % 8;
      var fieldNo = Math.floor(tag.value / 8);
      if (fieldNo <= 0 || fieldNo > 0x1fffffff || fields.length >= 32768) throw new Error("invalid or excessive fields");
      var valueStart = pos;
      var valueEnd = pos;
      if (wireType === 0) {
        pos = skipVarint(buf, pos);
        valueEnd = pos;
      } else if (wireType === 1) {
        pos += 8;
        if (pos > len) throw new Error("truncated fixed64");
        valueEnd = pos;
      } else if (wireType === 2) {
        var l = readVarint(buf, pos);
        valueStart = l.pos;
        valueEnd = valueStart + l.value;
        if (valueEnd > len) throw new Error("truncated length-delimited field " + fieldNo);
        pos = valueEnd;
      } else if (wireType === 5) {
        pos += 4;
        if (pos > len) throw new Error("truncated fixed32");
        valueEnd = pos;
      } else {
        throw new Error("unsupported wire type " + wireType);
      }
      fields.push({
        fieldNo: fieldNo,
        wireType: wireType,
        start: start,
        end: pos,
        valueStart: valueStart,
        valueEnd: valueEnd,
        raw: buf.subarray(start, pos),
        value: buf.subarray(valueStart, valueEnd)
      });
    }
    return fields;
  }

  function parseLyricsLine(lineBytes) {
    var fields = parseMessageFields(lineBytes);
    var startTimeMs = 0;
    var words = "";
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.fieldNo === 1 && f.wireType === 0) startTimeMs = readVarint(f.value, 0).value;
      else if (f.fieldNo === 2 && f.wireType === 2) words = utf8Decode(f.value);
    }
    return { startTimeMs: startTimeMs, words: words };
  }

  function rewriteLyricsLineInline(lineBytes, newWords) {
    var fields = parseMessageFields(lineBytes);
    var chunks = [];
    var wroteWords = false;
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.fieldNo === 3) continue;
      if (f.fieldNo === 2 && f.wireType === 2) {
        if (!wroteWords) {
          chunks.push(encodeStringField(2, newWords));
          wroteWords = true;
        }
        continue;
      }
      chunks.push(f.raw);
    }
    if (!wroteWords) chunks.push(encodeStringField(2, newWords));
    return concatBytes(chunks);
  }

  function parseAlternative(altBytes) {
    var fields = parseMessageFields(altBytes);
    var language = "";
    var lines = [];
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (f.fieldNo === 1 && f.wireType === 2) language = utf8Decode(f.value);
      else if (f.fieldNo === 2 && f.wireType === 2) lines.push(utf8Decode(f.value));
    }
    return { language: language, lines: lines };
  }

  function encodeAlternative(language, lines) {
    var chunks = [];
    if (language) chunks.push(encodeStringField(1, language));
    for (var i = 0; i < lines.length; i++) {
      chunks.push(encodeStringField(2, typeof lines[i] === "string" ? lines[i] : ""));
    }
    return concatBytes(chunks);
  }

  function isChineseLanguageTag(lang) {
    if (!lang) return false;
    return /^(?:z\d+|zh(?:[-_][a-z0-9]+)*|cmn|yue)$/i.test(String(lang).trim());
  }

  function isSimplifiedChineseAltTag(lang) {
    if (!lang) return false;
    return /^zh(?:[-_](?:cn|sg|hans(?:[-_](?:cn|sg))?))?$/i.test(String(lang).trim());
  }

  function isChineseLyrics(language, wordsList) {
    var lang = String(language || "").trim().toLowerCase();
    if (isChineseLanguageTag(lang)) return true;
    if (lang === "ja" || lang === "ko") return false;

    var kana = 0;
    var hangul = 0;
    var cjk = 0;
    var otherLetters = 0;
    for (var i = 0; i < wordsList.length; i++) {
      var s = wordsList[i] || "";
      for (var j = 0; j < s.length; j++) {
        var c = s.charCodeAt(j);
        if ((c >= 0x3040 && c <= 0x30ff) || (c >= 0x31f0 && c <= 0x31ff)) {
          kana++;
        } else if ((c >= 0xac00 && c <= 0xd7af) || (c >= 0x1100 && c <= 0x11ff) || (c >= 0x3130 && c <= 0x318f)) {
          hangul++;
        } else if ((c >= 0x4e00 && c <= 0x9fff) || (c >= 0x3400 && c <= 0x4dbf)) {
          cjk++;
        } else if (
          (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) ||
          (c >= 0x00c0 && c <= 0x024f) || (c >= 0x0370 && c <= 0x052f) ||
          (c >= 0x0600 && c <= 0x06ff) || (c >= 0x0900 && c <= 0x097f) ||
          (c >= 0x0e00 && c <= 0x0e7f)
        ) {
          otherLetters++;
        }
      }
    }
    if (kana > 0 || hangul > 0) return false;
    if (cjk >= 8 && (cjk / (cjk + otherLetters)) >= 0.5) return true;
    return false;
  }

  var HAS_LETTER_RE = /[A-Za-z\u00c0-\u024f\u0370-\u052f\u0600-\u06ff\u0900-\u097f\u0e00-\u0e7f\u1100-\u11ff\u3040-\u30ff\u3130-\u318f\u3400-\u9fff\uac00-\ud7af]/;
  var HAS_CJK_RE = /[\u4e00-\u9fff\u3400-\u4dbf]/;

  function isTranslatableLine(line) {
    var s = String(line || "").trim();
    if (!s) return false;
    return HAS_LETTER_RE.test(s);
  }

  function extractTrackId(url) {
    var m = String(url || "").match(/\/color-lyrics\/v2\/track\/([A-Za-z0-9]+)/);
    return m ? m[1] : "";
  }

  function computeLinesSig(wordsList) {
    var h = 5381;
    for (var i = 0; i < wordsList.length; i++) {
      var s = wordsList[i] || "";
      for (var j = 0; j < s.length; j++) {
        h = (((h << 5) + h) ^ s.charCodeAt(j)) >>> 0;
      }
      h = (((h << 5) + h) ^ 10) >>> 0;
    }
    return wordsList.length + "_" + h.toString(36);
  }

  function readCache(cacheId) {
    if (!cacheId || typeof $prefs === "undefined") return null;
    try {
      var raw = $prefs.valueForKey(CONFIG.cacheKey);
      if (!raw) return null;
      var store = JSON.parse(raw);
      if (!store || typeof store !== "object" || !Array.isArray(store.order) || !store.items) return null;
      var hit = store.items[cacheId];
      if (!Array.isArray(hit) || !hit.every(function (line) { return typeof line === "string"; })) return null;
      return hit;
    } catch (e) {
      return null;
    }
  }

  function writeCache(cacheId, translatedLines) {
    if (!cacheId || typeof $prefs === "undefined") return;
    try {
      var store = { order: [], items: {} };
      var raw = $prefs.valueForKey(CONFIG.cacheKey);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.order) && parsed.items && typeof parsed.items === "object") {
          store = parsed;
        }
      }
      var idx = store.order.indexOf(cacheId);
      if (idx !== -1) store.order.splice(idx, 1);
      store.order.push(cacheId);
      store.items[cacheId] = translatedLines;
      while (store.order.length > CONFIG.cacheMaxEntries) {
        var oldest = store.order.shift();
        delete store.items[oldest];
      }
      $prefs.setValueForKey(JSON.stringify(store), CONFIG.cacheKey);
    } catch (e) {}
  }

  function httpRequest(opts) {
    var method = (opts.method || "GET").toUpperCase();
    var timeoutMs = Math.min(opts.timeoutMs || 3500, deadline - Date.now());
    if (finished || timeoutMs < 100) return Promise.reject(new Error("lookup budget exhausted"));
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        reject(new Error("request timeout"));
      }, timeoutMs);

      function ok(res) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(res);
      }

      function fail(err) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      }

      if (typeof $task !== "undefined" && typeof $task.fetch === "function") {
        var qxReq = { url: opts.url, method: method, headers: opts.headers || {} };
        if (getHeader(qxReq.headers, "authorization")) qxReq.opts = {redirection: false};
        if (opts.body !== undefined && method !== "GET" && method !== "HEAD") qxReq.body = opts.body;
        $task.fetch(qxReq).then(function (resp) {
          ok({
            status: parseStatusCode(resp, 0),
            body: (resp && typeof resp.body === "string") ? resp.body : ""
          });
        }, function (err) {
          fail(err instanceof Error ? err : new Error(String((err && err.error) || err || "fetch failed")));
        });
      } else if (typeof $httpClient !== "undefined") {
        var fn = method === "POST" ? $httpClient.post : $httpClient.get;
        var hcReq = { url: opts.url, headers: opts.headers || {} };
        if (opts.body !== undefined && method !== "GET" && method !== "HEAD") hcReq.body = opts.body;
        fn.call($httpClient, hcReq, function (err, resp, data) {
          if (err) fail(new Error(String(err)));
          else ok({ status: parseStatusCode(resp, 0), body: data || "" });
        });
      } else {
        fail(new Error("no http client"));
      }
    });
  }

  var MOBILE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

  var DEFAULT_FORM_HEADERS = {
    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
    "Accept": "application/json, */*",
    "User-Agent": MOBILE_UA
  };

  // --- Track Metadata Retrieval (Spotify API with embed fallback) ---

  function fetchSpotifyTrackMetaApi(trackId) {
    var reqHeaders = (typeof $request !== "undefined" && $request && $request.headers) ? $request.headers : null;
    var auth = getHeader(reqHeaders, "authorization");
    if (!auth) return Promise.resolve(null);

    var headers = {
      "Authorization": auth,
      "Accept": "application/json",
      "User-Agent": getHeader(reqHeaders, "user-agent") || MOBILE_UA
    };
    var clientToken = getHeader(reqHeaders, "client-token");
    if (clientToken) headers["client-token"] = clientToken;

    return httpRequest({
      url: "https://api.spotify.com/v1/tracks?ids=" + encodeURIComponent(trackId),
      method: "GET",
      headers: headers,
      timeoutMs: CONFIG.metaTimeoutMs
    }).then(function (res) {
      if (res.status !== 200 || !res.body) return null;
      var data = JSON.parse(res.body);
      var track = data && Array.isArray(data.tracks) ? data.tracks[0] : null;
      if (!track || !track.name) return null;
      var artists = [];
      if (Array.isArray(track.artists)) {
        for (var i = 0; i < track.artists.length; i++) {
          if (track.artists[i] && track.artists[i].name) artists.push(String(track.artists[i].name));
        }
      }
      return {
        id: trackId,
        name: String(track.name),
        artists: artists,
        durationMs: typeof track.duration_ms === "number" ? track.duration_ms : 0
      };
    }).catch(function () { return null; });
  }

  function fetchSpotifyTrackMetaEmbed(trackId) {
    return httpRequest({
      url: "https://open.spotify.com/embed/track/" + encodeURIComponent(trackId),
      method: "GET",
      headers: { "User-Agent": MOBILE_UA, "Accept": "text/html,*/*" },
      timeoutMs: CONFIG.metaTimeoutMs
    }).then(function (res) {
      if (res.status !== 200 || !res.body) return null;
      var m = res.body.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
      if (!m) return null;
      var data = JSON.parse(m[1]);
      var entity = data && data.props && data.props.pageProps && data.props.pageProps.state &&
        data.props.pageProps.state.data && data.props.pageProps.state.data.entity;
      if (!entity || (!entity.name && !entity.title)) return null;
      var artists = [];
      if (Array.isArray(entity.artists)) {
        for (var i = 0; i < entity.artists.length; i++) {
          if (entity.artists[i] && entity.artists[i].name) artists.push(String(entity.artists[i].name));
        }
      }
      return {
        id: trackId,
        name: String(entity.name || entity.title),
        artists: artists,
        durationMs: typeof entity.duration === "number" ? entity.duration : 0
      };
    }).catch(function () { return null; });
  }

  function getTrackMeta(trackId) {
    if (!trackId) return Promise.resolve(null);
    return fetchSpotifyTrackMetaApi(trackId).then(function (meta) {
      if (meta) return meta;
      return fetchSpotifyTrackMetaEmbed(trackId);
    });
  }

  // --- Text Normalization & Similarity ---

  function cleanTrackTitle(title) {
    var s = String(title || "").trim();
    s = s.replace(/\s*[-–—]\s*(?:\d{4}\s*)?(?:remaster(?:ed)?|mono|stereo|single\s+version|album\s+version|radio\s+edit|deluxe|bonus\s+track|from\s+["“].*["”]).*$/i, "");
    s = s.replace(/\s*[\(\[]\s*(?:feat\.?|ft\.?|with|remaster(?:ed)?|\d{4}\s*remaster(?:ed)?|radio\s+edit|single\s+version|album\s+version|from\s+[^\)\]]*)[^\)\]]*[\)\]]/gi, "");
    return s.trim() || String(title || "").trim();
  }

  function normText(s) {
    if (!s) return "";
    var str = String(s).toLowerCase();
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c >= 0xff01 && c <= 0xff5e) c -= 0xfee0;
      if (
        (c >= 0x30 && c <= 0x39) ||
        (c >= 0x61 && c <= 0x7a) ||
        (c >= 0x00c0 && c <= 0x024f) ||
        (c >= 0x0370 && c <= 0x052f) ||
        (c >= 0x0600 && c <= 0x06ff) ||
        (c >= 0x0900 && c <= 0x097f) ||
        (c >= 0x0e00 && c <= 0x0e7f) ||
        (c >= 0x1100 && c <= 0x11ff) ||
        (c >= 0x3040 && c <= 0x30ff) ||
        (c >= 0x3130 && c <= 0x318f) ||
        (c >= 0x3400 && c <= 0x9fff) ||
        (c >= 0xac00 && c <= 0xd7af)
      ) {
        out.push(String.fromCharCode(c));
      }
    }
    return out.join("");
  }

  function diceSimilarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    if (a.length < 2 || b.length < 2) {
      return (a.indexOf(b) !== -1 || b.indexOf(a) !== -1) ? 0.8 : 0;
    }
    var counts = Object.create(null);
    var totalA = a.length - 1;
    for (var i = 0; i < totalA; i++) {
      var bg = a.slice(i, i + 2);
      counts[bg] = (counts[bg] || 0) + 1;
    }
    var overlap = 0;
    var totalB = b.length - 1;
    for (var j = 0; j < totalB; j++) {
      var bg2 = b.slice(j, j + 2);
      if (counts[bg2] > 0) {
        counts[bg2]--;
        overlap++;
      }
    }
    return (2 * overlap) / (totalA + totalB);
  }

  var VERSION_TAG_RE = /\b(?:live|remix|cover|acoustic|instrumental|karaoke|dj|sped\s*up|slowed)\b|翻唱|伴奏|纯音乐|现场/i;

  function scoreSearchCandidate(cand, meta) {
    var spotClean = normText(cleanTrackTitle(meta.name));
    var spotFull = normText(meta.name);
    var candClean = normText(cleanTrackTitle(cand.name));
    var candFull = normText(cand.name);
    var score = 0;

    if (spotClean && candClean) {
      if (spotClean === candClean || spotFull === candFull) score += 60;
      else if (candClean.indexOf(spotClean) !== -1 || spotClean.indexOf(candClean) !== -1) score += 38;
      else score += Math.round(diceSimilarity(spotClean, candClean) * 40);
    }

    var artistHit = false;
    var spotArtists = meta.artists || [];
    var candArtists = cand.artists || [];
    for (var i = 0; i < spotArtists.length && !artistHit; i++) {
      var sa = normText(spotArtists[i]);
      if (!sa) continue;
      for (var j = 0; j < candArtists.length; j++) {
        var ca = normText(candArtists[j]);
        if (!ca) continue;
        if (sa === ca || sa.indexOf(ca) !== -1 || ca.indexOf(sa) !== -1) {
          artistHit = true;
          break;
        }
      }
    }
    if (artistHit) score += 35;

    if (meta.durationMs > 0 && cand.durationMs > 0) {
      var diff = Math.abs(cand.durationMs - meta.durationMs);
      if (diff <= 5000) score += 25;
      else if (diff <= 12000) score += 15;
      else if (diff <= 25000) score += 5;
      else if (diff > 40000) score -= 30;
    }

    var spotHasTag = VERSION_TAG_RE.test(meta.name);
    var candHasTag = VERSION_TAG_RE.test(cand.name);
    if (!spotHasTag && candHasTag) score -= 35;

    return score;
  }

  // --- LRC Parsing & External Source Fetching (NetEase + QQ Music) ---

  var LRC_NOISE_RE = /^(?:\/\/|qq音乐享有本翻译作品的著作权|作?[词曲]\s*[:：]|编曲\s*[:：]|制作人?\s*[:：]|混音\s*[:：]|母带\s*[:：]|录音\s*[:：]|和声\s*[:：]|翻译\s*[:：]|译者\s*[:：]|校对\s*[:：]|统筹\s*[:：]|监制\s*[:：]|出品\s*[:：]|lyrics\s*by\s*[:：]|composed\s*by\s*[:：]|produced\s*by\s*[:：]|arranged\s*by\s*[:：])/i;

  function parseLrc(lrcText) {
    if (!lrcText || typeof lrcText !== "string") return [];
    var decoded = decodeHtmlEntities(lrcText);
    var rawLines = decoded.split(/\r?\n/);
    var offsetMs = 0;
    var items = [];

    for (var i = 0; i < rawLines.length; i++) {
      var line = rawLines[i].trim();
      if (!line) continue;
      var offMatch = line.match(/^\[offset\s*:\s*([+-]?\d+)\s*\]$/i);
      if (offMatch) {
        offsetMs = parseInt(offMatch[1], 10) || 0;
        continue;
      }

      var tsRegex = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
      var timestamps = [];
      var m;
      var lastIndex = 0;
      while ((m = tsRegex.exec(line)) !== null) {
        var min = parseInt(m[1], 10) || 0;
        var sec = parseInt(m[2], 10) || 0;
        var ms = m[3] ? Math.round(parseFloat("0." + m[3]) * 1000) : 0;
        timestamps.push(Math.max(0, min * 60000 + sec * 1000 + ms - offsetMs));
        lastIndex = tsRegex.lastIndex;
      }
      if (timestamps.length === 0) continue;

      var text = line.slice(lastIndex).trim();
      for (var t = 0; t < timestamps.length; t++) {
        items.push({ timeMs: timestamps[t], text: text });
      }
    }

    items.sort(function (a, b) { return a.timeMs - b.timeMs; });
    return items;
  }

  function isNoiseText(text) {
    var s = String(text || "").trim();
    if (!s) return true;
    return LRC_NOISE_RE.test(s);
  }

  function pairExternalLyrics(origLrc, transLrc) {
    var origItems = parseLrc(origLrc);
    var transItems = parseLrc(transLrc);
    if (origItems.length === 0 || transItems.length === 0) return [];

    var usedTrans = new Uint8Array(transItems.length);
    var pairs = [];
    for (var i = 0; i < origItems.length; i++) {
      var o = origItems[i];
      if (!isTranslatableLine(o.text) || isNoiseText(o.text)) continue;

      var bestIdx = -1;
      var bestDelta = 151;
      for (var j = 0; j < transItems.length; j++) {
        if (usedTrans[j]) continue;
        var delta = Math.abs(transItems[j].timeMs - o.timeMs);
        if (delta < bestDelta) {
          bestDelta = delta;
          bestIdx = j;
          if (delta === 0) break;
        } else if (transItems[j].timeMs - o.timeMs > 150) {
          break;
        }
      }
      if (bestIdx === -1) continue;
      usedTrans[bestIdx] = 1;

      var transText = transItems[bestIdx].text;
      if (isNoiseText(transText) || !HAS_CJK_RE.test(transText)) continue;
      pairs.push({
        timeMs: o.timeMs,
        orig: o.text,
        normOrig: normText(o.text),
        trans: transText
      });
    }
    return pairs;
  }

  function fetchNeteasePairs(meta) {
    var query = cleanTrackTitle(meta.name) + (meta.artists && meta.artists[0] ? (" " + meta.artists[0]) : "");
    return httpRequest({
      url: "https://music.163.com/api/cloudsearch/pc",
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Referer": "https://music.163.com",
        "Cookie": "os=ios; __remember_me=true",
        "User-Agent": MOBILE_UA
      },
      body: "type=1&limit=5&offset=0&s=" + encodeURIComponent(query),
      timeoutMs: CONFIG.extSearchTimeoutMs
    }).then(function (res) {
      if (res.status !== 200 || !res.body) return null;
      var data = JSON.parse(res.body);
      var songs = data && data.result && Array.isArray(data.result.songs) ? data.result.songs : [];
      if (songs.length === 0) return null;

      var scored = [];
      for (var i = 0; i < songs.length; i++) {
        var s = songs[i];
        if (!s || !s.id) continue;
        var cand = {
          id: s.id,
          name: String(s.name || ""),
          artists: Array.isArray(s.ar) ? s.ar.map(function (a) { return String((a && a.name) || ""); }) : [],
          durationMs: typeof s.dt === "number" ? s.dt : 0
        };
        scored.push({ cand: cand, score: scoreSearchCandidate(cand, meta) });
      }
      scored.sort(function (a, b) { return b.score - a.score; });

      var top = [];
      for (var k = 0; k < scored.length && top.length < 2; k++) {
        if (scored[k].score >= 20) top.push(scored[k].cand);
      }
      if (top.length === 0) return null;

      function tryCandidate(idx) {
        if (idx >= top.length) return Promise.resolve(null);
        return httpRequest({
          url: "https://music.163.com/api/song/lyric?id=" + encodeURIComponent(String(top[idx].id)) + "&lv=-1&tv=-1",
          method: "GET",
          headers: { "Referer": "https://music.163.com", "User-Agent": MOBILE_UA },
          timeoutMs: CONFIG.extLyricTimeoutMs
        }).then(function (lr) {
          if (lr.status === 200 && lr.body) {
            var lj = JSON.parse(lr.body);
            var origLrc = lj && lj.lrc && lj.lrc.lyric ? lj.lrc.lyric : "";
            var transLrc = lj && lj.tlyric && lj.tlyric.lyric ? lj.tlyric.lyric : "";
            var pairs = pairExternalLyrics(origLrc, transLrc);
            if (pairs.length >= 3) return { source: "NetEase", pairs: pairs };
          }
          return tryCandidate(idx + 1);
        }).catch(function () { return tryCandidate(idx + 1); });
      }

      return tryCandidate(0);
    }).catch(function () { return null; });
  }

  function fetchQQPairs(meta) {
    var query = cleanTrackTitle(meta.name) + (meta.artists && meta.artists[0] ? (" " + meta.artists[0]) : "");
    return httpRequest({
      url: "https://c.y.qq.com/splcloud/fcgi-bin/smartbox_new.fcg?key=" + encodeURIComponent(query) + "&format=json",
      method: "GET",
      headers: {
        "Referer": "https://y.qq.com/",
        "User-Agent": MOBILE_UA
      },
      timeoutMs: CONFIG.extSearchTimeoutMs
    }).then(function (res) {
      if (res.status !== 200 || !res.body) return null;
      var data = JSON.parse(res.body);
      var songs = data && data.data && data.data.song && Array.isArray(data.data.song.itemlist) ? data.data.song.itemlist : [];
      if (songs.length === 0) return null;

      var scored = [];
      for (var i = 0; i < songs.length; i++) {
        var s = songs[i];
        if (!s || !s.mid) continue;
        var singerStr = String(s.singer || "");
        var cand = {
          mid: String(s.mid),
          name: String(s.name || ""),
          artists: singerStr ? singerStr.split(/[\/,&、]/).map(function (a) { return a.trim(); }) : [],
          durationMs: 0
        };
        scored.push({ cand: cand, score: scoreSearchCandidate(cand, meta) });
      }
      scored.sort(function (a, b) { return b.score - a.score; });

      var top = [];
      for (var k = 0; k < scored.length && top.length < 2; k++) {
        if (scored[k].score >= 20) top.push(scored[k].cand);
      }
      if (top.length === 0) return null;

      function tryCandidate(idx) {
        if (idx >= top.length) return Promise.resolve(null);
        var lyricPayload = JSON.stringify({
          comm: { ct: "19", cv: "1859", uin: "0" },
          req: {
            module: "music.musichallSong.PlayLyricInfo",
            method: "GetPlayLyricInfo",
            param: { songMID: top[idx].mid, trans: 1, roma: 0, qrc: 0 }
          }
        });
        return httpRequest({
          url: "https://u.y.qq.com/cgi-bin/musicu.fcg",
          method: "POST",
          headers: {
            "Content-Type": "application/json; charset=UTF-8",
            "Referer": "https://y.qq.com/",
            "User-Agent": MOBILE_UA
          },
          body: lyricPayload,
          timeoutMs: CONFIG.extLyricTimeoutMs
        }).then(function (lr) {
          if (lr.status === 200 && lr.body) {
            var lj = JSON.parse(lr.body);
            var d = lj && lj.req && lj.req.data;
            var origLrc = d && d.lyric ? base64DecodeUtf8(d.lyric) : "";
            var transLrc = d && d.trans ? base64DecodeUtf8(d.trans) : "";
            var pairs = pairExternalLyrics(origLrc, transLrc);
            if (pairs.length >= 3) return { source: "QQMusic", pairs: pairs };
          }
          return tryCandidate(idx + 1);
        }).catch(function () { return tryCandidate(idx + 1); });
      }

      return tryCandidate(0);
    }).catch(function () { return null; });
  }

  // --- Hybrid Text + Time Alignment Engine ---

  function alignHumanPairs(spotLines, extPairs) {
    if (!extPairs || extPairs.length === 0) return null;

    var exactMap = Object.create(null);
    for (var i = 0; i < extPairs.length; i++) {
      var n = extPairs[i].normOrig;
      if (!n) continue;
      if (!exactMap[n]) exactMap[n] = [];
      exactMap[n].push(i);
    }

    var merged2Map = Object.create(null);
    for (var j = 0; j < extPairs.length - 1; j++) {
      if (extPairs[j + 1].timeMs - extPairs[j].timeMs <= 8000) {
        var m2 = extPairs[j].normOrig + extPairs[j + 1].normOrig;
        if (m2) {
          if (!merged2Map[m2]) merged2Map[m2] = [];
          merged2Map[m2].push(j);
        }
      }
    }

    var result = new Array(spotLines.length);
    var offsets = [];
    var totalTranslatable = 0;
    var highConfCount = 0;
    var matchedCount = 0;

    // Pass 1: exact text match (including 2-to-1 adjacent external line merge)
    for (var si = 0; si < spotLines.length; si++) {
      var sl = spotLines[si];
      if (!isTranslatableLine(sl.words)) {
        result[si] = "";
        continue;
      }
      totalTranslatable++;
      var normSpot = normText(sl.words);
      if (!normSpot) {
        result[si] = null;
        continue;
      }

      var cands = exactMap[normSpot];
      if (cands && cands.length > 0) {
        var best = cands[0];
        var bestDist = Math.abs(extPairs[best].timeMs - sl.startTimeMs);
        for (var ci = 1; ci < cands.length; ci++) {
          var d = Math.abs(extPairs[cands[ci]].timeMs - sl.startTimeMs);
          if (d < bestDist) {
            bestDist = d;
            best = cands[ci];
          }
        }
        result[si] = extPairs[best].trans;
        highConfCount++;
        matchedCount++;
        if (sl.startTimeMs > 0) offsets.push(extPairs[best].timeMs - sl.startTimeMs);
        continue;
      }

      var m2Cands = merged2Map[normSpot];
      if (m2Cands && m2Cands.length > 0) {
        var best2 = m2Cands[0];
        var bestDist2 = Math.abs(extPairs[best2].timeMs - sl.startTimeMs);
        for (var ci2 = 1; ci2 < m2Cands.length; ci2++) {
          var d2 = Math.abs(extPairs[m2Cands[ci2]].timeMs - sl.startTimeMs);
          if (d2 < bestDist2) {
            bestDist2 = d2;
            best2 = m2Cands[ci2];
          }
        }
        result[si] = extPairs[best2].trans + " " + extPairs[best2 + 1].trans;
        highConfCount++;
        matchedCount++;
        if (sl.startTimeMs > 0) offsets.push(extPairs[best2].timeMs - sl.startTimeMs);
        continue;
      }

      result[si] = null;
    }

    if (totalTranslatable === 0) return null;

    // Pass 1b: if exact matches are scarce (e.g. minor punctuation/kanji diffs), run global fuzzy match to find anchor offsets
    if (offsets.length < 3) {
      for (var fi = 0; fi < spotLines.length; fi++) {
        if (result[fi] !== null) continue;
        var ns = normText(spotLines[fi].words);
        if (ns.length < 4) continue;
        var bestSim = 0;
        var bestExt = -1;
        for (var ei = 0; ei < extPairs.length; ei++) {
          var sim = diceSimilarity(ns, extPairs[ei].normOrig);
          if (sim > bestSim) {
            bestSim = sim;
            bestExt = ei;
          }
        }
        if (bestSim >= 0.72 && bestExt !== -1) {
          result[fi] = extPairs[bestExt].trans;
          highConfCount++;
          matchedCount++;
          if (spotLines[fi].startTimeMs > 0) offsets.push(extPairs[bestExt].timeMs - spotLines[fi].startTimeMs);
        }
      }
    }

    // Estimate median timestamp offset (extTime - spotTime)
    var medianOffset = 0;
    if (offsets.length > 0) {
      offsets.sort(function (a, b) { return a - b; });
      medianOffset = offsets[Math.floor(offsets.length / 2)];
    }

    // Pass 2: time-windowed fuzzy match + 2-to-1 fuzzy merge for remaining unmatched lines
    for (var r = 0; r < spotLines.length; r++) {
      if (result[r] !== null) continue;
      var line = spotLines[r];
      var normS = normText(line.words);
      if (!normS) continue;

      var targetMs = line.startTimeMs + medianOffset;
      var bestScore = 0;
      var bestTrans = null;
      var bestSimVal = 0;

      for (var e = 0; e < extPairs.length; e++) {
        var delta = Math.abs(extPairs[e].timeMs - targetMs);
        if (line.startTimeMs > 0 && offsets.length > 0 && delta > 3000) continue;

        var sim1 = diceSimilarity(normS, extPairs[e].normOrig);
        var maxLen1 = Math.max(normS.length, extPairs[e].normOrig.length);
        var lenRatio1 = maxLen1 > 0 ? Math.min(normS.length, extPairs[e].normOrig.length) / maxLen1 : 0;
        var timeBonus = (line.startTimeMs > 0 && offsets.length > 0) ? Math.max(0, 1 - delta / 3000) * 0.25 : 0;
        var sc1 = sim1 + timeBonus;
        if (sim1 >= 0.48 && lenRatio1 >= 0.55 && sc1 > bestScore) {
          bestScore = sc1;
          bestSimVal = sim1;
          bestTrans = extPairs[e].trans;
        }

        if (e + 1 < extPairs.length && extPairs[e + 1].timeMs - extPairs[e].timeMs <= 8000) {
          var combinedNorm = extPairs[e].normOrig + extPairs[e + 1].normOrig;
          var sim2 = diceSimilarity(normS, combinedNorm);
          var maxLen2 = Math.max(normS.length, combinedNorm.length);
          var lenRatio2 = maxLen2 > 0 ? Math.min(normS.length, combinedNorm.length) / maxLen2 : 0;
          var sc2 = sim2 + timeBonus;
          if (sim2 >= 0.55 && lenRatio2 >= 0.60 && sc2 > bestScore) {
            bestScore = sc2;
            bestSimVal = sim2;
            bestTrans = extPairs[e].trans + " " + extPairs[e + 1].trans;
          }
        }
      }

      if (bestTrans !== null) {
        result[r] = bestTrans;
        matchedCount++;
        if (bestSimVal >= 0.72) highConfCount++;
      }
    }

    var highConfRatio = highConfCount / totalTranslatable;
    var matchRatio = matchedCount / totalTranslatable;
    if (highConfRatio < CONFIG.minHighConfRatio || matchRatio < CONFIG.minMatchRatio) {
      return null;
    }

    return {
      lines: result,
      matchedCount: matchedCount,
      totalTranslatable: totalTranslatable,
      matchRatio: matchRatio,
      highConfRatio: highConfRatio
    };
  }

  function tryHumanTranslation(spotLines, trackId) {
    if (!CONFIG.preferHuman || !trackId) return Promise.resolve(null);
    return getTrackMeta(trackId).then(function (meta) {
      if (!meta || !meta.name) {
        log("no track metadata");
        return null;
      }
      log("track meta: " + meta.name + " - " + (meta.artists || []).join("/") + " (" + meta.durationMs + "ms)");
      return Promise.all([
        fetchNeteasePairs(meta),
        fetchQQPairs(meta)
      ]).then(function (sources) {
        var best = null;
        for (var i = 0; i < sources.length; i++) {
          var src = sources[i];
          if (!src || !src.pairs) continue;
          var aligned = alignHumanPairs(spotLines, src.pairs);
          if (!aligned) {
            log(src.source + " rejected by quality gate");
            continue;
          }
          log(src.source + " matched " + aligned.matchedCount + "/" + aligned.totalTranslatable +
            " (highConf=" + aligned.highConfRatio.toFixed(2) + ")");
          if (!best || aligned.matchRatio > best.matchRatio + 0.03) {
            best = aligned;
            best.source = src.source;
          }
        }
        return best;
      });
    }).catch(function () { return null; });
  }

  // --- Machine Translation Fallback (Google clients5 + gtx) ---

  function translateBatchClients5(batch) {
    var parts = [];
    for (var i = 0; i < batch.length; i++) {
      parts.push("q=" + encodeURIComponent(batch[i]));
    }
    var url = "https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=" + encodeURIComponent(CONFIG.targetLang);
    return httpRequest({
      url: url,
      method: "POST",
      headers: DEFAULT_FORM_HEADERS,
      body: parts.join("&"),
      timeoutMs: CONFIG.timeoutMs
    }).then(function (res) {
      if (res.status !== 200 || !res.body) throw new Error("clients5 http " + res.status);
      var data = JSON.parse(res.body);
      if (!Array.isArray(data) || data.length !== batch.length) {
        throw new Error("clients5 length mismatch: " + (Array.isArray(data) ? data.length : "non-array") + " != " + batch.length);
      }
      var out = [];
      for (var j = 0; j < data.length; j++) {
        var item = data[j];
        if (typeof item === "string") out.push(item.trim());
        else if (Array.isArray(item) && typeof item[0] === "string") out.push(item[0].trim());
        else out.push("");
      }
      return out;
    });
  }

  function translateBatchGtx(batch) {
    var sanitized = [];
    for (var i = 0; i < batch.length; i++) {
      sanitized.push(batch[i].replace(/[\r\n]+/g, " "));
    }
    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" + encodeURIComponent(CONFIG.targetLang) + "&dt=t";
    var body = "q=" + encodeURIComponent(sanitized.join("\n"));
    return httpRequest({
      url: url,
      method: "POST",
      headers: DEFAULT_FORM_HEADERS,
      body: body,
      timeoutMs: CONFIG.fallbackTimeoutMs
    }).then(function (res) {
      if (res.status !== 200 || !res.body) throw new Error("gtx http " + res.status);
      var data = JSON.parse(res.body);
      if (!Array.isArray(data) || !Array.isArray(data[0])) throw new Error("gtx invalid payload");
      var joined = "";
      for (var j = 0; j < data[0].length; j++) {
        if (Array.isArray(data[0][j]) && typeof data[0][j][0] === "string") {
          joined += data[0][j][0];
        }
      }
      var lines = joined.split(/\r?\n/);
      if (lines.length !== batch.length) {
        throw new Error("gtx line mismatch: " + lines.length + " != " + batch.length);
      }
      for (var k = 0; k < lines.length; k++) lines[k] = lines[k].trim();
      return lines;
    });
  }

  function translateBatch(batch) {
    return translateBatchClients5(batch).catch(function (err) {
      log("clients5 failed (" + err.message + "), trying gtx fallback");
      return translateBatchGtx(batch);
    });
  }

  function chunkLines(lines) {
    var batches = [];
    var current = [];
    var currentBytes = 0;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var estBytes = encodeURIComponent(line).length + 3;
      if (current.length > 0 && (current.length >= CONFIG.maxBatchLines || currentBytes + estBytes > CONFIG.maxBatchBytes)) {
        batches.push(current);
        current = [];
        currentBytes = 0;
      }
      current.push(line);
      currentBytes += estBytes;
    }
    if (current.length > 0) batches.push(current);
    return batches;
  }

  function machineTranslateUnique(uniqueLines) {
    if (!uniqueLines || uniqueLines.length === 0) return Promise.resolve(Object.create(null));
    var batches = chunkLines(uniqueLines);
    // Keep long replies from creating a burst of parallel lookups.
    var results = [], next = 0;
    function worker() {
      if (next >= batches.length || finished || Date.now() >= deadline) return Promise.resolve();
      var index = next++;
      return translateBatch(batches[index]).then(function (lines) {
        results[index] = lines;
      }, function () {
        results[index] = [];
      }).then(worker);
    }
    return Promise.all([worker(), worker()]).then(function () {
      var transMap = Object.create(null);
      for (var bi = 0; bi < batches.length; bi++) {
        var srcBatch = batches[bi];
        var dstBatch = results[bi] || [];
        for (var li = 0; li < srcBatch.length; li++) {
          transMap[srcBatch[li]] = (dstBatch && typeof dstBatch[li] === "string") ? dstBatch[li] : "";
        }
      }
      return transMap;
    });
  }

  // --- Master Translation Orchestrator: Cache -> Human (NetEase/QQ) -> MT Gap-fill / Full MT ---

  function translateLyricsLines(spotLines, trackId) {
    var wordsList = [];
    for (var i = 0; i < spotLines.length; i++) wordsList.push(spotLines[i].words || "");

    var sig = computeLinesSig(wordsList);
    var cacheId = trackId ? ([trackId, CONFIG.mode, CONFIG.preferHuman, CONFIG.altLangCode, sig].join(":")) : "";
    var cached = readCache(cacheId);
    function complete(lines) {
      return lines && lines.length === wordsList.length && wordsList.every(function (word, index) {
        return !isTranslatableLine(word) || (typeof lines[index] === "string" && lines[index].trim());
      });
    }
    if (complete(cached)) {
      log("cache hit");
      return Promise.resolve(cached);
    }

    var hasAnyTranslatable = false;
    for (var t = 0; t < wordsList.length; t++) {
      if (isTranslatableLine(wordsList[t])) {
        hasAnyTranslatable = true;
        break;
      }
    }
    if (!hasAnyTranslatable) return Promise.resolve(null);

    return tryHumanTranslation(spotLines, trackId).then(function (human) {
      if (human && Array.isArray(human.lines)) {
        var missingUnique = [];
        var seenMissing = Object.create(null);
        for (var mi = 0; mi < human.lines.length; mi++) {
          if (human.lines[mi] === null) {
            var mw = String(wordsList[mi] || "").trim();
            if (isTranslatableLine(mw) && !seenMissing[mw]) {
              seenMissing[mw] = true;
              missingUnique.push(mw);
            }
          }
        }
        if (missingUnique.length === 0) {
          log("100% human translation from " + human.source);
          writeCache(cacheId, human.lines);
          return human.lines;
        }
        log(human.source + " gap-filling " + missingUnique.length + " lines via MT");
        return machineTranslateUnique(missingUnique).then(function (gapMap) {
          var merged = [];
          for (var gi = 0; gi < human.lines.length; gi++) {
            if (human.lines[gi] !== null) {
              merged.push(human.lines[gi]);
            } else {
              var origW = String(wordsList[gi] || "").trim();
              merged.push(gapMap[origW] || "");
            }
          }
          if (complete(merged)) writeCache(cacheId, merged);
          return merged;
        }).catch(function () {
          var partial = [];
          for (var pi = 0; pi < human.lines.length; pi++) {
            partial.push(human.lines[pi] !== null ? human.lines[pi] : "");
          }
          return partial;
        });
      }

      // Full Machine Translation Fallback
      var unique = [];
      var seen = Object.create(null);
      for (var ui = 0; ui < wordsList.length; ui++) {
        var w = String(wordsList[ui] || "").trim();
        if (!isTranslatableLine(w)) continue;
        if (!seen[w]) {
          seen[w] = true;
          unique.push(w);
        }
      }
      if (unique.length === 0) return null;

      return machineTranslateUnique(unique).then(function (transMap) {
        var aligned = [];
        var hasValid = false;
        for (var k = 0; k < wordsList.length; k++) {
          var orig = String(wordsList[k] || "").trim();
          if (!isTranslatableLine(orig)) {
            aligned.push("");
          } else {
            var tr = transMap[orig] || "";
            if (tr) hasValid = true;
            aligned.push(tr);
          }
        }
        if (!hasValid) return null;
        log("full MT fallback translated " + unique.length + " unique lines");
        if (complete(aligned)) writeCache(cacheId, aligned);
        return aligned;
      });
    });
  }

  function hasNonEmptyLines(lines) {
    for (var i = 0; i < lines.length; i++) {
      if (lines[i] && String(lines[i]).trim()) return true;
    }
    return false;
  }

  function usableChinese(alt, count) {
    return alt && isSimplifiedChineseAltTag(alt.language) && Array.isArray(alt.lines) &&
      alt.lines.length === count && alt.lines.every(function (line) { return typeof line === "string"; }) &&
      hasNonEmptyLines(alt.lines);
  }

  function inlineNeeded(original, translated) {
    return typeof original === "string" && original && translated &&
      original.trim() !== translated && !original.endsWith("\n" + translated);
  }

  function processProtobuf(rawBytes, trackId) {
    var topFields = parseMessageFields(rawBytes);
    var lyricsFieldIndex = -1;
    for (var i = 0; i < topFields.length; i++) {
      if (topFields[i].fieldNo === 1 && topFields[i].wireType === 2) {
        lyricsFieldIndex = i;
        break;
      }
    }
    if (lyricsFieldIndex === -1) return Promise.resolve(null);

    var lyricsFields = parseMessageFields(topFields[lyricsFieldIndex].value);
    var language = "";
    var spotLines = [];
    var wordsList = [];
    var existingAlts = [];
    for (var j = 0; j < lyricsFields.length; j++) {
      var lf = lyricsFields[j];
      if (lf.fieldNo === 10 && lf.wireType === 2) {
        language = utf8Decode(lf.value);
      } else if (lf.fieldNo === 2 && lf.wireType === 2) {
        var parsedLine = parseLyricsLine(lf.value);
        spotLines.push(parsedLine);
        wordsList.push(parsedLine.words);
      } else if (lf.fieldNo === 9 && lf.wireType === 2) {
        existingAlts.push({ index: j, alt: parseAlternative(lf.value), raw: lf.raw });
      }
    }

    if (spotLines.length === 0) return Promise.resolve(null);
    if (isChineseLyrics(language, wordsList)) {
      log("skip Chinese lyrics (lang=" + language + ")");
      return Promise.resolve(null);
    }

    var local = existingAlts.find(function (entry) { return usableChinese(entry.alt, wordsList.length); });
    if (local && CONFIG.mode === "alternatives" && local === existingAlts[0]) return Promise.resolve(null);
    var source = local ? Promise.resolve(local.alt.lines) : translateLyricsLines(spotLines, trackId);
    return source.then(function (translatedLines) {
      if (!translatedLines || translatedLines.length !== wordsList.length || !hasNonEmptyLines(translatedLines)) return null;
      if (CONFIG.mode === "inline" && !wordsList.some(function (w, i) {
        return inlineNeeded(w, translatedLines[i]);
      })) return null;
      var newLyricsChunks = [];
      if (CONFIG.mode === "inline") {
        var inlineMap = Object.create(null);
        for (var m = 0; m < wordsList.length; m++) {
          var ow = String(wordsList[m] || "").trim();
          if (ow && translatedLines[m]) inlineMap[ow] = translatedLines[m];
        }
        var lineCursor = 0;
        for (var k = 0; k < lyricsFields.length; k++) {
          var f = lyricsFields[k];
          if (f.fieldNo === 1 && f.wireType === 0) {
            var st = readVarint(f.value, 0).value;
            newLyricsChunks.push(st === 2 ? encodeVarintField(1, 1) : f.raw);
          } else if (f.fieldNo === 2 && f.wireType === 2) {
            var origWord = wordsList[lineCursor];
            var transWord = translatedLines[lineCursor];
            lineCursor++;
            if (inlineNeeded(origWord, transWord)) {
              newLyricsChunks.push(encodeLengthDelimited(2, rewriteLyricsLineInline(f.value, origWord + "\n" + transWord)));
            } else {
              newLyricsChunks.push(f.raw);
            }
          } else if (f.fieldNo === 17 && f.wireType === 2) {
            var pw = parseLyricsLine(f.value).words;
            var ptWord = inlineMap[String(pw || "").trim()];
            if (inlineNeeded(pw, ptWord)) {
              newLyricsChunks.push(encodeLengthDelimited(17, rewriteLyricsLineInline(f.value, pw + "\n" + ptWord)));
            } else {
              newLyricsChunks.push(f.raw);
            }
          } else {
            newLyricsChunks.push(f.raw);
          }
        }
      } else {
        // Put the preferred language first. Preserve other locales and unknown fields.
        for (var r = 0; r < lyricsFields.length; r++) {
          if (lyricsFields[r].fieldNo === 9 && lyricsFields[r].wireType === 2) continue;
          newLyricsChunks.push(lyricsFields[r].raw);
        }
        newLyricsChunks.push(local ? local.raw : encodeLengthDelimited(9, encodeAlternative(CONFIG.altLangCode, translatedLines)));
        existingAlts.forEach(function (entry) {
          if (entry !== local && (local || !isSimplifiedChineseAltTag(entry.alt.language))) newLyricsChunks.push(entry.raw);
        });
      }

      var newLyricsBytes = concatBytes(newLyricsChunks);
      var newTopChunks = [];
      for (var t = 0; t < topFields.length; t++) {
        if (t === lyricsFieldIndex) newTopChunks.push(encodeLengthDelimited(1, newLyricsBytes));
        else newTopChunks.push(topFields[t].raw);
      }
      log("protobuf translated " + wordsList.length + " lines (lang=" + (language || "unknown") + ")");
      return concatBytes(newTopChunks);
    });
  }

  function processJson(bodyStr, trackId) {
    var obj;
    try { obj = JSON.parse(bodyStr); } catch (e) { return Promise.resolve(null); }
    if (!obj || typeof obj !== "object" || !obj.lyrics || !Array.isArray(obj.lyrics.lines) || obj.lyrics.lines.length === 0) {
      return Promise.resolve(null);
    }

    var language = obj.lyrics.language || "";
    var spotLines = [];
    var wordsList = [];
    for (var i = 0; i < obj.lyrics.lines.length; i++) {
      var lo = obj.lyrics.lines[i] || {};
      var w = typeof lo.words === "string" ? lo.words : "";
      var ts = parseInt(lo.startTimeMs, 10) || 0;
      spotLines.push({ startTimeMs: ts, words: w });
      wordsList.push(w);
    }

    if (isChineseLyrics(language, wordsList)) {
      log("skip Chinese JSON lyrics (lang=" + language + ")");
      return Promise.resolve(null);
    }

    var alts = Array.isArray(obj.lyrics.alternatives) ? obj.lyrics.alternatives : [];
    var local = alts.find(function (alt) { return usableChinese(alt, wordsList.length); });
    if (local && CONFIG.mode === "alternatives" && local === alts[0]) return Promise.resolve(null);
    var source = local ? Promise.resolve(local.lines) : translateLyricsLines(spotLines, trackId);
    return source.then(function (translatedLines) {
      if (!translatedLines || translatedLines.length !== wordsList.length || !hasNonEmptyLines(translatedLines)) return null;

      if (CONFIG.mode === "inline") {
        if (!wordsList.some(function (w, i) { return inlineNeeded(w, translatedLines[i]); })) return null;
        var inlineMap = Object.create(null);
        for (var m = 0; m < wordsList.length; m++) {
          var ow = String(wordsList[m] || "").trim();
          if (ow && translatedLines[m]) inlineMap[ow] = translatedLines[m];
        }
        if (obj.lyrics.syncType === "SYLLABLE_SYNCED" || obj.lyrics.syncType === 2) {
          obj.lyrics.syncType = (obj.lyrics.syncType === 2) ? 1 : "LINE_SYNCED";
        }
        for (var k = 0; k < obj.lyrics.lines.length; k++) {
          var lineObj = obj.lyrics.lines[k];
          if (lineObj && inlineNeeded(lineObj.words, translatedLines[k])) {
            lineObj.words = lineObj.words + "\n" + translatedLines[k];
            if (Array.isArray(lineObj.syllables)) lineObj.syllables = [];
          }
        }
        if (Array.isArray(obj.lyrics.previewLines)) {
          for (var p = 0; p < obj.lyrics.previewLines.length; p++) {
            var pl = obj.lyrics.previewLines[p];
            var pt = pl && typeof pl.words === "string" ? inlineMap[pl.words.trim()] : "";
            if (pl && inlineNeeded(pl.words, pt)) {
              pl.words = pl.words + "\n" + pt;
              if (Array.isArray(pl.syllables)) pl.syllables = [];
            }
          }
        }
      } else {
        obj.lyrics.alternatives = [local || { language: CONFIG.altLangCode, lines: translatedLines }]
          .concat(alts.filter(function (alt) {
            return alt !== local && (local || !alt || !isSimplifiedChineseAltTag(alt.language));
          }));
      }

      log("json translated " + wordsList.length + " lines (lang=" + (language || "unknown") + ")");
      return JSON.stringify(obj);
    });
  }

  function main() {
    var status = getStatusCode();
    if (status !== 200) {
      log("skip status " + status);
      finish({});
      return;
    }

    var reqUrl = (typeof $request !== "undefined" && $request && $request.url) ? $request.url : "";
    var trackId = extractTrackId(reqUrl);
    var contentType = getHeader($response && $response.headers, "content-type").split(";")[0].trim().toLowerCase();
    var bodyStr = ($response && typeof $response.body === "string") ? $response.body : "";
    var rawBytes = readResponseBytes();
    if (bodyStr.length > 1024000 || (rawBytes && rawBytes.length > 1024000)) return finish({});
    var isJson = /^(?:application|text)\/(?:[\w.+-]+\+)?json$/.test(contentType);
    if (rawBytes && !bodyStr && (isJson || (rawBytes[0] === 0x7b && contentType.indexOf("proto") === -1))) {
      bodyStr = utf8Decode(rawBytes);
    }
    if (isJson || (bodyStr && bodyStr.trim().charAt(0) === "{" && contentType.indexOf("proto") === -1)) {
      processJson(bodyStr, trackId).then(function (outJson) {
        finish(outJson ? { body: outJson } : {});
      }).catch(function (err) {
        log("json error: " + (err && err.message ? err.message : err));
        finish({});
      });
      return;
    }
    if (!rawBytes || !rawBytes.length) return finish({});

    processProtobuf(rawBytes, trackId).then(function (outBytes) {
      if (outBytes) doneBinary(outBytes);
      else finish({});
    }).catch(function (err) {
      log("protobuf error: " + (err && err.message ? err.message : err));
      finish({});
    });
  }

  try {
    main();
  } catch (e) {
    log("fatal error: " + (e && e.message ? e.message : e));
    finish({});
  }
})();
