(function (root) {
  const DEFAULT_URL = 'https://ghosts.velo514.bainer.ca/index.php';
  const shareCore = () => typeof module !== "undefined" && module.exports ? require("../platform/sharecore.js") : root.RQ.shareCore;

  // Seed DEFAULT_URL for new/unconfigured saves; keep explicit opt-outs (ghostApi === '').
  function migrate(settings) {
    const url = shareCore().baseUrl(settings.shareUrl);
    if (url === 'https://velo514.bainer.ca/index.php' && settings.ghostApi === url) {
      settings.shareUrl = settings.ghostApi = DEFAULT_URL;
      return true;
    }
    if (url && (url.startsWith('http:') || settings.ghostApi === url)) return false;
    if (settings.ghostApi === '' && !settings.shareUrl && !settings.shareAuto && settings.reportMode === "local") return false;
    settings.shareUrl = DEFAULT_URL;
    settings.ghostApi = DEFAULT_URL;
    settings.shareAuto = false;
    settings.reportMode = "local";
    return true;
  }

  const api = { DEFAULT_URL, migrate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.RQ = root.RQ || {}).shareCfg = api;
})(typeof window !== 'undefined' ? window : globalThis);
