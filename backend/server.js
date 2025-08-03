const express = require('express');
const cors = require('cors');
const pool = require('./db');
const { auth, authAdmin, authNormal, authStoreOwner, optionalAuth } = require('./auth');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

// Authentication Routes
app.post('/auth/signup', async (req, res) => {
    try {
        const { name, email, password, address } = req.body;
        if (!name || !email || !password || !address) {
            return res.status(400).send({ error: 'All fields are required.' });
        }
        if (name.length < 20 || name.length > 60) {
            return res.status(400).send({ error: 'Name must be between 20 and 60 characters.' });
        }
        if (address.length > 400) {
            return res.status(400).send({ error: 'Address must be less than 400 characters.' });
        }
        const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*])(?=.{8,16})/;
        if (!passwordRegex.test(password)) {
            return res.status(400).send({ error: 'Password must be 8-16 characters with one uppercase and one special character.' });
        }
        const emailCheck = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (emailCheck.rows.length > 0) {
            return res.status(400).send({ error: 'Email already exists.' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        await pool.query(
            'INSERT INTO users (name, email, password, address, role) VALUES ($1, $2, $3, $4, $5)',
            [name, email, hashedPassword, address, 'normal']
        );
        res.status(201).send({ message: 'User Signup successfully.' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error.' });
    }
});

app.post('/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (user.rows.length === 0) {
            return res.status(400).send({ error: 'Invalid credentials.' });
        }
        const isMatch = await bcrypt.compare(password, user.rows[0].password);
        if (!isMatch) {
            return res.status(400).send({ error: 'Invalid credentials.' });
        }
        const token = jwt.sign({ id: user.rows[0].id, role: user.rows[0].role }, 'roxiler_secret_key', { expiresIn: '1h' });
        res.send({ token, role: user.rows[0].role });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error.' });
    }
});

// User Management (Admin Only)
app.post('/users', auth, authAdmin, async (req, res) => {
    try {
        const { name, email, password, address, role } = req.body;
        if (!name || !email || !password || !address || !role) {
            return res.status(400).send({ error: 'All fields are required.' });
        }
        if (name.length < 20 || name.length > 60) {
            return res.status(400).send({ error: 'Name must be between 20 and 60 characters.' });
        }
        if (address.length > 400) {
            return res.status(400).send({ error: 'Address must be less than 400 characters.' });
        }
        const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*])(?=.{8,16})/;
        if (!passwordRegex.test(password)) {
            return res.status(400).send({ error: 'Password must be 8-16 characters with one uppercase and one special character.' });
        }
        if (!['admin', 'normal', 'store_owner'].includes(role)) {
            return res.status(400).send({ error: 'Invalid role.' });
        }
        const emailCheck = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (emailCheck.rows.length > 0) {
            return res.status(400).send({ error: 'Email already exists.' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        await pool.query(
            'INSERT INTO users (name, email, password, address, role) VALUES ($1, $2, $3, $4, $5)',
            [name, email, hashedPassword, address, role]
        );
        res.status(201).send({ message: 'User created successfully.' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error.' });
    }
});

app.get('/users', auth, authAdmin, async (req, res) => {
    try {
        const { name, email, address, role, sortBy, order } = req.query;
        let query = 'SELECT id, name, email, address, role FROM users';
        let conditions = [];
        let values = [];
        if (name) {
            conditions.push(`name ILIKE $${values.length + 1}`);
            values.push(`%${name}%`);
        }
        if (email) {
            conditions.push(`email ILIKE $${values.length + 1}`);
            values.push(`%${email}%`);
        }
        if (address) {
            conditions.push(`address ILIKE $${values.length + 1}`);
            values.push(`%${address}%`);
        }
        if (role) {
            conditions.push(`role = $${values.length + 1}`);
            values.push(role);
        }
        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }
        if (sortBy && ['name', 'email', 'address', 'role'].includes(sortBy)) {
            query += ` ORDER BY ${sortBy} ${order === 'desc' ? 'DESC' : 'ASC'}`;
        }
        const users = await pool.query(query, values);
        res.send(users.rows);
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error.' });
    }
});

app.get('/users/:id', auth, authAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const user = await pool.query('SELECT id, name, email, address, role FROM users WHERE id = $1', [id]);
        if (user.rows.length === 0) {
            return res.status(404).send({ error: 'User not found.' });
        }
        let userData = user.rows[0];
        if (userData.role === 'store_owner') {
            const store = await pool.query('SELECT id FROM stores WHERE owner_id = $1', [id]);
            if (store.rows.length > 0) {
                const avgRating = await pool.query('SELECT AVG(rating) as average FROM ratings WHERE store_id = $1', [store.rows[0].id]);
                userData.rating = avgRating.rows[0].average ? parseFloat(avgRating.rows[0].average).toFixed(2) : null;
            } else {
                userData.rating = null;
            }
        }
        res.send(userData);
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error.' });
    }
});

