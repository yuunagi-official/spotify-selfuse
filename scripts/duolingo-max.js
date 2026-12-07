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

  var DBG = false;
  try {
    var rawD = (typeof $argument === 'undefined' || $argument === null) ? '' : String($argument);
    if (rawD) { var ad = JSON.parse(rawD) || {}; DBG = (ad.debug === true || ad.debug === 'true' || ad.debug === 1); }
  } catch (e) {}
  function log(m) { try { if (DBG) console.log('[duolingo] ' + m); } catch (e) {} }

  var body = ($response && typeof $response.body === 'string') ? $response.body : '';
  if (!body) { $done({}); return; }

  var root;
  try { root = JSON.parse(body); } catch (e) { $done({}); return; }
  if (!root || typeof root !== 'object') { $done({}); return; }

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

  function applyAll(u) { applyGold(u); applyXp(u); applyUnlock(u); }

  var changed = false;

  if (Object.prototype.toString.call(root.responses) === '[object Array]' && root.responses.length >= 2) {
    var r0 = root.responses[0];
    if (!r0 || typeof r0 !== 'object' || typeof r0.body !== 'string' || !r0.body) {
      $done({});
      return;
    }
    var u0;
    try { u0 = JSON.parse(r0.body); } catch (e) { $done({}); return; }
    if (!u0 || typeof u0 !== 'object') { $done({}); return; }
    applyAll(u0);
    r0.body = JSON.stringify(u0);
    changed = true;
    root.responses[0] = r0;
  } else if (root && typeof root === 'object' &&
             (root.shopItems !== undefined || root.subscriberLevel !== undefined ||
              root.currentCourse !== undefined ||
              (root.id && root.trackingProperties))) {

    applyAll(root);
    changed = true;
  } else {
    $done({});
    return;
  }

  if (!changed) { $done({}); return; }
  var out = JSON.stringify(root);
  if (out === body) { log('no-change'); $done({}); return; }

  var shownSub = 'n/a';
  try {
    if (Object.prototype.toString.call(root.responses) === '[object Array]' && root.responses[0] && root.responses[0].body) {
      shownSub = JSON.parse(root.responses[0].body).subscriberLevel;
    } else if (root.subscriberLevel !== undefined) {
      shownSub = root.subscriberLevel;
    }
  } catch (e) { shownSub = 'n/a'; }
  log('ok vip sub=' + shownSub + ' xp=' + cfg.xp_boost + ' x' + cfg.multiplier +
      ' unlock=' + cfg.unlock_all + ' ' + body.length + '->' + out.length);

  var DROP = {
    'content-length': 1, 'content-encoding': 1, 'transfer-encoding': 1,
    'connection': 1, 'keep-alive': 1, etag: 1, digest: 1, 'content-md5': 1
  };
  var src = ($response && $response.headers) || {};
  var hdr = {};
  for (var h in src) {
    if (!Object.prototype.hasOwnProperty.call(src, h)) continue;
    if (DROP[String(h).toLowerCase()]) continue;
    hdr[h] = src[h];
  }
  $done({ body: out, headers: hdr });
})();
