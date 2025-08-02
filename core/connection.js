import { Boom } from '@hapi/boom';
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import { db } from '../database/db.js';
import crypto from 'crypto';

// Configuración del logger para no mostrar mensajes excesivos en la consola
const logger = pino({ level: 'silent' });

/**
 * Genera un token de autenticación único y seguro.
 * @returns {string} El token generado.
 */
function generateToken() {
  return crypto.randomBytes(20).toString('hex');
}

/**
 * Inicia y gestiona la conexión con WhatsApp.
 */
async function connectToWhatsApp() {
  // Carga el estado de autenticación desde un archivo.
  // Esto permite que la sesión se guarde y no se necesite escanear el QR cada vez.
  const { state, saveCreds } = await useMultiFileAuthState('session-data');

  // Obtiene la última versión de Baileys
  const { version, isLatest } = await fetchLatestBaileysVersion();
  console.log(`Usando Baileys v${version.join('.')}, ¿es la última?: ${isLatest}`);

  const sock = makeWASocket({
    version,
    auth: {
      creds: state.creds,
      // Almacena en caché las claves de señal para un inicio más rápido
      keys: makeCacheableSignalKeyStore(state.keys, logger),
    },
    printQRInTerminal: true, // Imprime el QR en la terminal
    logger,
    // Opciones para solicitar código de 8 dígitos si está disponible
    // Se requiere un navegador para esto, por lo que en un entorno de servidor puro,
    // el QR es el método principal.
    // getMessage: async (key) => {
    //   return { conversation: 'hello' };
    // },
  });

  // Manejador de eventos de conexión
  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (connection === 'close') {
      const shouldReconnect = (lastDisconnect.error instanceof Boom)
        && lastDisconnect.error.output.statusCode !== DisconnectReason.loggedOut;

      console.log(
        'Conexión cerrada debido a:',
        lastDisconnect.error,
        ', reconectando:',
        shouldReconnect
      );

      // Reconectar si no se ha cerrado la sesión
      if (shouldReconnect) {
        connectToWhatsApp();
      }
    } else if (connection === 'open') {
      console.log('Conexión abierta con WhatsApp.');

      const userJid = sock.user.id;
      const user = db.data.users.find(u => u.jid === userJid);

      if (!user) {
        const token = generateToken();
        const newUser = {
          jid: userJid,
          token: token,
          role: 'user', // Rol por defecto
          stats: { commands_used: 0 },
          logs: [],
          createdAt: new Date().toISOString(),
        };
        db.data.users.push(newUser);
        await db.write();

        console.log(`Nuevo usuario registrado: ${userJid}. Token generado.`);

        await sock.sendMessage(userJid, {
          text: `✅ ¡Bienvenido a Adonix Bot Web! ✅\n\nTu token de acceso personal es:\n\n*${token}*\n\nUsa este token para acceder a tu panel de control en nuestro sitio web. ¡No lo compartas con nadie!`,
        });

      } else {
        console.log(`Usuario reconectado: ${userJid}`);
      }
    }
  });

  // Manejador para guardar las credenciales actualizadas
  sock.ev.on('creds.update', saveCreds);

  // Manejador de mensajes entrantes
  sock.ev.on('messages.upsert', (m) => {
    console.log('Mensaje recibido:', JSON.stringify(m, undefined, 2));
    // Aquí se procesarán los comandos en el futuro
  });

  return sock;
}

export { connectToWhatsApp };
