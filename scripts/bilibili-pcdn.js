(function () {
  var FALLBACK_CDN = 'upos-sz-mirrorcoso1.bilivideo.com';
  var PCDN_URL_RE = /^https?:\/\/(?:(?:[^/?#]*\.)?(?:mcdn\.bilivideo\.(?:cn|com|net)|szbdyd\.com|edge\.mountaintoys\.cn)|[^/?#]*pcdn[^/?#]*\.biliapi\.net)(?::\d+)?(?=[/?#]|$)/i;
  var REPLACEABLE_PCDN_RE = /^https?:\/\/(?:(?:[^/?#]*\.)?(?:mcdn\.bilivideo\.(?:cn|com|net)|edge\.mountaintoys\.cn)|[^/?#]*pcdn[^/?#]*\.biliapi\.net)(?::\d+)?(?=[/?#]|$)/i;
  var SZBDYD_URL_RE = /^https?:\/\/(?:[^/?#]*\.)?szbdyd\.com(?::\d+)?(?=[/?#]|$)/i;
  var DROP_HEADERS = {
    'content-length': 1, 'content-encoding': 1, 'transfer-encoding': 1,
    'connection': 1, 'keep-alive': 1, etag: 1, digest: 1, 'content-md5': 1
  };

  function absolute(str) {
    if (typeof str !== 'string') return '';
    return /^https?:\/\//i.test(str) ? str : 'https://' + str.replace(/^\/\//, '');
  }

  function usable(str) {
    return typeof str === 'string' && /^(?:https?:)?\/\/[a-z0-9.-]+(?::\d+)?(?:[/?#]|$)/i.test(str) && !isPcdnUrl(str);
  }

  function isPcdnUrl(str) {
    if (typeof str !== 'string' || !str) return false;
    return PCDN_URL_RE.test(absolute(str));
  }

  function replacePcdnHost(str, cdnDomain) {
    if (typeof str !== 'string' || !str) return str;
    if (!isPcdnUrl(str)) return str;
    str = absolute(str);
    if (REPLACEABLE_PCDN_RE.test(str)) {
      return str.replace(/^https?:\/\/[^/?#]+/i, 'https://' + cdnDomain);
    }
    if (SZBDYD_URL_RE.test(str)) {
      var m = str.match(/[?&]xy_usource=([^&#]+)/);
      if (m && m[1]) {
        try {
          var target = decodeURIComponent(m[1]).replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
          if (/^(?:[a-z0-9-]+\.)+bilivideo\.(?:cn|com|net)$/i.test(target) && !isPcdnUrl(target)) {
            return str.replace(/^https?:\/\/[^/?#]+/i, 'https://' + target);
          }
        } catch (e) {}
      }
      return str.replace(/^https?:\/\/[^/?#]+/i, 'https://' + cdnDomain);
    }
    return str;
  }

  function cleanMediaItem(item, cdnDomain) {
    var primaryKeys = [];
    if (typeof item.baseUrl === 'string') primaryKeys.push('baseUrl');
    if (typeof item.base_url === 'string') primaryKeys.push('base_url');
    if (typeof item.url === 'string') primaryKeys.push('url');
    if (primaryKeys.length === 0) return false;

    var backupKeys = [];
    if (Array.isArray(item.backupUrl)) backupKeys.push('backupUrl');
    if (Array.isArray(item.backup_url)) backupKeys.push('backup_url');

    var allUrls = [];
    var seenUrl = Object.create(null);
    function addUrl(u) {
      if (typeof u === 'string' && u && !seenUrl[u]) {
        seenUrl[u] = 1;
        allUrls.push(u);
      }
    }
    for (var i = 0; i < primaryKeys.length; i++) addUrl(item[primaryKeys[i]]);
    for (var j = 0; j < backupKeys.length; j++) {
      var arr = item[backupKeys[j]];
      for (var k = 0; k < arr.length; k++) addUrl(arr[k]);
    }

    var hasPcdn = false;
    for (var u = 0; u < allUrls.length; u++) {
      if (isPcdnUrl(allUrls[u])) { hasPcdn = true; break; }
    }
    if (!hasPcdn) return false;

    var cleanUrls = [];
    for (var c = 0; c < allUrls.length; c++) {
      if (usable(allUrls[c])) cleanUrls.push(allUrls[c]);
    }

    var changed = false;

    if (cleanUrls.length > 0) {
      var primary = cleanUrls[0];
      for (var pi = 0; pi < primaryKeys.length; pi++) {
        var pk = primaryKeys[pi];
        if (isPcdnUrl(item[pk])) {
          item[pk] = primary;
          changed = true;
        }
      }
      var backups = cleanUrls.length > 1 ? cleanUrls.slice(1) : [];
      for (var bi = 0; bi < backupKeys.length; bi++) {
        var bk = backupKeys[bi];
        var origArr = item[bk];
        var hasDirtyBackup = false;
        for (var oi = 0; oi < origArr.length; oi++) {
          if (isPcdnUrl(origArr[oi])) { hasDirtyBackup = true; break; }
        }
        if (hasDirtyBackup || changed) {
          item[bk] = backups.slice();
          changed = true;
        }
      }
    } else {
      for (var pi2 = 0; pi2 < primaryKeys.length; pi2++) {
        var pk2 = primaryKeys[pi2];
        var nextP = replacePcdnHost(item[pk2], cdnDomain);
        if (nextP !== item[pk2]) {
          item[pk2] = nextP;
          changed = true;
        }
      }
      for (var bi2 = 0; bi2 < backupKeys.length; bi2++) {
        var bk2 = backupKeys[bi2];
        var arr2 = item[bk2];
        for (var oi2 = 0; oi2 < arr2.length; oi2++) {
          var nextB = replacePcdnHost(arr2[oi2], cdnDomain);
          if (nextB !== arr2[oi2]) {
            arr2[oi2] = nextB;
            changed = true;
          }
        }
      }
    }

    return changed;
  }

  function walkVod(node, cdnDomain, seen) {
    if (!node || typeof node !== 'object') return false;
    if (seen.has(node)) return false;
    seen.add(node);

    var changed = false;
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) {
        if (walkVod(node[i], cdnDomain, seen)) changed = true;
      }
      return changed;
    }

    if (cleanMediaItem(node, cdnDomain)) changed = true;
    var keys = Object.keys(node);
    for (var k = 0; k < keys.length; k++) {
      var val = node[keys[k]];
      if (val && typeof val === 'object') {
        if (walkVod(val, cdnDomain, seen)) changed = true;
      }
    }
    return changed;
  }

  function cleanLive(obj, url) {
    var changed = false;

    if (/\/xlive\/(?:app|web)-room\/v2\/index\/getRoomPlayInfo/i.test(url)) {
      var playurl = obj.data && obj.data.playurl_info && obj.data.playurl_info.playurl;
      if (!playurl || typeof playurl !== 'object') return false;

      if (playurl.p2p_data && typeof playurl.p2p_data === 'object') {
        var p2p = playurl.p2p_data;
        if (p2p.p2p !== false || p2p.p2p_type !== 0 || p2p.m_p2p !== false || p2p.m_servers !== null) {
          p2p.p2p = false;
          p2p.p2p_type = 0;
          p2p.m_p2p = false;
          p2p.m_servers = null;
          changed = true;
        }
      }

      if (Array.isArray(playurl.stream)) {
        for (var si = 0; si < playurl.stream.length; si++) {
          var formats = playurl.stream[si] && playurl.stream[si].format;
          if (!Array.isArray(formats)) continue;
          for (var fi = 0; fi < formats.length; fi++) {
            var codecs = formats[fi] && formats[fi].codec;
            if (!Array.isArray(codecs)) continue;
            for (var ci = 0; ci < codecs.length; ci++) {
              var codec = codecs[ci];
              if (!codec || !Array.isArray(codec.url_info) || codec.url_info.length <= 1) continue;
              var kept = [];
              for (var ui = 0; ui < codec.url_info.length; ui++) {
                var info = codec.url_info[ui];
                if (info && info.host && usable(absolute(info.host))) kept.push(info);
              }
              if (kept.length > 0 && kept.length !== codec.url_info.length) {
                codec.url_info = kept;
                changed = true;
              }
            }
          }
        }
      }
      return changed;
    }

    if (/\/room\/v1\/Room\/playUrl/i.test(url) && obj.data && Array.isArray(obj.data.durl)) {
      var durl = obj.data.durl;
      var cleanDurl = [];
      for (var di = 0; di < durl.length; di++) {
        var d = durl[di];
        if (!d || typeof d !== 'object') continue;
        if (typeof d.p2p_type === 'number' && d.p2p_type !== 0) {
          d.p2p_type = 0;
          changed = true;
        }
        if (usable(d.url)) cleanDurl.push(d);
      }
      if (cleanDurl.length > 0 && cleanDurl.length !== durl.length) {
        obj.data.durl = cleanDurl;
        changed = true;
      }
      return changed;
    }

    return false;
  }

  function cleanHeaders(src) {
    var hdr = {};
    if (!src || typeof src !== 'object') return hdr;
    for (var k in src) {
      if (!Object.prototype.hasOwnProperty.call(src, k)) continue;
      if (DROP_HEADERS[String(k).toLowerCase()]) continue;
      hdr[k] = src[k];
    }
    return hdr;
  }

  var body = (typeof $response !== 'undefined' && typeof $response.body === 'string') ? $response.body : '';
  if (!body || Number($response.statusCode || $response.status || 200) !== 200) { $done({}); return; }

  var url = (typeof $request !== 'undefined' && typeof $request.url === 'string') ? $request.url : '';
  var obj;
  try {
    obj = JSON.parse(body);
  } catch (e) {
    $done({});
    return;
  }
  if (!obj || (obj.code != null && Number(obj.code) !== 0) || typeof obj !== 'object') { $done({}); return; }

  var modified = false;
  try {
    if (/api\.live\.bilibili\.com/i.test(url)) {
      modified = cleanLive(obj, url);
    } else {
      var mirrorMatch = body.match(/https?:\/\/(up[\w-]+\.bilivideo\.com)/i) || body.match(/(up[\w-]+\.bilivideo\.com)/i);
      var cdnDomain = mirrorMatch ? mirrorMatch[1] : FALLBACK_CDN;
      var root = obj.data || obj.result;
      if (root && typeof root === 'object') {
        modified = walkVod(root, cdnDomain, new WeakSet());
      }
    }
  } catch (e) {
    $done({});
    return;
  }

  if (!modified) { $done({}); return; }

  var out = JSON.stringify(obj);
  if (out === body || out.length > 1024000) { $done({}); return; }
  $done({ body: out, headers: cleanHeaders($response.headers) });
})();
