const AD_PATHS = 'title ad_pm img_gif idea_id ad_report label source intranet_only ad_cm content_type PROTOCOL img ad_ratio'.split(' ');
try {
  const obj = JSON.parse($response.body);
  if (obj && obj.result && Array.isArray(obj.result.links)) {
    obj.result.links = obj.result.links.map((link) => {
      if (link && typeof link === 'object' && link.content_type === 27) {
        for (const k of AD_PATHS) delete link[k];
      }
      return link;
    });
  }
  $done({ body: JSON.stringify(obj) });
} catch (e) {
  $done({});
}