// Store Management
app.post('/stores', auth, authAdmin, async (req, res) => {
    try {
        const { name, email, address, owner_id } = req.body;
        if (!name || !email || !address || !owner_id) {
            return res.status(400).send({ error: 'All fields are required.' });
        }
        const owner = await pool.query('SELECT role FROM users WHERE id = $1', [owner_id]);
        if (owner.rows.length === 0 || owner.rows[0].role !== 'store_owner') {
            return res.status(400).send({ error: 'Owner must be a store_owner.' });
        }
        const emailCheck = await pool.query('SELECT * FROM stores WHERE email = $1', [email]);
        if (emailCheck.rows.length > 0) {
            return res.status(400).send({ error: 'Store email already exists.' });
        }
        await pool.query(
            'INSERT INTO stores (name, email, address, owner_id) VALUES ($1, $2, $3, $4)',
            [name, email, address, owner_id]
        );
        res.status(201).send({ message: 'Store created successfully.' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error.' });
    }
});

app.get('/stores', optionalAuth, async (req, res) => {
    try {
        const { name, address, sortBy, order } = req.query;
        let query = `
            SELECT s.id, s.name, s.email, s.address, 
            AVG(r.rating) as overall_rating
            FROM stores s
            LEFT JOIN ratings r ON s.id = r.store_id
        `;
        let conditions = [];
        let values = [];
        if (name) {
            conditions.push(`s.name ILIKE $${values.length + 1}`);
            values.push(`%${name}%`);
        }
        if (address) {
            conditions.push(`s.address ILIKE $${values.length + 1}`);
            values.push(`%${address}%`);
        }
        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }
        query += ' GROUP BY s.id';
        if (sortBy && ['name', 'address', 'overall_rating'].includes(sortBy)) {
            query += ` ORDER BY ${sortBy} ${order === 'desc' ? 'DESC' : 'ASC'}`;
        }
        const stores = await pool.query(query, values);
        let result = stores.rows.map(store => ({
            id: store.id,
            name: store.name,
            email: store.email,
            address: store.address,
            overall_rating: store.overall_rating ? parseFloat(store.overall_rating).toFixed(2) : null
        }));
        if (req.user && req.user.role === 'normal') {
            const userId = req.user.id;
            for (let store of result) {
                const userRating = await pool.query('SELECT rating FROM ratings WHERE user_id = $1 AND store_id = $2', [userId, store.id]);
                store.user_rating = userRating.rows.length > 0 ? userRating.rows[0].rating : null;
            }
        }
        res.send(result);
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error.' });
    }
});

// Rating Management
app.post('/ratings', auth, authNormal, async (req, res) => {
    try {
        const { store_id, rating } = req.body;
        const user_id = req.user.id;
        if (!store_id || !rating) {
            return res.status(400).send({ error: 'Store ID and rating are required.' });
        }
        if (rating < 1 || rating > 5) {
            return res.status(400).send({ error: 'Rating must be between 1 and 5.' });
        }
        const store = await pool.query('SELECT * FROM stores WHERE id = $1', [store_id]);
        if (store.rows.length === 0) {
            return res.status(404).send({ error: 'Store not found.' });
        }
        await pool.query(
            'INSERT INTO ratings (user_id, store_id, rating) VALUES ($1, $2, $3) ON CONFLICT (user_id, store_id) DO UPDATE SET rating = $3',
            [user_id, store_id, rating]
        );
        res.status(201).send({ message: 'Rating submitted successfully.' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error.' });
    }
});

app.get('/ratings/own', auth, authStoreOwner, async (req, res) => {
    try {
        const user_id = req.user.id;
        const store = await pool.query('SELECT id FROM stores WHERE owner_id = $1', [user_id]);
        if (store.rows.length === 0) {
            return res.status(404).send({ error: 'Store not found.' });
        }
        const store_id = store.rows[0].id;
        const ratings = await pool.query(
            'SELECT u.name, r.rating, r.created_at FROM ratings r JOIN users u ON r.user_id = u.id WHERE r.store_id = $1',
            [store_id]
        );
        const avgRating = await pool.query('SELECT AVG(rating) as average FROM ratings WHERE store_id = $1', [store_id]);
        res.send({
            ratings: ratings.rows,
            average_rating: avgRating.rows[0].average ? parseFloat(avgRating.rows[0].average).toFixed(2) : null
        });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error.' });
    }
});

// Dashboard (Admin)
app.get('/dashboard/admin', auth, authAdmin, async (req, res) => {
    try {
        const totalUsers = await pool.query('SELECT COUNT(*) FROM users');
        const totalStores = await pool.query('SELECT COUNT(*) FROM stores');
        const totalRatings = await pool.query('SELECT COUNT(*) FROM ratings');
        res.send({
            total_users: totalUsers.rows[0].count,
            total_stores: totalStores.rows[0].count,
            total_ratings: totalRatings.rows[0].count
        });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error.' });
    }
});

// Password Update
app.put('/users/password', auth, async (req, res) => {
    try {
        const { current_password, new_password } = req.body;
        const user_id = req.user.id;
        if (!current_password || !new_password) {
            return res.status(400).send({ error: 'Current and new passwords are required.' });
        }
        const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*])(?=.{8,16})/;
        if (!passwordRegex.test(new_password)) {
            return res.status(400).send({ error: 'New password must be 8-16 characters with one uppercase and one special character.' });
        }
        const user = await pool.query('SELECT password FROM users WHERE id = $1', [user_id]);
        const isMatch = await bcrypt.compare(current_password, user.rows[0].password);
        if (!isMatch) {
            return res.status(400).send({ error: 'Current password is incorrect.' });
        }
        const hashedPassword = await bcrypt.hash(new_password, 10);
        await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, user_id]);
        res.send({ message: 'Password updated successfully.' });
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Server error.' });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));