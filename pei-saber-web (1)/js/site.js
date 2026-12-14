(function(){
  var WA = '573192493401';
  var REGISTRO_URL = 'https://script.google.com/macros/s/AKfycbxP1lwmtTJj0ngtBfIfsSWMZJMcua8RbSrN992JkO8DqR-zYujD2V02NmF_8vVYPQJ6WA/exec';
  var CLAVE = 'pei_diagnostico';

  function waUrl(t){ return 'https://wa.me/' + WA + (t ? '?text=' + encodeURIComponent(t) : ''); }
  document.querySelectorAll('[data-wa]').forEach(function(a){ a.href = waUrl(a.getAttribute('data-wa')); });

  function guardar(o){ try{ sessionStorage.setItem(CLAVE, JSON.stringify(o)); }catch(e){} }
  function leer(){ try{ return JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); }catch(e){ return null; } }
  function el(tag, cls, txt){ var n = document.createElement(tag); if(cls) n.className = cls; if(txt != null) n.textContent = txt; return n; }

  /* ---------- AUTODIAGNÓSTICO ---------- */
  document.querySelectorAll('.quiz').forEach(function(box){
    var D = JSON.parse(box.getAttribute('data-quiz'));
    var res = box.querySelector('.qres'), prog = box.querySelector('.qprog');
    var listas = box.querySelectorAll('.qlist');
    var tipo = D.tipos.length > 1 ? -1 : 0;
    var resp = D.tipos.map(function(t){ return t.preguntas.map(function(){ return null; }); });
    var raiz = box.closest('section'), base = location.pathname.replace(/[^/]*$/, '');
    var contacto = (document.querySelector('.links a.cta') || {}).getAttribute ? document.querySelector('.links a.cta').getAttribute('href') : '../contacto/';

    function pintar(){
      if(tipo < 0){ prog.textContent = 'Elija el tipo de entidad para empezar.'; res.hidden = true; return; }
      var r = resp[tipo], T = D.tipos[tipo];
      var n = r.filter(function(x){ return x; }).length;
      if(n < r.length){
        prog.textContent = n + ' de ' + r.length + ' respondidas';
        res.hidden = true; return;
      }
      prog.textContent = '';
      var ok = [], abiertas = [];
      r.forEach(function(v, i){
        var f = T.frases[i];
        if(v === 'si') ok.push(f[0]); else abiertas.push(v === 'no' ? f[1] : f[2]);
      });
      res.textContent = '';
      res.appendChild(el('h3', null, 'Su resumen'));
      var cols = el('div', 'cols');
      [['ok', 'Lo que ya tiene', ok, 'Ninguno de estos puntos está resuelto todavía.'],
       ['open', 'Lo que queda abierto', abiertas, 'Nada: todas sus respuestas fueron Sí.']].forEach(function(c){
        var d = el('div', c[0]); d.appendChild(el('h4', null, c[1]));
        if(c[2].length){ var ul = el('ul'); c[2].forEach(function(t){ ul.appendChild(el('li', null, t)); }); d.appendChild(ul); }
        else d.appendChild(el('p', 'vacio', c[3]));
        cols.appendChild(d);
      });
      res.appendChild(cols);
      res.appendChild(el('p', 'cierre', abiertas.length ? T.cierre.abierto : T.cierre.solido));
      var pend = [];
      r.forEach(function(v, i){ if(v !== 'si') pend.push('• ' + T.preguntas[i] + ' ' + (v === 'no' ? 'No' : 'No sé')); });
      var msg = T.wa + (pend.length ? '\nEstas fueron las preguntas que respondí con No o No sé:\n' + pend.join('\n') : '\nRespondí Sí a todas las preguntas.');
      var btns = el('div', 'btns');
      var a = el('a', 'btn btn-wa', 'Enviar mi resumen por WhatsApp');
      a.href = waUrl(msg); a.target = '_blank'; a.rel = 'noopener';
      var b = el('a', 'btn btn-ghost', 'Dejar mis datos'); b.href = contacto;
      btns.appendChild(a); btns.appendChild(b); res.appendChild(btns);
      res.hidden = false;
      guardar({
        pagina: D.id, tipo: T.nombre || '',
        respuestas: T.preguntas.map(function(q, i){ return q + ' ' + ({si:'Sí', no:'No', nose:'No sé'})[r[i]]; }),
        abiertas: abiertas
      });
    }

    box.querySelectorAll('.qtipos button').forEach(function(btn){
      btn.addEventListener('click', function(){
        tipo = +btn.getAttribute('data-tipo');
        box.querySelectorAll('.qtipos button').forEach(function(x){ x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'); });
        listas.forEach(function(l){ l.hidden = +l.getAttribute('data-set') !== tipo; });
        pintar();
      });
    });
    listas.forEach(function(l){
      var set = +l.getAttribute('data-set');
      l.querySelectorAll('.q').forEach(function(li, i){
        li.querySelectorAll('.qbtns button').forEach(function(btn){
          btn.addEventListener('click', function(){
            resp[set][i] = btn.getAttribute('data-v');
            li.querySelectorAll('.qbtns button').forEach(function(x){ x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'); });
            var antes = res.hidden;
            pintar();
            if(antes && !res.hidden) res.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest'});
          });
        });
      });
    });
    pintar();
  });

  /* ---------- FORMULARIO DE CONTACTO ---------- */
  var f = document.getElementById('contacto');
  if(!f) return;
  var diag = leer();
  if(diag && diag.respuestas){
    var aviso = el('p', 'diag', 'Junto con sus datos enviaremos el resumen del autodiagnóstico que respondió, para llegar a la reunión conociendo su caso.');
    f.insertBefore(aviso, document.getElementById('cMsgErr'));
  }
  function val(id){ return (document.getElementById(id).value || '').replace(/\s+/g,' ').trim(); }
  function mark(id, bad){ document.getElementById(id).classList.toggle('bad', !!bad); }

  f.addEventListener('submit', function(ev){
    ev.preventDefault();
    var err = document.getElementById('cMsgErr'); err.textContent = '';
    var req = ['cNombre','cTel','cColegio','cCiudad','cCal'], falta = false;
    req.forEach(function(id){ var m = !val(id); mark(id, m); if(m) falta = true; });
    var telOk = val('cTel').replace(/\D/g,'').length >= 7;
    if(val('cTel') && !telOk){ mark('cTel', true); falta = true; }
    var ok = document.getElementById('cOk').checked;
    if(falta || !ok){
      err.textContent = (val('cTel') && !telOk) ? 'Escriba un número de teléfono válido.' :
        (!falta && !ok ? 'Para enviar, autorice el uso de sus datos.' : 'Complete los campos marcados.');
      return;
    }
    if(val('cWeb')) return; /* trampa anti-spam */
    var d = {
      nombre: val('cNombre'), docente: val('cNombre'), telefono: val('cTel'), contacto: val('cTel'),
      colegio: val('cColegio'), ciudad: val('cCiudad'), calendario: val('cCal'),
      interes: val('cInt'), mensaje: val('cMsg'), origen: location.href, fecha: new Date().toISOString(),
      diagnostico: diag && diag.respuestas ? (diag.pagina + (diag.tipo ? ' (' + diag.tipo + ')' : '') + ' | ' + diag.respuestas.join(' | ')) : '',
      abiertas: diag && diag.abiertas ? diag.abiertas.join(' ') : ''
    };
    var btn = document.getElementById('cBtn'); btn.disabled = true; btn.textContent = 'Enviando…';
    function listo(){ f.classList.add('sent'); btn.textContent = 'Datos enviados'; }
    function fallo(){ err.textContent = 'No se pudo enviar. Escríbanos por WhatsApp.'; btn.disabled = false; btn.textContent = 'Enviar mis datos'; }
    try{
      fetch(REGISTRO_URL, {method:'POST', mode:'no-cors', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(d)}).then(listo, fallo);
    }catch(e){ fallo(); }
  });
})();
