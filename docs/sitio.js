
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
  // Botón flotante: al seleccionar un fragmento de un capítulo, abre el formulario con él.
  var cuerpo = document.querySelector('.contenido');
  var pagina = location.pathname.split('/').pop() || 'index.html';
  if (cuerpo && /^(capitulo-|parte-|cierre|glosario)/.test(pagina)) {
    var boton = document.createElement('button');
    boton.id = 'sugerir-fragmento'; boton.type = 'button'; boton.textContent = 'Sugerir una mejora';
    document.body.appendChild(boton);
    var elegido = null;
    function seccionDe(nodo) {
      var el = nodo.nodeType === 1 ? nodo : nodo.parentElement, h = null;
      document.querySelectorAll('.contenido h2[id]').forEach(function (h2) {
        if (h2.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) h = h2.id;
      });
      return h;
    }
    document.addEventListener('mouseup', function (e) {
      if (e.target === boton) return;
      setTimeout(function () {
        var sel = window.getSelection(), texto = sel ? sel.toString().trim() : '';
        if (texto.length < 8 || !sel.rangeCount || !cuerpo.contains(sel.anchorNode)) { boton.style.display = 'none'; return; }
        var r = sel.getRangeAt(0).getBoundingClientRect();
        elegido = { frag: texto.slice(0, 1200), sec: seccionDe(sel.anchorNode) };
        boton.style.top = (window.scrollY + r.bottom + 6) + 'px';
        boton.style.left = Math.max(8, window.scrollX + r.left + r.width / 2 - 70) + 'px';
        boton.style.display = 'block';
      }, 0);
    });
    boton.addEventListener('click', function () {
      if (!elegido) return;
      var q = 'cap=' + encodeURIComponent(pagina) + (elegido.sec ? '&sec=' + encodeURIComponent(elegido.sec) : '');
      try { sessionStorage.setItem('fragmento-sugerencia', elegido.frag); } catch (e) { q += '&frag=' + encodeURIComponent(elegido.frag.slice(0, 600)); }
      location.href = 'sugerencias.html?' + q;
    });
  }

  // Formulario de sugerencias.
  var form = document.getElementById('form-sugerencia');
  if (!form) return;
  var datos = JSON.parse(document.getElementById('datos-sugerencias').textContent);
  var cap = form.capitulo, sec = form.seccion, estado = document.getElementById('f-estado');
  var cargado = Date.now();
  function llenarSecciones(elegida) {
    var lista = datos.secciones[cap.value] || [];
    sec.innerHTML = '<option value="">Todo el capítulo</option>' + lista.map(function (s) {
      return '<option value="' + s[0] + '">' + s[1].replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</option>';
    }).join('');
    sec.disabled = !lista.length;
    if (elegida) sec.value = elegida;
  }
  cap.addEventListener('change', function () { llenarSecciones(); cap.classList.remove('invalido'); });
  var params = new URLSearchParams(location.search);
  if (params.get('cap') && cap.querySelector('option[value="' + CSS.escape(params.get('cap')) + '"]')) {
    cap.value = params.get('cap'); llenarSecciones(params.get('sec'));
  }
  var frag = params.get('frag');
  try { frag = sessionStorage.getItem('fragmento-sugerencia') || frag; sessionStorage.removeItem('fragmento-sugerencia'); } catch (e) {}
  if (frag) form.fragmento.value = frag;
  if (!datos.url) {
    estado.textContent = 'El formulario todavía no está conectado: por ahora no se pueden enviar sugerencias.';
    estado.className = 'estado error';
  }
  function texto(sel) { var o = sel.options[sel.selectedIndex]; return o && o.value ? o.textContent : ''; }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var malos = [];
    if (!cap.value) malos.push(cap);
    if (form.problema.value.trim().length < 5) malos.push(form.problema);
    if (form.correo.value && !form.correo.checkValidity()) malos.push(form.correo);
    form.querySelectorAll('.invalido').forEach(function (x) { x.classList.remove('invalido'); });
    malos.forEach(function (x) { x.classList.add('invalido'); });
    var tipo = form.querySelector('input[name=tipo]:checked');
    if (malos.length || !tipo) {
      estado.textContent = 'Falta ' + (!cap.value ? 'elegir el capítulo' : !tipo ? 'elegir el tipo de sugerencia'
        : form.problema.value.trim().length < 5 ? 'describir qué mejorarías' : 'revisar el correo') + '.';
      estado.className = 'estado error'; (malos[0] || form.querySelector('input[name=tipo]')).focus(); return;
    }
    if (form.sitio_web.value || Date.now() - cargado < 3000) { estado.textContent = '¡Gracias!'; estado.className = 'estado ok'; return; }
    if (!datos.url) return;
    var envio = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      capitulo_id: cap.value, capitulo: texto(cap), seccion_id: sec.value, seccion: texto(sec),
      tipo: tipo.value, tipo_texto: tipo.parentElement.textContent.trim(),
      fragmento: form.fragmento.value.trim(), problema: form.problema.value.trim(), propuesta: form.propuesta.value.trim(),
      perfil: form.perfil.value, nombre: form.nombre.value.trim(), correo: form.correo.value.trim(),
      agradecer: form.agradecer.checked ? 'sí' : 'no', version: datos.version, sitio_web: form.sitio_web.value
    };
    var boton = form.querySelector('button[type=submit]');
    boton.disabled = true; estado.textContent = 'Enviando…'; estado.className = 'estado';
    function listo() {
      estado.textContent = '¡Gracias! Recibimos tu sugerencia.'; estado.className = 'estado ok';
      ['fragmento', 'problema', 'propuesta'].forEach(function (n) { form[n].value = ''; });
      form.querySelectorAll('input[name=tipo]').forEach(function (x) { x.checked = false; });
      boton.disabled = false; cargado = Date.now();
    }
    fetch(datos.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(envio) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) listo(); else throw new Error(j && j.error || 'error'); })
      .catch(function () {
        // Si el navegador no deja leer la respuesta, se reintenta sin leerla.
        fetch(datos.url, { method: 'POST', mode: 'no-cors', body: JSON.stringify(envio) })
          .then(listo)
          .catch(function () {
            estado.textContent = 'No pudimos enviar la sugerencia. Revisa tu conexión e inténtalo de nuevo.';
            estado.className = 'estado error'; boton.disabled = false;
          });
      });
  });
})();
