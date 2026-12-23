const AD_PATHS = 'title ad_pm img_gif idea_id ad_report label source intranet_only ad_cm content_type PROTOCOL img ad_ratio'.split(' ');
try {
  const obj = JSON.parse($response.body);
  const links = obj && obj.result && obj.result.links;
  let changed = false;
  if (Array.isArray(links)) {
    for (const link of links) {
      if (link && link.content_type === 27) {
        for (const k of AD_PATHS) delete link[k];
        changed = true;
      }
    }
  }
  $done(changed ? { body: JSON.stringify(obj) } : {});
} catch (e) {
  $done({});
}
