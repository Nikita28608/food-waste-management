
require('dotenv').config();

const mysql = require('mysql2');

const connection = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: true }
    : undefined
});

connection.connect((error) => {
    if (error) {
        console.log('Database connection failed:', error);
    } else {
        console.log('FoodConnect Database Connected!');
    }
});

module.exports = connection;
