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
  if (typeof body === "string") {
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
    var lk = String(k).toLowerCase();
    if (
      lk === "content-encoding" ||
      lk === "content-length" ||
      lk === "transfer-encoding" ||
      lk === "etag" ||
      lk === "digest"
    )
      continue;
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

// Only operate on the section list at 1 -> 1. Preserve siblings byte for byte.
function payload(buf, f) {
  return buf.subarray(f.payloadStart, f.payloadEnd);
}
function stripAds(buf) {
  const top = parseFields(buf);
  const lists = top.filter((f) => f.no === 1 && f.wire === 2);
  if (lists.length !== 1) return null;
  const list = payload(buf, lists[0]);
  const fields = parseFields(list);
  const kept = fields.filter(
    (f) => f.no !== 1 || f.wire !== 2 || !isAd(payload(list, f)),
  );
  if (kept.length === fields.length) return null;
  removed = fields.length - kept.length;
  const replacement = wrap(1, concat(kept.map((f) => f.raw)));
  return concat(top.map((f) => (f === lists[0] ? replacement : f.raw)));
}

// Field numbers 20 and 21 alone are not sufficient evidence of an ad.
function adId(data) {
  if (data.length > 1024) return false;
  return /^spotify:section:[\x20-\x7e]*\|(?:hpto|[a-z0-9-]+-ad)$/i.test(
    String.fromCharCode.apply(null, data),
  );
}
function isAd(section) {
  return parseFields(section).some((f) => {
    if (f.no !== 1 || f.wire !== 2) return false;
    const header = payload(section, f);
    if (adId(header)) return true;
    if (header[0] !== 10) return false;
    return parseFields(header).some(
      (id) => id.no === 1 && id.wire === 2 && adId(payload(header, id)),
    );
  });
}

let removed = 0;
const started = Date.now();
const label = "Spotify home: ";
try {
  const status = Number($response.statusCode || $response.status || 200);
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
