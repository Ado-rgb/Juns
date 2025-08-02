import { connectToWhatsApp } from './core/connection.js';
import { startWebServer } from './web/server.js';
import { initializeDatabase } from './database/db.js';

/**
 * Función principal para iniciar el bot y el servidor web.
 */
async function main() {
  try {
    console.log('Iniciando Adonix Bot Web...');

    // 1. Inicializar la base de datos
    await initializeDatabase();

    // 2. Conectar a WhatsApp
    const bot = await connectToWhatsApp();

    // 3. Iniciar el servidor web y pasarle la instancia del bot
    // Esto permitirá que el servidor web envíe datos desde el bot a los clientes.
    const io = startWebServer(bot);

    // Adjuntar la instancia de 'io' al bot para que el bot pueda emitir eventos
    // a los clientes web a través del servidor.
    // Ejemplo: bot.io = io;

    console.log('Adonix Bot Web se ha iniciado correctamente.');

  } catch (error) {
    console.error('Error fatal durante el inicio:', error);
    process.exit(1); // Salir con código de error
  }
}

// Iniciar la aplicación
main();
