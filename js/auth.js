/**
 * LilaBeats · Pantalla de acceso (login / registro simulado)
 * Se ejecuta solo en index.html.
 */
(function () {
  'use strict';

  const $ = sel => document.querySelector(sel);

  const form         = $('#auth-form');
  const tabs         = $('#auth-tabs');
  const nameField    = $('#field-name');
  const nameGroup    = $('#field-name-group');
  const emailInput   = $('#email');
  const passInput    = $('#pass');
  const repeatGroup  = $('#field-repeat-group');
  const repeatInput  = $('#pass-repeat');
  const submitBtn    = $('#submit-btn');
  const errorBox     = $('#auth-error');
  const togglePass   = $('#toggle-pass');

  let mode = 'login'; // 'login' | 'register'

  function setMode(next) {
    mode = next;
    tabs.querySelectorAll('.auth-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
      btn.setAttribute('aria-selected', btn.dataset.mode === mode ? 'true' : 'false');
    });
    const registering = mode === 'register';
    nameGroup.hidden = !registering;
    repeatGroup.hidden = !registering;
    submitBtn.textContent = registering ? 'Crear cuenta' : 'Iniciar sesión';
    $('#auth-subtitle').textContent = registering
      ? 'Crea tu cuenta para empezar a escuchar.'
      : 'Inicia sesión para seguir escuchando.';
    hideError();
  }

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
  }
  function hideError() {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  tabs.addEventListener('click', e => {
    const btn = e.target.closest('.auth-tab');
    if (btn) setMode(btn.dataset.mode);
  });

  if (togglePass) {
    togglePass.addEventListener('click', () => {
      const showing = passInput.type === 'text';
      passInput.type = showing ? 'password' : 'text';
      if (repeatInput && !repeatGroup.hidden) repeatInput.type = showing ? 'password' : 'text';
      togglePass.textContent = showing ? 'Mostrar' : 'Ocultar';
    });
  }

  function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  function enter(user) {
    LB.store.session.set(user.id);
    location.href = 'app.html';
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    hideError();

    const email = emailInput.value.trim();
    const pass = passInput.value;

    if (!validEmail(email)) return showError('Ingresa un correo electrónico válido.');
    if (pass.length < 6) return showError('La contraseña debe tener al menos 6 caracteres.');

    if (mode === 'register') {
      const name = $('#name').value.trim();
      const repeat = repeatInput.value;
      if (name.length < 2) return showError('Escribe un nombre de al menos 2 caracteres.');
      if (pass !== repeat) return showError('Las contraseñas no coinciden.');
      if (LB.store.users.findByEmail(email)) return showError('Ya existe una cuenta con ese correo.');
      enter(LB.store.users.add({ name, email, pass }));
      return;
    }

    const user = LB.store.users.findByEmail(email);
    if (!user) return showError('No encontramos una cuenta con ese correo.');
    if (user.pass !== pass) return showError('La contraseña no es correcta.');
    enter(user);
  });

  // Acceso rápido como invitado (crea/usa la cuenta demo@lilabeats.app)
  $('#demo-btn').addEventListener('click', () => {
    hideError();
    let user = LB.store.users.findByEmail('demo@lilabeats.app');
    if (!user) user = LB.store.users.add({ name: 'Invitado', email: 'demo@lilabeats.app', pass: 'demo123' });
    enter(user);
  });

  // Si ya hay sesión abierta, ir directo a la app
  if (LB.store.session.get()) {
    const u = LB.store.currentUser();
    if (u) location.replace('app.html');
  }
})();