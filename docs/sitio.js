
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

(function () {
  // Formulario de sugerencias.
  var form = document.getElementById('form-sugerencia');
  if (!form) return;
  var datos = JSON.parse(document.getElementById('datos-sugerencias').textContent);
  var cap = form.capitulo, estado = document.getElementById('f-estado');
  var cargado = Date.now();
  var pedido = new URLSearchParams(location.search).get('cap');
  if (pedido) Array.prototype.forEach.call(cap.options, function (o) { if (o.value === pedido) cap.value = pedido; });
  if (!datos.url) {
    estado.textContent = 'El formulario todavía no está conectado: por ahora no se pueden enviar sugerencias.';
    estado.className = 'estado error';
  }
  function aviso(texto, clase) { estado.textContent = texto; estado.className = 'estado ' + (clase || ''); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var sug = form.sugerencia.value.trim();
    form.querySelectorAll('.invalido').forEach(function (x) { x.classList.remove('invalido'); });
    if (!cap.value) { cap.classList.add('invalido'); cap.focus(); return aviso('Falta elegir el capítulo.', 'error'); }
    if (sug.length < 5) { form.sugerencia.classList.add('invalido'); form.sugerencia.focus(); return aviso('Falta escribir la sugerencia.', 'error'); }
    if (form.correo.value && !form.correo.checkValidity()) { form.correo.classList.add('invalido'); form.correo.focus(); return aviso('Revisa el correo.', 'error'); }
    if (form.sitio_web.value || Date.now() - cargado < 5000) return aviso('¡Gracias!', 'ok');
    if (!datos.url) return;
    var envio = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      capitulo_id: cap.value, capitulo: cap.options[cap.selectedIndex].textContent,
      sugerencia: sug, nombre: form.nombre.value.trim(), correo: form.correo.value.trim(),
      version: datos.version, sitio_web: form.sitio_web.value, t: Date.now() - cargado,
      turnstile: (form.querySelector('[name="cf-turnstile-response"]') || {}).value || ''
    };
    var boton = form.querySelector('button[type=submit]');
    boton.disabled = true; aviso('Enviando…');
    function listo() {
      aviso('¡Gracias! Recibimos tu sugerencia.', 'ok');
      form.sugerencia.value = ''; boton.disabled = false; cargado = Date.now();
      if (window.turnstile) try { window.turnstile.reset(); } catch (e) {}
    }
    function fallo(texto) { boton.disabled = false; aviso(texto, 'error'); }
    fetch(datos.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(envio) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok) return listo();
        if (j && j.error === 'captcha') return fallo('Completa la verificación antes de enviar.');
        // El servidor respondió con un error: se muestra, no se reintenta.
        if (window.console) console.error('Sugerencias:', j && j.error);
        fallo('No pudimos guardar la sugerencia (' + ((j && j.error) || 'error desconocido') + '). Inténtalo más tarde.');
      }, function () {
        // Si el navegador no deja leer la respuesta, se reintenta sin leerla.
        fetch(datos.url, { method: 'POST', mode: 'no-cors', body: JSON.stringify(envio) })
          .then(listo)
          .catch(function () {
            boton.disabled = false;
            aviso('No pudimos enviar la sugerencia. Revisa tu conexión e inténtalo de nuevo.', 'error');
          });
      });
  });
})();
