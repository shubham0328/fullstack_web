const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',        // Replace with your PostgreSQL username
    host: 'localhost',
    database: 'roxiler_assignment',
    password: 'ps',    // Replace with your PostgreSQL password
    port: 5432,
});

module.exports = pool;