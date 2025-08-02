import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from '../database/db.js';

// Helper para obtener el __dirname en ESModules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Inicia el servidor web Express y el servidor de Socket.io.
 * @param {object} botInstance - La instancia del bot de WhatsApp para comunicación.
 */
function startWebServer(botInstance) {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer);
  const PORT = process.env.PORT || 3000;

  // Servir archivos estáticos desde el directorio 'public'
  app.use(express.static(path.join(__dirname, 'public')));

  // Ruta principal del dashboard
  app.get('/', (req, res) => {
    // En el futuro, aquí se servirá el 'index.html'
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
  });

  // Manejo de conexiones de Socket.io
  io.on('connection', (socket) => {
    console.log('Un cliente se ha conectado al servidor web vía Socket.io');

    socket.on('disconnect', () => {
      console.log('Un cliente se ha desconectado.');
    });

    // Manejar autenticación por token
    socket.on('authenticate', (token) => {
      console.log(`Cliente ${socket.id} intenta autenticarse con el token: ${token}`);

      // Buscar el usuario por el token en la base de datos
      const user = db.data.users.find(u => u.token === token);

      if (user) {
        // Guardar la información del usuario en el socket para uso futuro
        socket.user = user;
        console.log(`Autenticación exitosa para el usuario: ${user.jid}`);

        // Unir el socket a una "sala" específica del usuario para notificaciones privadas
        socket.join(user.jid);

        // Enviar confirmación al cliente
        socket.emit('auth_success', token);

        // Enviar un log de bienvenida al panel
        socket.emit('new_log', '¡Autenticación exitosa! Bienvenido a tu panel.');

      } else {
        console.log(`Token inválido recibido: ${token}`);
        socket.emit('auth_error', 'El token proporcionado es inválido o ha expirado.');
      }
    });
  });

  httpServer.listen(PORT, () => {
    console.log(`Servidor web escuchando en http://localhost:${PORT}`);
  });

  // Devolvemos la instancia de 'io' para que el bot pueda emitir eventos
  return io;
}

export { startWebServer };
