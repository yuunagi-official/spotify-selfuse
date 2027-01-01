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
