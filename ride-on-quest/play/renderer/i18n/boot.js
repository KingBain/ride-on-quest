// Montréal's assets load asynchronously. Localize the shell before they arrive.
RQ.i18n.apply(document);
document.getElementById('boot-loading').textContent = RQ.i18n.t('ui.loading');
