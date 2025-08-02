import { JSONFile, Low } from 'lowdb';
import path from 'path';

// Define la estructura de datos por defecto para la base de datos
const defaultData = {
  users: [],       // Almacenará información de usuarios, tokens, etc.
  stats: {         // Estadísticas globales
    messages_processed: 0,
    commands_executed: 0,
  },
  logs: [],        // Logs de eventos importantes
};

// Configura la ruta al archivo de la base de datos
const dbFile = path.join(process.cwd(), 'database', 'database.json');

// Crea una instancia de la base de datos
const adapter = new JSONFile(dbFile);
const db = new Low(adapter, defaultData);

/**
 * Carga la base de datos desde el archivo.
 * Es necesario llamar a esta función al inicio de la aplicación.
 */
async function initializeDatabase() {
  await db.read();
  // Si el archivo no existe, se crea con los datos por defecto
  db.data = db.data || defaultData;
  await db.write();
  console.log('Base de datos inicializada en:', dbFile);
}

export { db, initializeDatabase };
