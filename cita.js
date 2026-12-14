(function () {
  var f = document.getElementById('form-cita'); if (!f) return;
  var URL_CITAS = f.dataset.url, CLAVE = 'atelen-citas', hueco = null, libres = {}, listo = false;
  var dia = f.elements.fecha, horas = document.getElementById('horas'), msg = document.getElementById('cita-msg'), btn = f.querySelector('button[type=submit]');
  function say(t, ok) { msg.textContent = t; msg.className = 'cita-msg ' + (ok ? 'ok' : 'error'); }
  function fmt(d) { var x = new Date(d + 'T12:00:00'); return x.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function pintaHoras() {
    horas.innerHTML = ''; hueco = null;
    if (!dia.value) return;
    if (!listo) { horas.textContent = 'Comprobando horas libres…'; return; }
    var hs = libres[dia.value] || [];
    if (!hs.length) { horas.textContent = 'Ese día ya no tiene huecos. Elige otro.'; return; }
    hs.forEach(function (h) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = h; b.setAttribute('aria-pressed', 'false');
      b.onclick = function () { hueco = h; [].forEach.call(horas.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); }); };
      horas.appendChild(b);
    });
  }
  function pintaDias(lista) {
    var sel = dia.value;
    while (dia.options.length > 1) dia.remove(1);
    lista.forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = fmt(k); dia.appendChild(o); });
    if (sel && lista.indexOf(sel) > -1) dia.value = sel;
    pintaHoras();
  }
  // Días laborables previstos (se muestran al instante, antes de saber las horas libres)
  function diasPrevistos() {
    var r = [], d = new Date(); d.setHours(12, 0, 0, 0);
    for (var i = 0; i < 30; i++) { d.setDate(d.getDate() + 1); var w = d.getDay(); if (w > 0 && w < 6) r.push(iso(d)); }
    return r;
  }
  function aplica(d) { libres = d.libres || {}; listo = true; pintaDias(Object.keys(libres)); if (!dia.options.length || dia.options.length < 2) say('Ahora mismo no hay huecos online. Escríbenos por WhatsApp.', false); else say('', true); }
  dia.addEventListener('change', pintaHoras);

  // 1) Pintar ya: con lo guardado de la última visita o, si no hay, con los días previstos
  var cache = null; try { cache = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (e) {}
  if (cache && cache.d && cache.d.libres && Date.now() - cache.t < 86400000) {
    var hoy = iso(new Date()); libres = {}; Object.keys(cache.d.libres).forEach(function (k) { if (k > hoy) libres[k] = cache.d.libres[k]; });
    listo = true; pintaDias(Object.keys(libres));
  } else { pintaDias(diasPrevistos()); }

  // 2) Comprobar en segundo plano y actualizar sin que el cliente espere
  fetch(URL_CITAS).then(function (r) { return r.json(); }).then(function (d) {
    try { localStorage.setItem(CLAVE, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
    aplica(d);
  }).catch(function () { if (!listo) say('No hemos podido cargar los huecos. Escríbenos por WhatsApp al 680 181 002.', false); });

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!dia.value || !hueco) return say(listo ? 'Elige día y hora.' : 'Estamos comprobando las horas libres, un segundo.', false);
    btn.disabled = true; say('Reservando…', true);
    var p = { nombre: f.elements.nombre.value, email: f.elements.email.value, telefono: f.elements.telefono.value, servicio: f.elements.servicio.value, fecha: dia.value, hora: hueco, acepta: f.elements.acepta.checked, web: f.elements.web.value };
    fetch(URL_CITAS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) })
      .then(function (r) { return r.json(); }).then(function (r) {
        try { localStorage.removeItem(CLAVE); } catch (e) {}
        if (r.ok) { f.reset(); horas.innerHTML = ''; say('¡Cita reservada para el ' + (r.cuando || fmt(p.fecha) + ' a las ' + p.hora) + '! Te hemos enviado un correo de confirmación.', true); }
        else { btn.disabled = false; say(r.error || 'No se ha podido reservar.', false); }
      }).catch(function () { btn.disabled = false; say('Error de conexión. Escríbenos por WhatsApp al 680 181 002.', false); });
  });
})();
