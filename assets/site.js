/* İçerik sayfaları: kaydırınca beliren "Mısır'a sor" çubuğu (mod ve konu sayfaları). Dış istek yok; kapatma yalnızca bu sekmede hatırlanır. */
(function () {
  var bar = document.getElementById('sbar'), x = document.getElementById('sbarX');
  if (!bar || !x) return;
  var KEY = 'moodcorn-sbar-closed';
  try { if (sessionStorage.getItem(KEY) === '1') return; } catch (e) { /* depolama kapalıysa çubuk yine çalışır */ }
  var shown = false;
  function update() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var want = y > Math.max(480, window.innerHeight * 0.55);
    if (want !== shown) { shown = want; bar.hidden = !want; }
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  x.addEventListener('click', function () {
    bar.hidden = true;
    window.removeEventListener('scroll', update);
    window.removeEventListener('resize', update);
    try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* önemli değil */ }
  });
  update();
})();
