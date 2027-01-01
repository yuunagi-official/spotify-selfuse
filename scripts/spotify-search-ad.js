// Generated from parser/feed/ by node parser/build-kop.cjs --write. See SOURCES.md.
function qxReadBytes() {
  var bb = typeof $response !== "undefined" ? $response.bodyBytes : null;
  if (bb) {
    if (bb instanceof ArrayBuffer) return new Uint8Array(bb);
    if (bb.buffer)
      return new Uint8Array(bb.buffer, bb.byteOffset || 0, bb.byteLength);
  }
  var body = typeof $response !== "undefined" ? $response.body : null;
  if (body instanceof ArrayBuffer) return new Uint8Array(body);
  if (body instanceof Uint8Array) return body;
  if (typeof body === "string" && body.length <= 1024000) {
    var out = new Uint8Array(body.length);
    for (var i = 0; i < body.length; i++) {
      if (body.charCodeAt(i) > 255) throw new Error("non-binary text");
      out[i] = body.charCodeAt(i);
    }
    return out;
  }
  return new Uint8Array(0);
}
function qxSendBytes(bytes) {
  if (bytes.length > 1000 * 1024) {
    console.log("Spotify: body over QX limit, pass-through");
    $done({});
    return;
  }
  var src = (typeof $response !== "undefined" && $response.headers) || {};
  var out = {};
  for (var k in src) {
    if (!Object.prototype.hasOwnProperty.call(src, k)) continue;
    if (/^(?:content-encoding|content-length|transfer-encoding|etag|digest|content-md5|last-modified|content-digest|repr-digest)$/i.test(k)) continue;
    out[k] = src[k];
  }
  $done({
    bodyBytes: bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ),
    headers: out,
  });
}

function readVarint(buf, pos) {
  let value = 0;
  let shift = 0;
  for (;;) {
    if (pos >= buf.length) throw new Error("truncated varint");
    const byte = buf[pos++];
    if (shift === 63 && byte > 1) throw new Error("invalid varint");
    value += (byte & 0x7f) * Math.pow(2, shift);
    if ((byte & 0x80) === 0) return { value, pos };
    shift += 7;
  }
}

function writeVarint(value) {
  const out = [];
  while (value >= 0x80) {
    out.push((value % 0x80) | 0x80);
    value = Math.floor(value / 0x80);
  }
  out.push(value);
  return out;
}

function concat(parts) {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function parseFields(buf) {
  const fields = [];
  let pos = 0;
  while (pos < buf.length) {
    const start = pos;
    const key = readVarint(buf, pos);
    const no = Math.floor(key.value / 8);
    if (!no || no > 0x1fffffff || fields.length >= 32768)
      throw new Error("invalid or excessive fields");
    const wire = key.value % 8;
    pos = key.pos;
    let payloadStart = -1;
    let payloadEnd = -1;
    if (wire === 0) pos = readVarint(buf, pos).pos;
    else if (wire === 1) pos += 8;
    else if (wire === 5) pos += 4;
    else if (wire === 2) {
      const len = readVarint(buf, pos);
      payloadStart = len.pos;
      payloadEnd = len.pos + len.value;
      pos = payloadEnd;
    } else throw new Error("unsupported wire type " + wire);
    if (pos > buf.length) throw new Error("truncated field");
    fields.push({
      no,
      wire,
      raw: buf.subarray(start, pos),
      payloadStart,
      payloadEnd,
    });
  }
  return fields;
}

function wrap(no, payload) {
  return concat([
    Uint8Array.from(writeVarint(no * 8 + 2)),
    Uint8Array.from(writeVarint(payload.length)),
    payload,
  ]);
}

function payload(buf, f) {
  return buf.subarray(f.payloadStart, f.payloadEnd);
}

function option(name, fallback) {
  const vars = typeof $environment !== "undefined" && $environment && $environment.variables;
  const value = vars ? vars[name] : undefined;
  if (value === "true" || value === "1" || value === true) return true;
  if (value === "false" || value === "0" || value === false) return false;
  return fallback;
}

function isMessage(f) { return f.no === 1 && f.wire === 2; }

// Match a real tracking URL or the known scheme-less event path, never a suffix host.
function hasTracker(data) {
  const host = "aet.spotify.com";
  for (let i = data.indexOf(97); i >= 0; i = data.indexOf(97, i + 1)) {
    if (data[i + host.length] !== 47) continue;
    let j = 1;
    while (j < host.length && data[i + j] === host.charCodeAt(j)) j++;
    if (j !== host.length) continue;
    if (i >= 2 && data[i - 1] === 47 && data[i - 2] === 47) return true;
    if (i && data[i - 1] > 32 && data[i - 1] < 127) continue;
    if (String.fromCharCode.apply(null, data.subarray(i + j, i + j + 6)) === "/v2/t?") return true;
  }
  return false;
}

// Only open the one known wrapper. Unknown siblings stay byte-for-byte identical.
function filterList(buf, remove, top = parseFields(buf)) {
  const wrappers = top.filter(isMessage);
  if (wrappers.length !== 1) return null;
  const list = payload(buf, wrappers[0]);
  const fields = parseFields(list);
  const kept = fields.filter(f => !isMessage(f) || !remove(payload(list, f)));
  if (kept.length === fields.length) return null;
  removed += fields.length - kept.length;
  const replacement = wrap(1, concat(kept.map(f => f.raw)));
  return concat(top.map(f => f === wrappers[0] ? replacement : f.raw));
}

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

let removed = 0;
const started = Date.now();
try {
  const rawStatus = $response.statusCode ?? $response.status ?? 200;
  const status = Number(String(rawStatus).replace(/^HTTP\/[\d.]+\s+(\d{3})(?:\s.*)?$/i, "$1"));
  const bytes = status === 200 ? qxReadBytes() : null;
  if (!bytes || !bytes.length || bytes.length > 1024000) {
    console.log(
      label + "skip status=" + status + " bytes=" + (bytes ? bytes.length : 0),
    );
    $done({});
  } else {
    const out = stripAds(bytes);
    if (out && out.length <= 1024000) {
      console.log(
        label +
          "changed=" +
          removed +
          " bytes=" +
          bytes.length +
          "->" +
          out.length +
          " ms=" +
          (Date.now() - started),
      );
      qxSendBytes(out);
    } else {
      if (out) console.log(label + "oversized output, pass-through");
      $done({});
    }
  }
} catch (e) {
  console.log(label + "invalid response, pass-through");
  $done({});
}
