-- Crear la base de datos
CREATE DATABASE IF NOT EXISTS qr_inventory;
USE qr_inventory;

-- Tabla de usuarios
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(191) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    role VARCHAR(50),
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabla de items
CREATE TABLE IF NOT EXISTS items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(191) NOT NULL UNIQUE,
    quantity INT NOT NULL DEFAULT 0,
    location VARCHAR(255),
    photos TEXT,
    qr TEXT,
    registeredBy VARCHAR(191),
    registeredName VARCHAR(255),
    registeredUnidad VARCHAR(255),
    registeredCargo VARCHAR(255),
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sku (sku)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Crear usuario para la aplicación
-- REEMPLAZA 'tu_contraseña' con una contraseña segura
CREATE USER IF NOT EXISTS 'qr_user'@'localhost' IDENTIFIED BY 'tu_contraseña';
GRANT ALL PRIVILEGES ON qr_inventory.* TO 'qr_user'@'localhost';
FLUSH PRIVILEGES;