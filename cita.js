(function () {
  var f = document.getElementById('form-cita'); if (!f) return;
  var URL_CITAS = f.dataset.url, hueco = null, libres = {};
  var dia = f.elements.fecha, horas = document.getElementById('horas'), msg = document.getElementById('cita-msg'), btn = f.querySelector('button[type=submit]');
  function say(t, ok) { msg.textContent = t; msg.className = 'cita-msg ' + (ok ? 'ok' : 'error'); }
  function fmt(d) { var x = new Date(d + 'T12:00:00'); return x.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }); }
  function pintaHoras() {
    horas.innerHTML = ''; hueco = null;
    (libres[dia.value] || []).forEach(function (h) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = h; b.setAttribute('aria-pressed', 'false');
      b.onclick = function () { hueco = h; [].forEach.call(horas.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); }); };
      horas.appendChild(b);
    });
  }
  dia.addEventListener('change', pintaHoras);
  f.classList.add('cargando');
  fetch(URL_CITAS).then(function (r) { return r.json(); }).then(function (d) {
    libres = d.libres || {};
    Object.keys(libres).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = fmt(k); dia.appendChild(o); });
    f.classList.remove('cargando');
    if (!dia.options.length) say('Ahora mismo no hay huecos online. Escríbenos por WhatsApp.', false);
  }).catch(function () { f.classList.remove('cargando'); say('No hemos podido cargar los huecos. Escríbenos por WhatsApp al 680 181 002.', false); });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!dia.value || !hueco) return say('Elige día y hora.', false);
    btn.disabled = true; say('Reservando…', true);
    var p = { nombre: f.elements.nombre.value, email: f.elements.email.value, telefono: f.elements.telefono.value, servicio: f.elements.servicio.value, fecha: dia.value, hora: hueco, acepta: f.elements.acepta.checked, web: f.elements.web.value };
    fetch(URL_CITAS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) })
      .then(function (r) { return r.json(); }).then(function (r) {
        if (r.ok) { f.reset(); horas.innerHTML = ''; say('¡Cita reservada para el ' + (r.cuando || fmt(p.fecha) + ' a las ' + p.hora) + '! Te hemos enviado un correo de confirmación.', true); }
        else { btn.disabled = false; say(r.error || 'No se ha podido reservar.', false); }
      }).catch(function () { btn.disabled = false; say('Error de conexión. Escríbenos por WhatsApp al 680 181 002.', false); });
  });
})();
