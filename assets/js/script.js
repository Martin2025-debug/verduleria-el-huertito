document.addEventListener('DOMContentLoaded', () => {
  // marca para que el index sepa que el externo se cargó
  window.__huertito_loaded = true;
  console.log('[Huertito] script.js externo CARGADO');

  // Estado
  let carrito = JSON.parse(localStorage.getItem('carrito') || '[]');

  // DOM
  const cartCount = document.getElementById('cart-count');

  // --- Toast: crea contenedor y fuerza estilos inline para evitar choques de CSS ---
  (function ensureToast() {
    if (!document.getElementById('toast')) {
      const t = document.createElement('div');
      t.id = 'toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      t.setAttribute('aria-atomic', 'true');
      document.body.appendChild(t);
    }
  })();

  let toastTimer = null;


function showToast(message, onUndo = null) {
  // 1) Asegura el contenedor
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    document.body.appendChild(el);
  }

  // 2) Estilos inline para evitar choques de CSS
  Object.assign(el.style, {
    position: 'fixed',
    left: '50%',
    bottom: '24px',
    transform: 'translateX(-50%)',
    minWidth: '260px',
    maxWidth: '90vw',
    padding: '12px 16px',
    borderRadius: '10px',
    background: '#111827',
    color: '#fff',
    fontWeight: '600',
    boxShadow: '0 10px 30px rgba(0,0,0,.25)',
    zIndex: '999999',
    opacity: '0',
    pointerEvents: 'none',
    transition: 'opacity .2s, transform .2s',
    display: 'block'
  });

  // 3) Contenido
  el.textContent = message;
  if (onUndo && typeof onUndo === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Deshacer';
    Object.assign(btn.style, {
      marginLeft: '12px',
      textDecoration: 'underline',
      cursor: 'pointer',
      fontWeight: '700',
      background: 'none',
      border: '0',
      color: 'inherit'
    });
    btn.onclick = () => { onUndo(); hide(); };
    el.appendChild(btn);
  }

  // 4) Mostrar + auto-ocultar
  void el.offsetHeight; // reflow para transición
  el.style.opacity = '1';
  el.style.transform = 'translateX(-50%) translateY(-6px)';
  el.style.pointerEvents = 'auto';

  clearTimeout(showToast._t);
  showToast._t = setTimeout(hide, 2200);

  function hide() {
    el.style.opacity = '0';
    el.style.transform = 'translateX(-50%)';
    el.style.pointerEvents = 'none';
  }
}


  // Helpers
  const guardar = () => localStorage.setItem('carrito', JSON.stringify(carrito));
  const actualizarBadge = () => {
    const total = carrito.reduce((a, it) => a + (Number(it.qty) || 0), 0);
    if (cartCount) cartCount.textContent = total;
  };
  // Formatea CLP
  const CLP = n => Number(n||0).toLocaleString('es-CL', { style:'currency', currency:'CLP', maximumFractionDigits:0 });

  // Helper común
  const syncAndRender = () => { guardar(); actualizarBadge(); renderCarritoBox(); };

  // Acciones por producto
  function agregarUno(name){
    const i = carrito.findIndex(x => x.name === name);
    if (i >= 0) { carrito[i].qty += 1; syncAndRender(); showToast(`+1 ${name}`); }
  }

  function quitarUno(name){
    const i = carrito.findIndex(x => x.name === name);
    if (i >= 0) {
      carrito[i].qty -= 1;
      if (carrito[i].qty <= 0) carrito.splice(i,1);
      syncAndRender(); showToast(`-1 ${name}`);
    }
  }

  function eliminarItem(name){
    const i = carrito.findIndex(x => x.name === name);
    if (i >= 0) {
      const backup = {...carrito[i]}; // copia el item
      carrito.splice(i,1);
      syncAndRender();
      showToast(`"${name}" eliminado.`, () => {
        // Deshacer
        const j = carrito.findIndex(x => x.name === backup.name);
        if (j >= 0) carrito[j].qty += backup.qty; else carrito.push(backup);
        syncAndRender(); showToast('Se deshizo la eliminación');
      });
    }
  }

  // Vaciar todo el carrito (con deshacer)
  function vaciarCarrito(){
    if (carrito.length === 0) return;
    const backup = carrito.map(x => ({...x})); // copia lista
    carrito = [];
    syncAndRender();
    showToast('Carrito vaciado.', () => {
      carrito = backup;
      syncAndRender(); showToast('Se restauró el carrito');
    });
  }

  // Render de la cajita "Tu carrito" (con botones)
  function renderCarritoBox() {
    const ul = document.getElementById('lista-carrito');
    const vacio = document.getElementById('carrito-vacio');
    const totalEl = document.getElementById('carrito-total');
    if (!ul || !totalEl || !vacio) return;

    ul.innerHTML = '';
    if (carrito.length === 0) {
      vacio.style.display = 'block';
      totalEl.textContent = CLP(0);
      return;
    }
    vacio.style.display = 'none';

    let total = 0;
    carrito.forEach(({name, price, qty}) => {
      total += price * qty;

      const li = document.createElement('li');
      li.innerHTML = `
      <span>${qty} × ${name} — <strong>${CLP(price*qty)}</strong></span>
      <span style="margin-left:8px; display:inline-flex; gap:6px;">
        <button type="button" data-action="dec" data-name="${name}">−</button>
        <button type="button" data-action="inc" data-name="${name}">+</button>
        <button type="button" data-action="del" data-name="${name}">Eliminar</button>
      </span>
    `;
      ul.appendChild(li);
    });

    totalEl.textContent = CLP(total);
  }
  const agregar = (name, price) => {
    const p = Number(price) || 0;
    const f = carrito.find(i => i.name === name);
  if (f) f.qty += 1; else carrito.push({ name, price: p, qty: 1 });
  guardar(); actualizarBadge(); renderCarritoBox();

    // acción de deshacer
    const undo = () => {
      const i = carrito.findIndex(it => it.name === name);
      if (i >= 0) {
        carrito[i].qty -= 1;
        if (carrito[i].qty <= 0) carrito.splice(i, 1);
        guardar(); actualizarBadge(); renderCarritoBox();
        showToast('Se deshizo la última acción');
      }
    };
    showToast(`"${name}" agregado al carrito.`, undo);
  };

  // Click en botones del catálogo
  document.querySelectorAll('.btn-add').forEach(btn => {
    btn.addEventListener('click', () => {
      const name  = (btn.dataset.name || '').trim();
  const price = btn.dataset.price;
      if (!name) return;
      agregar(name, price);

      // feedback visual en el botón (opcional)
      const prev = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Agregado ✓';
      setTimeout(() => { btn.disabled = false; btn.textContent = prev; }, 900);
    });
  });

  // Inicial
  actualizarBadge();
  renderCarritoBox();
  // Botón "Vaciar carrito"
  const btnVaciar = document.getElementById('btn-vaciar');
  if (btnVaciar) btnVaciar.addEventListener('click', vaciarCarrito);

  // Delegación de eventos en la lista (inc/dec/del)
  const ul = document.getElementById('lista-carrito');
  if (ul) {
    ul.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const name = btn.dataset.name;
      const action = btn.dataset.action;
      if (!name || !action) return;

      if (action === 'inc') return agregarUno(name);
      if (action === 'dec') return quitarUno(name);
      if (action === 'del') return eliminarItem(name);
    });
  }
});







