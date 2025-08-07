const express = require('express');
const cors = require('cors');
const categoryRoutes = require('./routes/category');
const productRoutes = require('./routes/product');
const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});