const { Pool } = require('pg');
const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'nimapdb',
  password: 'vaibhav',
  port: 5432,
});
module.exports = pool;