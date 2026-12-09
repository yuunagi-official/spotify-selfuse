(function () {
  var CONFIG = {
    targetLang: "zh-CN",
    altLangCode: "zh",
    mode: "alternatives",
    maxBatchLines: 50,
    maxBatchBytes: 3200,
    timeoutMs: 4500,
    fallbackTimeoutMs: 3500,
    cacheMaxEntries: 30,
    cacheKey: "spotify_lyrics_zh_cache_v1",
    debug: false
  };

  try {
    var rawArg = (typeof $argument === "undefined" || $argument === null) ? "" : String($argument).trim();
    if (rawArg) {
      if (rawArg.charAt(0) === "{") {
        var parsedArg = JSON.parse(rawArg);
        if (parsedArg && typeof parsedArg === "object") {
          if (parsedArg.mode === "inline" || parsedArg.mode === "alternatives") CONFIG.mode = parsedArg.mode;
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
          if (k === "debug") CONFIG.debug = (v === "true" || v === "1");
          if (k === "altLangCode" && v) CONFIG.altLangCode = v;
        }
      }
    }
  } catch (e) {}

  function log(msg) {
    if (CONFIG.debug) {
      try { console.log("[spotify-lyrics-zh] " + msg); } catch (e) {}
    }
  }

  var finished = false;
  function finish(payload) {
    if (finished) return;
    finished = true;
    $done(payload || {});
  }

  function parseStatusCode(obj, fallback) {
    if (!obj || typeof obj !== "object") return fallback;
    if (typeof obj.statusCode === "number") return obj.statusCode;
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

  function readVarint(buf, pos) {
    var val = 0;
    var shift = 0;
    for (var n = 0; n < 10; n++) {
      if (pos >= buf.length) throw new Error("truncated varint");
      var b = buf[pos++];
      if (shift < 53) val += (b & 0x7f) * Math.pow(2, shift);
      if ((b & 0x80) === 0) return { value: val, pos: pos };
      shift += 7;
    }
    throw new Error("varint overflow");
  }

  function skipVarint(buf, pos) {
    for (var n = 0; n < 10; n++) {
      if (pos >= buf.length) throw new Error("truncated varint");
      if ((buf[pos++] & 0x80) === 0) return pos;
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
      if (fieldNo <= 0) throw new Error("invalid field number 0");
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

  function parseLyricsLineWords(lineBytes) {
    var fields = parseMessageFields(lineBytes);
    var words = "";
    for (var i = 0; i < fields.length; i++) {
      if (fields[i].fieldNo === 2 && fields[i].wireType === 2) {
        words = utf8Decode(fields[i].value);
      }
    }
    return words;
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
    return /^(?:z\d+|zh(?:[-_][a-z0-9]+)?|cmn|yue)$/i.test(String(lang).trim());
  }

  function isSimplifiedChineseAltTag(lang) {
    if (!lang) return false;
    return /^zh[-_](?:cn|hans|sg)$/i.test(String(lang).trim());
  }

  function isChineseLyrics(language, lines) {
    var lang = String(language || "").trim().toLowerCase();
    if (isChineseLanguageTag(lang)) return true;
    if (lang === "ja" || lang === "ko") return false;

    var kana = 0;
    var hangul = 0;
    var cjk = 0;
    var otherLetters = 0;
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i] || "";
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

  function isTranslatableLine(line) {
    var s = String(line || "").trim();
    if (!s) return false;
    return HAS_LETTER_RE.test(s);
  }

  function extractTrackId(url) {
    var m = String(url || "").match(/\/color-lyrics\/v2\/track\/([A-Za-z0-9]+)/);
    return m ? m[1] : "";
  }

  function computeLinesSig(lines) {
    var h = 5381;
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i] || "";
      for (var j = 0; j < s.length; j++) {
        h = (((h << 5) + h) ^ s.charCodeAt(j)) >>> 0;
      }
      h = (((h << 5) + h) ^ 10) >>> 0;
    }
    return lines.length + "_" + h.toString(36);
  }

  function readCache(cacheId) {
    if (!cacheId || typeof $prefs === "undefined") return null;
    try {
      var raw = $prefs.valueForKey(CONFIG.cacheKey);
      if (!raw) return null;
      var store = JSON.parse(raw);
      if (!store || typeof store !== "object" || !Array.isArray(store.order) || !store.items) return null;
      var hit = store.items[cacheId];
      if (!Array.isArray(hit)) return null;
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

  function httpPost(url, body, headers, timeoutMs) {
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
        $task.fetch({
          url: url,
          method: "POST",
          headers: headers,
          body: body
        }).then(function (resp) {
          ok({
            status: parseStatusCode(resp, 0),
            body: (resp && typeof resp.body === "string") ? resp.body : ""
          });
        }, function (err) {
          fail(err instanceof Error ? err : new Error(String((err && err.error) || err || "fetch failed")));
        });
      } else if (typeof $httpClient !== "undefined" && typeof $httpClient.post === "function") {
        $httpClient.post({ url: url, headers: headers, body: body }, function (err, resp, data) {
          if (err) fail(new Error(String(err)));
          else ok({ status: parseStatusCode(resp, 0), body: data || "" });
        });
      } else {
        fail(new Error("no http client"));
      }
    });
  }

  var DEFAULT_HEADERS = {
    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
    "Accept": "application/json, */*",
    "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
  };

  function translateBatchClients5(batch) {
    var parts = [];
    for (var i = 0; i < batch.length; i++) {
      parts.push("q=" + encodeURIComponent(batch[i]));
    }
    var url = "https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=" + encodeURIComponent(CONFIG.targetLang);
    return httpPost(url, parts.join("&"), DEFAULT_HEADERS, CONFIG.timeoutMs).then(function (res) {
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
    return httpPost(url, body, DEFAULT_HEADERS, CONFIG.fallbackTimeoutMs).then(function (res) {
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

  function translateLyricsLines(wordsList, trackId) {
    var sig = computeLinesSig(wordsList);
    var cacheId = trackId ? (trackId + ":" + sig) : "";
    var cached = readCache(cacheId);
    if (cached && cached.length === wordsList.length) {
      log("cache hit " + cacheId);
      return Promise.resolve(cached);
    }

    var unique = [];
    var seen = Object.create(null);
    for (var i = 0; i < wordsList.length; i++) {
      var w = String(wordsList[i] || "").trim();
      if (!isTranslatableLine(w)) continue;
      if (!seen[w]) {
        seen[w] = true;
        unique.push(w);
      }
    }
    if (unique.length === 0) return Promise.resolve(null);

    var batches = chunkLines(unique);
    return Promise.all(batches.map(translateBatch)).then(function (results) {
      var transMap = Object.create(null);
      var hasValid = false;
      for (var bi = 0; bi < batches.length; bi++) {
        var srcBatch = batches[bi];
        var dstBatch = results[bi];
        for (var li = 0; li < srcBatch.length; li++) {
          var t = (dstBatch && typeof dstBatch[li] === "string") ? dstBatch[li] : "";
          transMap[srcBatch[li]] = t;
          if (t) hasValid = true;
        }
      }
      if (!hasValid) return null;

      var aligned = [];
      for (var k = 0; k < wordsList.length; k++) {
        var orig = String(wordsList[k] || "").trim();
        if (!isTranslatableLine(orig)) {
          aligned.push("");
        } else {
          aligned.push(transMap[orig] || "");
        }
      }
      writeCache(cacheId, aligned);
      return aligned;
    });
  }

  function hasNonEmptyLines(lines) {
    for (var i = 0; i < lines.length; i++) {
      if (lines[i] && String(lines[i]).trim()) return true;
    }
    return false;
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
    var wordsList = [];
    var existingAlts = [];
    for (var j = 0; j < lyricsFields.length; j++) {
      var lf = lyricsFields[j];
      if (lf.fieldNo === 10 && lf.wireType === 2) {
        language = utf8Decode(lf.value);
      } else if (lf.fieldNo === 2 && lf.wireType === 2) {
        wordsList.push(parseLyricsLineWords(lf.value));
      } else if (lf.fieldNo === 9 && lf.wireType === 2) {
        existingAlts.push({ index: j, alt: parseAlternative(lf.value), raw: lf.raw });
      }
    }

    if (wordsList.length === 0) return Promise.resolve(null);
    if (isChineseLyrics(language, wordsList)) {
      log("skip Chinese lyrics (lang=" + language + ")");
      return Promise.resolve(null);
    }

    if (CONFIG.mode === "alternatives") {
      for (var ea = 0; ea < existingAlts.length; ea++) {
        var altObj = existingAlts[ea].alt;
        if (isSimplifiedChineseAltTag(altObj.language) && altObj.lines.length === wordsList.length && hasNonEmptyLines(altObj.lines)) {
          if (existingAlts.length === 1) {
            log("already has official zh-Hans alternative");
            return Promise.resolve(null);
          }
          var promotedLyricsChunks = [];
          for (var p = 0; p < lyricsFields.length; p++) {
            if (lyricsFields[p].fieldNo === 9) continue;
            promotedLyricsChunks.push(lyricsFields[p].raw);
          }
          promotedLyricsChunks.push(existingAlts[ea].raw);
          var promotedTopChunks = [];
          for (var pt = 0; pt < topFields.length; pt++) {
            if (pt === lyricsFieldIndex) promotedTopChunks.push(encodeLengthDelimited(1, concatBytes(promotedLyricsChunks)));
            else promotedTopChunks.push(topFields[pt].raw);
          }
          return Promise.resolve(concatBytes(promotedTopChunks));
        }
      }
    }

    return translateLyricsLines(wordsList, trackId).then(function (translatedLines) {
      if (!translatedLines || translatedLines.length !== wordsList.length) return null;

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
            if (transWord && origWord && transWord !== origWord.trim()) {
              newLyricsChunks.push(encodeLengthDelimited(2, rewriteLyricsLineInline(f.value, origWord + "\n" + transWord)));
            } else {
              newLyricsChunks.push(f.raw);
            }
          } else if (f.fieldNo === 17 && f.wireType === 2) {
            var pw = parseLyricsLineWords(f.value);
            var ptWord = inlineMap[String(pw || "").trim()];
            if (ptWord && pw && ptWord !== pw.trim()) {
              newLyricsChunks.push(encodeLengthDelimited(17, rewriteLyricsLineInline(f.value, pw + "\n" + ptWord)));
            } else {
              newLyricsChunks.push(f.raw);
            }
          } else {
            newLyricsChunks.push(f.raw);
          }
        }
      } else {
        for (var r = 0; r < lyricsFields.length; r++) {
          if (lyricsFields[r].fieldNo === 9) continue;
          newLyricsChunks.push(lyricsFields[r].raw);
        }
        newLyricsChunks.push(encodeLengthDelimited(9, encodeAlternative(CONFIG.altLangCode, translatedLines)));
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
    var wordsList = [];
    for (var i = 0; i < obj.lyrics.lines.length; i++) {
      wordsList.push((obj.lyrics.lines[i] && typeof obj.lyrics.lines[i].words === "string") ? obj.lyrics.lines[i].words : "");
    }

    if (isChineseLyrics(language, wordsList)) {
      log("skip Chinese JSON lyrics (lang=" + language + ")");
      return Promise.resolve(null);
    }

    if (CONFIG.mode === "alternatives" && Array.isArray(obj.lyrics.alternatives)) {
      for (var ea = 0; ea < obj.lyrics.alternatives.length; ea++) {
        var alt = obj.lyrics.alternatives[ea];
        if (alt && isSimplifiedChineseAltTag(alt.language) && Array.isArray(alt.lines) && alt.lines.length === wordsList.length && hasNonEmptyLines(alt.lines)) {
          if (obj.lyrics.alternatives.length === 1) return Promise.resolve(null);
          obj.lyrics.alternatives = [alt];
          return Promise.resolve(JSON.stringify(obj));
        }
      }
    }

    return translateLyricsLines(wordsList, trackId).then(function (translatedLines) {
      if (!translatedLines || translatedLines.length !== wordsList.length) return null;

      if (CONFIG.mode === "inline") {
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
          if (lineObj && lineObj.words && translatedLines[k] && translatedLines[k] !== lineObj.words.trim()) {
            lineObj.words = lineObj.words + "\n" + translatedLines[k];
            if (Array.isArray(lineObj.syllables)) lineObj.syllables = [];
          }
        }
        if (Array.isArray(obj.lyrics.previewLines)) {
          for (var p = 0; p < obj.lyrics.previewLines.length; p++) {
            var pl = obj.lyrics.previewLines[p];
            var pt = pl && pl.words ? inlineMap[pl.words.trim()] : "";
            if (pl && pl.words && pt && pt !== pl.words.trim()) {
              pl.words = pl.words + "\n" + pt;
              if (Array.isArray(pl.syllables)) pl.syllables = [];
            }
          }
        }
      } else {
        obj.lyrics.alternatives = [{
          language: CONFIG.altLangCode,
          lines: translatedLines
        }];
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
    var isJson = (contentType === "application/json" || contentType === "text/json") ||
      (!contentType && bodyStr && bodyStr.trim().charAt(0) === "{");

    if (isJson) {
      if (!bodyStr) {
        finish({});
        return;
      }
      processJson(bodyStr, trackId).then(function (outJson) {
        if (outJson) finish({ body: outJson });
        else finish({});
      }).catch(function (err) {
        log("json error: " + (err && err.message ? err.message : err));
        finish({});
      });
      return;
    }

    var rawBytes = readResponseBytes();
    if (!rawBytes || rawBytes.length === 0) {
      if (bodyStr && bodyStr.trim().charAt(0) === "{") {
        processJson(bodyStr, trackId).then(function (outJson) {
          if (outJson) finish({ body: outJson });
          else finish({});
        }).catch(function (err) {
          log("json fallback error: " + (err && err.message ? err.message : err));
          finish({});
        });
        return;
      }
      finish({});
      return;
    }

    if (rawBytes[0] === 0x7b && contentType.indexOf("proto") === -1) {
      var decoded = utf8Decode(rawBytes);
      if (decoded.trim().charAt(0) === "{") {
        processJson(decoded, trackId).then(function (outJson) {
          if (outJson) finish({ body: outJson });
          else finish({});
        }).catch(function () { finish({}); });
        return;
      }
    }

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
