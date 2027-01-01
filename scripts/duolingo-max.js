(function () {
  var cfg = { xp_boost: false, multiplier: 2, unlock_all: false };
  try {
    var raw = (typeof $argument === 'undefined' || $argument === null) ? '' : String($argument);
    if (raw) {
      var a = JSON.parse(raw) || {};
      cfg.xp_boost = (a.xp_boost === true || a.xp_boost === 'true' || a.xp_boost === 1);
      cfg.unlock_all = (a.unlock_all === true || a.unlock_all === 'true' || a.unlock_all === 1);
      var m = parseInt(a.multiplier, 10);
      if (!isNaN(m) && m > 0 && m <= 10) cfg.multiplier = m;
    }
  } catch (e) {  }

  var DBG = !!(a && (a.debug === true || a.debug === 'true' || a.debug === 1));
  function ok(response) {
    const code = response.statusCode ?? response.status ?? 200;
    return /^(?:HTTP\/[\d.]+\s+)?200(?:\s|$)/i.test(String(code));
  }
  if (!ok($response)) return $done({});
  function log(m) { try { if (DBG) console.log('[duolingo] ' + m); } catch (e) {} }

  var body = ($response && typeof $response.body === 'string') ? $response.body : '';
  if (!body || body.length > 1024000 ||
      !/(?:shopItems|subscriberLevel|trackingProperties|currentCourse)/.test(body)) return $done({});

  var root;
  try { root = JSON.parse(body); } catch (e) { $done({}); return; }
  if (!root || typeof root !== 'object' || Array.isArray(root) || root.error) { $done({}); return; }

  var switches = typeof $environment !== 'undefined' && $environment && $environment.variables;
  var batch = Array.isArray(root.responses);
  if ('responses' in root && !batch) return $done({});
  var path = typeof $request !== 'undefined' && $request && String($request.url || '').split(/[?#]/)[0];
  if (path && (batch ? /\/users\/[^/]+\/?$/ : /\/batch\/?$/).test(path)) return $done({});
  var enabled = switches ? switches[batch ? 'batch' : 'profile'] : undefined;
  if (enabled === '0' || enabled === 'false' || enabled === false || enabled === 0) return $done({});
  var now = Math.floor(Date.now() / 1000);

  function applyGold(u) {
    if (!u || typeof u !== 'object') return;
    if (!u.shopItems || Object.prototype.toString.call(u.shopItems) !== '[object Array]') u.shopItems = [];
    var hit = null;
    for (var i = 0; i < u.shopItems.length; i++) {
      if (u.shopItems[i] && u.shopItems[i].id === 'gold_subscription') { hit = u.shopItems[i]; break; }
    }
    if (!hit) {
      hit = { id: 'gold_subscription', purchaseDate: now - 172800, purchasePrice: 0, subscriptionInfo: {} };
      u.shopItems.push(hit);
    }

    hit.purchaseDate = now - 172800;
    hit.purchasePrice = 0;
    if (!hit.subscriptionInfo || typeof hit.subscriptionInfo !== 'object') hit.subscriptionInfo = {};
    var si = hit.subscriptionInfo;
    si.expectedExpiration = now + 31536000;
    si.productId = 'com.duolingo.DuolingoMobile.subscription.Gold.TwelveMonth.24Q2Max.168';
    si.renewer = 'APPLE';
    si.renewing = true;
    si.tier = 'twelve_month';
    si.type = 'gold';

    u.subscriberLevel = 'GOLD';

    if (!u.trackingProperties || typeof u.trackingProperties !== 'object') u.trackingProperties = {};
    u.trackingProperties.has_item_gold_subscription = true;
  }

  function applyXp(u) {
    if (!cfg.xp_boost || !u || typeof u !== 'object') return;
    if (!u.shopItems || Object.prototype.toString.call(u.shopItems) !== '[object Array]') u.shopItems = [];
    var hit = null;
    for (var i = 0; i < u.shopItems.length; i++) {
      if (u.shopItems[i] && u.shopItems[i].id === 'xp_boost_stackable') { hit = u.shopItems[i]; break; }
    }
    if (!hit) {
      hit = { id: 'xp_boost_stackable', purchasePrice: 0 };
      u.shopItems.push(hit);
    }
    hit.purchaseDate = now;
    hit.expectedExpirationDate = now + 3600;
    hit.xpBoostMultiplier = cfg.multiplier;
  }

  function applyUnlock(u) {
    if (!cfg.unlock_all || !u || typeof u !== 'object') return;
    var cc = u.currentCourse;
    if (!cc || Object.prototype.toString.call(cc.pathSectioned) !== '[object Array]') return;
    for (var i = 0; i < cc.pathSectioned.length; i++) {
      var units = cc.pathSectioned[i] && cc.pathSectioned[i].units;
      if (Object.prototype.toString.call(units) !== '[object Array]') continue;
      for (var j = 0; j < units.length; j++) {
        var levels = units[j] && units[j].levels;
        if (Object.prototype.toString.call(levels) !== '[object Array]') continue;
        for (var k = 0; k < levels.length; k++) {
          if (levels[k] && levels[k].state === 'locked') levels[k].state = 'active';
        }
      }
    }
  }

  function isObject(value) {
    return value && typeof value === 'object' && !Array.isArray(value);
  }

  function updateProfile(value) {
    if (!isObject(value) || value.error || value.errorCode) return false;
    if ('shopItems' in value && !Array.isArray(value.shopItems)) return false;
    if ('trackingProperties' in value && !isObject(value.trackingProperties)) return false;
    // A course alone can be a lesson response in the same batch.
    if (!Array.isArray(value.shopItems) && typeof value.subscriberLevel !== 'string' &&
        !(value.id && (isObject(value.currentCourse) || isObject(value.trackingProperties)))) return false;

    // Preserve existing purchases, dates and renewal information on repeated passes.
    const existing = value.subscriberLevel === 'GOLD' ||
      (value.shopItems || []).some(item => item && item.id === 'gold_subscription');
    if (!existing) applyGold(value);
    if (cfg.xp_boost) applyXp(value);
    if (cfg.unlock_all) applyUnlock(value);
    return !existing || cfg.xp_boost || cfg.unlock_all;
  }

  const stale = /^(?:content-length|content-encoding|transfer-encoding|connection|keep-alive|etag|digest|content-md5|content-digest|repr-digest|last-modified)$/i;
  function fresh(headers) {
    const result = {};
    for (const [key, value] of Object.entries(headers || {})) {
      if (!stale.test(key)) result[key] = value;
    }
    return result;
  }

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

  function rewrite() {
    if (batch) {
      let changed = false;
      for (const entry of root.responses) {
        if (!isObject(entry) || entry.error || !ok(entry) || !entry.body) continue;
        const encoded = typeof entry.body === 'string';
        if (encoded && !/(?:shopItems|subscriberLevel|trackingProperties|currentCourse)/.test(entry.body)) continue;
        let profile;
        try { profile = encoded ? JSON.parse(entry.body) : entry.body; } catch (_) { continue; }
        if (!updateProfile(profile)) continue;
        entry.body = encoded ? JSON.stringify(profile) : profile;
        // Other entries, including 304 responses, keep their cache metadata.
        if (isObject(entry.headers)) entry.headers = fresh(entry.headers);
        for (const key of Object.keys(entry)) if (/^etag$/i.test(key)) delete entry[key];
        changed = true;
      }
      if (!changed) return {};
    } else if (!updateProfile(root)) return {};
    const out = JSON.stringify(root);
    if (out === body || !fits(out)) return {};
    log('profile updated');
    return {body: out, headers: fresh($response.headers)};
  }
  let result;
  try { result = rewrite(); } catch (_) { result = {}; }
  $done(result);
})();
