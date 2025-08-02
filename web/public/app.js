document.addEventListener('DOMContentLoaded', () => {
  const socket = io();

  // Elementos del DOM
  const authContainer = document.getElementById('auth-container');
  const dashboardContainer = document.getElementById('dashboard-container');
  const tokenForm = document.getElementById('token-form');
  const tokenInput = document.getElementById('token-input');
  const errorMessage = document.getElementById('error-message');
  const logsContent = document.getElementById('logs-content');
  const logoutBtn = document.getElementById('logout-btn');

  // Cargar token desde localStorage si existe
  const savedToken = localStorage.getItem('authToken');
  if (savedToken) {
    socket.emit('authenticate', savedToken);
  }

  // Enviar token para autenticación
  tokenForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const token = tokenInput.value.trim();
    if (token) {
      socket.emit('authenticate', token);
    }
  });

  // Manejar éxito de autenticación
  socket.on('auth_success', (token) => {
    console.log('Autenticación exitosa.');
    localStorage.setItem('authToken', token);
    authContainer.classList.add('d-none');
    dashboardContainer.classList.remove('d-none');
    errorMessage.classList.add('d-none');
  });

  // Manejar error de autenticación
  socket.on('auth_error', (message) => {
    console.error('Error de autenticación:', message);
    localStorage.removeItem('authToken');
    errorMessage.textContent = message;
    errorMessage.classList.remove('d-none');
  });

  // Escuchar nuevos logs del servidor
  socket.on('new_log', (logMessage) => {
    const newLog = document.createTextNode(`${new Date().toLocaleTimeString()}: ${logMessage}\n`);
    logsContent.appendChild(newLog);
    logsContent.scrollTop = logsContent.scrollHeight; // Auto-scroll
  });

  // Manejar logout
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('authToken');
    authContainer.classList.remove('d-none');
    dashboardContainer.classList.add('d-none');
    tokenInput.value = '';
    // Opcional: informar al servidor sobre el logout
    // socket.emit('logout');
  });

  socket.on('connect', () => {
    console.log('Conectado al servidor Socket.io');
  });

  socket.on('disconnect', () => {
    console.log('Desconectado del servidor Socket.io');
  });
});
