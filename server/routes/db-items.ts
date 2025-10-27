import { Router } from 'express';
import { db } from '../db/database';

const router = Router();

// Listar todos los items
router.get('/items', async (req, res) => {
    try {
        const items = await db.query('SELECT * FROM items ORDER BY updatedAt DESC');
        res.json(items);
    } catch (error) {
        console.error('Error al obtener items:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Obtener un item por ID
router.get('/items/:id', async (req, res) => {
    try {
        const item = await db.getOne('SELECT * FROM items WHERE id = ?', [req.params.id]);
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
router.post('/items', async (req, res) => {
    try {
        const result = await db.insert('items', {
            name: req.body.name,
            sku: req.body.sku,
            quantity: req.body.quantity || 0,
            location: req.body.location,
            photos: req.body.photos ? JSON.stringify(req.body.photos) : null,
            qr: req.body.qr,
            registeredBy: req.body.registeredBy,
            registeredName: req.body.registeredName,
            registeredUnidad: req.body.registeredUnidad,
            registeredCargo: req.body.registeredCargo,
            updatedAt: new Date()
        });
        
        const newItem = await db.getOne('SELECT * FROM items WHERE id = ?', [(result as any).insertId]);
        res.status(201).json(newItem);
    } catch (error) {
        if ((error as any).code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'SKU ya existe' });
        }
        console.error('Error al crear item:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Actualizar un item
router.patch('/items/:id', async (req, res) => {
    try {
        const updateData: any = {};
        
        // Solo actualizar los campos proporcionados
        ['name', 'quantity', 'location', 'photos'].forEach(field => {
            if (field in req.body) {
                updateData[field] = field === 'photos' ? 
                    JSON.stringify(req.body[field]) : 
                    req.body[field];
            }
        });
        
        updateData.updatedAt = new Date();

        await db.update('items', updateData, 'id = ?', [req.params.id]);
        
        const updatedItem = await db.getOne('SELECT * FROM items WHERE id = ?', [req.params.id]);
        if (!updatedItem) {
            return res.status(404).json({ error: 'Item no encontrado' });
        }
        
        res.json(updatedItem);
    } catch (error) {
        console.error('Error al actualizar item:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Eliminar un item
router.delete('/items/:id', async (req, res) => {
    try {
        const result = await db.delete('items', 'id = ?', [req.params.id]);
        if ((result as any).affectedRows === 0) {
            return res.status(404).json({ error: 'Item no encontrado' });
        }
        res.status(204).send();
    } catch (error) {
        console.error('Error al eliminar item:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

export default router;