// ====== VALIDACIONES FORMULARIO ======
(function () {
  const form = document.getElementById('form-contacto');
  if (!form) return; // Si no está en esta página, no hace nada

  const inputNombre = document.getElementById('nombre');
  const inputEmail = document.getElementById('email');
  const inputNotas = document.getElementById('mensaje');
  let formAlert = document.getElementById('form-alert');

  // si no existe formAlert, lo creamos (mantener compatibilidad)
  if (!formAlert) {
    formAlert = document.createElement('div');
    formAlert.id = 'form-alert';
    formAlert.className = 'form-alert';
    formAlert.setAttribute('role', 'alert');
    formAlert.hidden = true;
    form.insertBefore(formAlert, form.firstChild);
  }

  // Utilidad para mostrar/limpiar error de un campo
  function showError(inputEl, msg) {
    if (!inputEl) return;
    const wrap = inputEl.closest('.field') || inputEl.parentElement;
    let small = wrap.querySelector('.error-msg');
    if (!small) {
      small = document.createElement('small');
      small.className = 'error-msg';
      small.setAttribute('aria-live', 'polite');
      wrap.appendChild(small);
    }
    inputEl.classList.add('is-invalid');
    small.textContent = msg || 'Campo inválido';
  }
  function clearError(inputEl) {
    if (!inputEl) return;
    const wrap = inputEl.closest('.field') || inputEl.parentElement;
    const small = wrap.querySelector('.error-msg');
    inputEl.classList.remove('is-invalid');
    if (small) small.textContent = '';
  }

  // Reglas
  function validarNombre() {
    const v = (inputNombre.value || '').trim();
    if (v.length === 0) { showError(inputNombre, 'Ingresa tu nombre.'); return false; }
    if (v.length < 2)   { showError(inputNombre, 'El nombre debe tener al menos 2 caracteres.'); return false; }
    clearError(inputNombre);
    return true;
  }

  function validarEmail() {
    const v = (inputEmail.value || '').trim();
    // Regex simple y suficiente
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
    if (v.length === 0) { showError(inputEmail, 'Ingresa tu correo.'); return false; }
    if (!re.test(v))    { showError(inputEmail, 'Correo no válido (ej: nombre@dominio.com).'); return false; }
    clearError(inputEmail);
    return true;
  }

  function validarNotas() {
    const v = (inputNotas.value || '').trim();
    if (v.length > 300) { showError(inputNotas, 'Máximo 300 caracteres.'); return false; }
    clearError(inputNotas);
    return true;
  }

  function validarCarrito() {
    try {
      const carritoLocal = JSON.parse(localStorage.getItem('carrito') || '[]');
      if (!Array.isArray(carritoLocal) || carritoLocal.length === 0) {
        setFormAlert('Tu carrito está vacío. Agrega al menos 1 producto antes de enviar.', true);
        return false;
      }
      return true;
    } catch {
      setFormAlert('Ocurrió un problema leyendo tu carrito.', true);
      return false;
    }
  }

  function setFormAlert(msg, isError = false) {
    if (!formAlert) return;
    formAlert.hidden = false;
    formAlert.textContent = msg;
    formAlert.classList.toggle('is-error', !!isError);
  }
  function clearFormAlert() {
    if (!formAlert) return;
    formAlert.hidden = true;
    formAlert.textContent = '';
    formAlert.classList.remove('is-error');
  }

  // Eventos por campo
  inputNombre?.addEventListener('blur', validarNombre);
  inputEmail?.addEventListener('blur', validarEmail);
  inputNotas?.addEventListener('blur', validarNotas);

  inputNombre?.addEventListener('input', () => { if (inputNombre.classList.contains('is-invalid')) validarNombre(); });
  inputEmail?.addEventListener('input',  () => { if (inputEmail.classList.contains('is-invalid')) validarEmail(); });
  inputNotas?.addEventListener('input',  () => { if (inputNotas.classList.contains('is-invalid')) validarNotas(); });

  // Envío
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearFormAlert();

    const ok =
      validarNombre() &
      validarEmail() &
      validarNotas() &
      validarCarrito(); // bitwise intencional para evaluar todas

    if (!ok) return;

    setFormAlert('¡Gracias! Tu pedido fue enviado correctamente.', false);
    form.reset();
  });
})();
