
(function () {
  var actual = document.querySelector('.indice-lateral .actual');
  if (actual && actual.scrollIntoView) actual.scrollIntoView({ block: 'center' });
  var entrada = document.getElementById('buscar'), caja = document.getElementById('resultados');
  if (!entrada || !window.INDICE_BUSQUEDA) return;
  function normal(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  var indice = window.INDICE_BUSQUEDA.map(function (p) { return { t: p.t, u: p.u, x: p.x, n: normal(p.t + ' ' + p.x) }; });
  function escapar(t) { return t.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  entrada.addEventListener('input', function () {
    var q = normal(entrada.value.trim());
    if (q.length < 3) { caja.style.display = 'none'; return; }
    var hallados = [];
    indice.forEach(function (p) {
      var i = p.n.indexOf(q);
      if (i >= 0) {
        var cuenta = p.n.split(q).length - 1;
        var j = normal(p.x).indexOf(q);
        var trozo = j >= 0 ? p.x.substring(Math.max(0, j - 60), j + 90) : '';
        hallados.push({ p: p, c: cuenta, s: trozo });
      }
    });
    hallados.sort(function (a, b) { return b.c - a.c; });
    caja.innerHTML = hallados.length ? hallados.slice(0, 12).map(function (h) {
      return '<a href="' + h.p.u + '"><b>' + escapar(h.p.t) + '</b><span>…' + escapar(h.s) + '…</span></a>';
    }).join('') : '<a><span>Sin resultados</span></a>';
    caja.style.display = 'block';
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.buscar')) caja.style.display = 'none'; });
})();
