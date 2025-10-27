import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Asegurarse de que el directorio existe
const dbDir = path.join(__dirname, 'data');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'inventory.db');
const db = new Database(dbPath);

// Habilitar claves foráneas
db.pragma('foreign_keys = ON');

// Crear las tablas si no existen
db.exec(`
    CREATE TABLE IF NOT EXISTS User (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT,
        role TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ResetToken (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token TEXT UNIQUE NOT NULL,
        userId INTEGER NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        expiresAt DATETIME NOT NULL,
        FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Item (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        sku TEXT UNIQUE NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 0,
        location TEXT,
        photos TEXT,
        qr TEXT,
        registeredBy TEXT,
        registeredName TEXT,
        registeredUnidad TEXT,
        registeredCargo TEXT,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Trigger para actualizar updatedAt en User
    CREATE TRIGGER IF NOT EXISTS user_update_trigger 
    AFTER UPDATE ON User
    BEGIN
        UPDATE User SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

    -- Trigger para actualizar updatedAt en Item
    CREATE TRIGGER IF NOT EXISTS item_update_trigger
    AFTER UPDATE ON Item
    BEGIN
        UPDATE Item SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;
`);

// Funciones helper para las operaciones comunes
export const dbHelper = {
    // Usuarios
    createUser: db.prepare(`
        INSERT INTO User (username, password, name, role)
        VALUES (?, ?, ?, ?)
    `),
    
    getUserByUsername: db.prepare(`
        SELECT * FROM User WHERE username = ?
    `),

    // Items
    createItem: db.prepare(`
        INSERT INTO Item (name, sku, quantity, location, photos, qr, registeredBy, registeredName, registeredUnidad, registeredCargo)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `),

    updateItem: db.prepare(`
        UPDATE Item 
        SET name = coalesce(?, name),
            quantity = coalesce(?, quantity),
            location = coalesce(?, location),
            photos = coalesce(?, photos)
        WHERE id = ?
    `),

    getAllItems: db.prepare(`
        SELECT * FROM Item ORDER BY updatedAt DESC
    `),

    getItemById: db.prepare(`
        SELECT * FROM Item WHERE id = ?
    `),

    getItemBySku: db.prepare(`
        SELECT * FROM Item WHERE sku = ?
    `),

    deleteItem: db.prepare(`
        DELETE FROM Item WHERE id = ?
    `),

    // Reset Tokens
    createResetToken: db.prepare(`
        INSERT INTO ResetToken (token, userId, expiresAt)
        VALUES (?, ?, ?)
    `),

    getValidResetToken: db.prepare(`
        SELECT * FROM ResetToken 
        WHERE token = ? AND expiresAt > CURRENT_TIMESTAMP
    `),

    deleteResetToken: db.prepare(`
        DELETE FROM ResetToken WHERE token = ?
    `)
};

export default db;