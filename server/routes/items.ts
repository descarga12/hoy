import { Router } from 'express';
import { dbHelper } from '../db/sqlite';

const router = Router();

// Listar todos los items
router.get('/items', (req, res) => {
    try {
        const items = dbHelper.getAllItems.all();
        res.json(items);
    } catch (error) {
        console.error('Error al obtener items:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Obtener un item por ID
router.get('/items/:id', (req, res) => {
    try {
        const item = dbHelper.getItemById.get(req.params.id);
        if (!item) {
            return res.status(404).json({ error: 'Item no encontrado' });
        }
        res.json(item);
    } catch (error) {
        console.error('Error al obtener item:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Crear un nuevo item
router.post('/items', (req, res) => {
    try {
        const { name, sku, quantity, location, photos, qr, registeredBy, registeredName, registeredUnidad, registeredCargo } = req.body;
        
        // Verificar si el SKU ya existe
        const existing = dbHelper.getItemBySku.get(sku);
        if (existing) {
            return res.status(409).json({ error: 'SKU ya existe' });
        }

        const result = dbHelper.createItem.run(
            name,
            sku,
            quantity || 0,
            location,
            photos ? JSON.stringify(photos) : null,
            qr,
            registeredBy,
            registeredName,
            registeredUnidad,
            registeredCargo
        );

        const newItem = dbHelper.getItemById.get(result.lastInsertRowid);
        res.status(201).json(newItem);
    } catch (error) {
        console.error('Error al crear item:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Actualizar un item
router.patch('/items/:id', (req, res) => {
    try {
        const { name, quantity, location, photos } = req.body;
        const result = dbHelper.updateItem.run(
            name,
            quantity,
            location,
            photos ? JSON.stringify(photos) : undefined,
            req.params.id
        );

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Item no encontrado' });
        }

        const updatedItem = dbHelper.getItemById.get(req.params.id);
        res.json(updatedItem);
    } catch (error) {
        console.error('Error al actualizar item:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Eliminar un item
router.delete('/items/:id', (req, res) => {
    try {
        const result = dbHelper.deleteItem.run(req.params.id);
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Item no encontrado' });
        }
        res.status(204).send();
    } catch (error) {
        console.error('Error al eliminar item:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

export default router;