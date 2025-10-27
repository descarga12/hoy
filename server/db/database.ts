import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Cargar variables de entorno
dotenv.config();

// Configuración de la conexión
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Función para probar la conexión
export async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Conexión a la base de datos exitosa');
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ Error conectando a la base de datos:', error);
        return false;
    }
}

// Funciones helper para operaciones comunes
export const db = {
    // Consulta simple
    query: async (sql: string, params?: any[]) => {
        try {
            const [results] = await pool.execute(sql, params);
            return results;
        } catch (error) {
            console.error('Error en consulta SQL:', error);
            throw error;
        }
    },

    // Obtener un solo registro
    getOne: async (sql: string, params?: any[]) => {
        try {
            const [rows] = await pool.execute(sql, params);
            return (rows as any[])[0] || null;
        } catch (error) {
            console.error('Error en consulta SQL:', error);
            throw error;
        }
    },

    // Insertar registros
    insert: async (table: string, data: Record<string, any>) => {
        const keys = Object.keys(data);
        const values = Object.values(data);
        const sql = `
            INSERT INTO ${table} 
            (${keys.join(', ')}) 
            VALUES 
            (${keys.map(() => '?').join(', ')})
        `;
        
        try {
            const [result] = await pool.execute(sql, values);
            return result;
        } catch (error) {
            console.error('Error insertando datos:', error);
            throw error;
        }
    },

    // Actualizar registros
    update: async (table: string, data: Record<string, any>, where: string, whereParams: any[]) => {
        const sets = Object.keys(data).map(key => `${key} = ?`).join(', ');
        const values = [...Object.values(data), ...whereParams];
        const sql = `UPDATE ${table} SET ${sets} WHERE ${where}`;
        
        try {
            const [result] = await pool.execute(sql, values);
            return result;
        } catch (error) {
            console.error('Error actualizando datos:', error);
            throw error;
        }
    },

    // Eliminar registros
    delete: async (table: string, where: string, whereParams: any[]) => {
        const sql = `DELETE FROM ${table} WHERE ${where}`;
        
        try {
            const [result] = await pool.execute(sql, whereParams);
            return result;
        } catch (error) {
            console.error('Error eliminando datos:', error);
            throw error;
        }
    }
};

export default pool;