// Page contract (core/README.md): window.READY, window.render(t), window.DUR, window.TEXTS(t).
const M = await import('./film.js');
await M.init();
const Q = new URLSearchParams(location.search);
window.DUR = +(Q.get('to') ?? M.DUR);
window.render = t => M.frame(t);
window.TEXTS = t => M.texts(t);
window.SUBS = () => M.subtitles();
window.READY = true;
