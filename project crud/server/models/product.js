const pool = require('../config/db');
class Product {
  static async create(name, categoryId) {
    const result = await pool.query(
      'INSERT INTO products(name, category_id) VALUES($1, $2) RETURNING *',
      [name, categoryId]
    );
    return result.rows[0];
  }
  static async findAll(page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    const result = await pool.query(
      `SELECT p.id AS product_id, p.name AS product_name, 
              c.name AS category_name, c.id AS category_id
       FROM products p
       JOIN categories c ON p.category_id = c.id
       ORDER BY p.id
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    const countResult = await pool.query('SELECT COUNT(*) FROM products');
    return {
      data: result.rows,
      total: parseInt(countResult.rows[0].count),
      page,
      limit
    };
  }
  static async findById(id) {
    const result = await pool.query(
      `SELECT p.id AS product_id, p.name AS product_name, 
              c.name AS category_name, c.id AS category_id
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.id = $1`,
      [id]
    );
    return result.rows[0];
  }
  static async update(id, name, categoryId) {
    const result = await pool.query(
      'UPDATE products SET name = $1, category_id = $2 WHERE id = $3 RETURNING *',
      [name, categoryId, id]
    );
    return result.rows[0];
  }
  static async delete(id) {
    await pool.query('DELETE FROM products WHERE id = $1', [id]);
  }
}
module.exports = Product;