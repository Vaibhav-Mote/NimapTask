const fs = require('fs').promises;
const path = require('path');
const archiver = require('archiver');

async function createProjectZip() {
  const projectRoot = 'project';

  const directories = [
    'server/config',
    'server/controllers',
    'server/models',
    'server/routes',
    'client/src/app/components/category/category-list',
    'client/src/app/components/category/category-form',
    'client/src/app/components/product/product-list',
    'client/src/app/components/product/product-form',
    'client/src/app/services',
    'client/src/environments',
    'client/src/assets'
  ];

  const files = {
    'server/package.json': JSON.stringify({
      name: 'server',
      version: '1.0.0',
      scripts: { start: 'node server.js', dev: 'nodemon server.js' },
      dependencies: { express: '^4.17.1', mysql2: '^2.3.3', cors: '^2.8.5' },
      devDependencies: { nodemon: '^2.0.15' }
    }, null, 2),
    'server/config/db.js': `const mysql = require('mysql2/promise');
    const pool = mysql.createPool({
      host: 'localhost',
      user: 'root',
      password: 'your_password',
      database: 'inventory_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
    module.exports = pool;`,
    'server/models/category.js': `const pool = require('../config/db');
    class Category {
      static async create(name) {
        const [result] = await pool.execute(
          'INSERT INTO categories (name) VALUES (?)',
          [name]
        );
        const [category] = await pool.execute(
          'SELECT * FROM categories WHERE id = ?',
          [result.insertId]
        );
        return category[0];
      }
      static async findAll() {
        const [rows] = await pool.execute('SELECT * FROM categories');
        return rows;
      }
      static async findById(id) {
        const [rows] = await pool.execute('SELECT * FROM categories WHERE id = ?', [id]);
        return rows[0];
      }
      static async update(id, name) {
        await pool.execute(
          'UPDATE categories SET name = ? WHERE id = ?',
          [name, id]
        );
        const [rows] = await pool.execute('SELECT * FROM categories WHERE id = ?', [id]);
        return rows[0];
      }
      static async delete(id) {
        await pool.execute('DELETE FROM categories WHERE id = ?', [id]);
      }
    }
    module.exports = Category;`,
    'server/models/product.js': `const pool = require('../config/db');
    class Product {
      static async create(name, categoryId) {
        const [result] = await pool.execute(
          'INSERT INTO products (name, category_id) VALUES (?, ?)',
          [name, categoryId]
        );
        const [product] = await pool.execute(
          'SELECT p.id AS product_id, p.name AS product_name, c.name AS category_name, c.id AS category_id FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?',
          [result.insertId]
        );
        return product[0];
      }
      static async findAll(page = 1, limit = 10) {
        const offset = (page - 1) * limit;
        const [rows] = await pool.execute(
          'SELECT p.id AS product_id, p.name AS product_name, c.name AS category_name, c.id AS category_id FROM products p JOIN categories c ON p.category_id = c.id ORDER BY p.id LIMIT ? OFFSET ?',
          [limit, offset]
        );
        const [count] = await pool.execute('SELECT COUNT(*) AS total FROM products');
        return {
          data: rows,
          total: count[0].total,
          page,
          limit
        };
      }
      static async findById(id) {
        const [rows] = await pool.execute(
          'SELECT p.id AS product_id, p.name AS product_name, c.name AS category_name, c.id AS category_id FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?',
          [id]
        );
        return rows[0];
      }
      static async update(id, name, categoryId) {
        await pool.execute(
          'UPDATE products SET name = ?, category_id = ? WHERE id = ?',
          [name, categoryId, id]
        );
        const [rows] = await pool.execute(
          'SELECT p.id AS product_id, p.name AS product_name, c.name AS category_name, c.id AS category_id FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?',
          [id]
        );
        return rows[0];
      }
      static async delete(id) {
        await pool.execute('DELETE FROM products WHERE id = ?', [id]);
      }
    }
    module.exports = Product;`,
    'server/controllers/categoryController.js': `const Category = require('../models/category');
    exports.createCategory = async (req, res) => {
      try {
        const { name } = req.body;
        const category = await Category.create(name);
        res.status(201).json(category);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    };
    exports.getCategories = async (req, res) => {
      try {
        const categories = await Category.findAll();
        res.json(categories);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    };
    exports.getCategory = async (req, res) => {
      try {
        const category = await Category.findById(req.params.id);
        if (!category) return res.status(404).json({ error: 'Category not found' });
        res.json(category);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    };
    exports.updateCategory = async (req, res) => {
      try {
        const { name } = req.body;
        const category = await Category.update(req.params.id, name);
        if (!category) return res.status(404).json({ error: 'Category not found' });
        res.json(category);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    };
    exports.deleteCategory = async (req, res) => {
      try {
        await Category.delete(req.params.id);
        res.status(204).send();
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    };`,
    'server/controllers/productController.js': `const Product = require('../models/product');
    exports.createProduct = async (req, res) => {
      try {
        const { name, categoryId } = req.body;
        const product = await Product.create(name, categoryId);
        res.status(201).json(product);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    };
    exports.getProducts = async (req, res) => {
      try {
        const { page = 1, limit = 10 } = req.query;
        const products = await Product.findAll(parseInt(page), parseInt(limit));
        res.json(products);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    };
    exports.getProduct = async (req, res) => {
      try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ error: 'Product not found' });
        res.json(product);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    };
    exports.updateProduct = async (req, res) => {
      try {
        const { name, categoryId } = req.body;
        const product = await Product.update(req.params.id, name, categoryId);
        if (!product) return res.status(404).json({ error: 'Product not found' });
        res.json(product);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    };
    exports.deleteProduct = async (req, res) => {
      try {
        await Product.delete(req.params.id);
        res.status(204).send();
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    };`,
    'server/routes/category.js': `const express = require('express');
    const router = express.Router();
    const categoryController = require('../controllers/categoryController');
    router.post('/', categoryController.createCategory);
    router.get('/', categoryController.getCategories);
    router.get('/:id', categoryController.getCategory);
    router.put('/:id', categoryController.updateCategory);
    router.delete('/:id', categoryController.deleteCategory);
    module.exports = router;`,
    'server/routes/product.js': `const express = require('express');
    const router = express.Router();
    const productController = require('../controllers/productController');
    router.post('/', productController.createProduct);
    router.get('/', productController.getProducts);
    router.get('/:id', productController.getProduct);
    router.put('/:id', productController.updateProduct);
    router.delete('/:id', productController.deleteProduct);
    module.exports = router;`,
    'server/server.js': `const express = require('express');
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
      console.log(\`Server running on port \${PORT}\`);
    });`,
    'client/package.json': JSON.stringify({
      name: 'client',
      version: '0.0.0',
      scripts: { ng: 'ng', start: 'ng serve', build: 'ng build', test: 'ng test' },
      private: true,
      dependencies: {
        '@angular/animations': '^16.2.0',
        '@angular/common': '^16.2.0',
        '@angular/compiler': '^16.2.0',
        '@angular/core': '^16.2.0',
        '@angular/forms': '^16.2.0',
        '@angular/platform-browser': '^16.2.0',
        '@angular/platform-browser-dynamic': '^16.2.0',
        '@angular/router': '^16.2.0',
        rxjs: '~7.8.0',
        tslib: '^2.5.0',
        'zone.js': '~0.13.0'
      },
      devDependencies: {
        '@angular-devkit/build-angular': '^16.2.14',
        '@angular/cli': '^16.2.14',
        '@angular/compiler-cli': '^16.2.0',
        '@types/jasmine': '~4.3.0',
        'jasmine-core': '~4.6.0',
        karma: '~6.4.0',
        'karma-chrome-launcher': '~3.2.0',
        'karma-jasmine': '~5.1.0',
        typescript: '~4.9.5'
      }
    }, null, 2),
    'client/angular.json': JSON.stringify({
      "$schema": "./node_modules/@angular/cli/lib/config/schema.json",
      version: 1,
      newProjectRoot: "projects",
      projects: {
        client: {
          projectType: "application",
          schematics: {},
          root: "",
          sourceRoot: "src",
          prefix: "app",
          architect: {
            build: {
              builder: "@angular-devkit/build-angular:application",
              options: {
                outputPath: { base: "dist/client" },
                index: "src/index.html",
                browser: "src/main.ts",
                polyfills: ["zone.js"],
                tsConfig: "tsconfig.app.json",
                assets: ["src/assets"],
                styles: ["src/styles.css"],
                scripts: []
              },
              configurations: {
                production: {
                  budgets: [
                    { type: "initial", maximumWarning: "2mb", maximumError: "5mb" },
                    { type: "anyComponentStyle", maximumWarning: "6kb", maximumError: "10kb" }
                  ],
                  outputHashing: "all",
                  optimization: { scripts: true, styles: { minify: true, inlineCritical: true }, fonts: { inline: true } },
                  sourceMap: false,
                  fileReplacements: [
                    { replace: "src/environments/environment.ts", with: "src/environments/environment.prod.ts" }
                  ]
                },
                development: { optimization: false, sourceMap: true, extractLicenses: false }
              },
              defaultConfiguration: "production"
            },
            serve: {
              builder: "@angular-devkit/build-angular:dev-server",
              configurations: {
                production: { buildTarget: "client:build:production" },
                development: { buildTarget: "client:build:development" }
              },
              defaultConfiguration: "development"
            },
            "extract-i18n": { builder: "@angular-devkit/build-angular:extract-i18n", options: { buildTarget: "client:build" } },
            test: {
              builder: "@angular-devkit/build-angular:karma",
              options: {
                polyfills: ["zone.js", "zone.js/testing"],
                tsConfig: "tsconfig.spec.json",
                karmaConfig: "karma.conf.js",
                assets: ["src/assets"],
                styles: ["src/styles.css"],
                scripts: []
              }
            }
          }
        }
      }
    }, null, 2),
    'client/tsconfig.json': JSON.stringify({
      compileOnSave: false,
      compilerOptions: {
        outDir: "./dist/out-tsc",
        forceConsistentCasingInFileNames: true,
        strict: true,
        noImplicitOverride: true,
        noPropertyAccessFromIndexSignature: true,
        noImplicitReturns: true,
        noFallthroughCasesInSwitch: true,
        sourceMap: true,
        declaration: false,
        downlevelIteration: true,
        experimentalDecorators: true,
        moduleResolution: "node",
        importHelpers: true,
        target: "ES2022",
        module: "ES2022",
        useDefineForClassFields: false,
        lib: ["ES2022", "dom"]
      },
      angularCompilerOptions: {
        enableI18nLegacyMessageIdFormat: false,
        strictInjectionParameters: true,
        strictInputAccessModifiers: true,
        strictTemplates: true
      }
    }, null, 2),
    'client/tsconfig.app.json': JSON.stringify({
      extends: "./tsconfig.json",
      compilerOptions: { outDir: "./dist/out-tsc", types: [] },
      files: ["src/main.ts"],
      include: ["src/**/*.d.ts"]
    }, null, 2),
    'client/tsconfig.spec.json': JSON.stringify({
      extends: "./tsconfig.json",
      compilerOptions: { outDir: "./dist/out-tsc/spec", types: ["jasmine"] },
      include: ["src/**/*.spec.ts", "src/**/*.d.ts"]
    }, null, 2),
    'client/src/index.html': `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><title>Inventory Management</title><base href="/" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body><app-root></app-root></body></html>`,
    'client/src/main.ts': `import { platformBrowserDynamic } from '@angular/platform-browser-dynamic'; import { AppModule } from './app/app.module'; platformBrowserDynamic().bootstrapModule(AppModule).catch(err => console.error(err));`,
    'client/src/styles.css': `body { font-family: Arial, sans-serif; margin: 0; padding: 20px; } .container { max-width: 1200px; margin: 0 auto; } .table { width: 100%; border-collapse: collapse; margin-bottom: 20px; } .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; } .table th { background-color: #f2f2f2; } .pagination { display: flex; gap: 10px; align-items: center; }`,
    'client/src/environments/environment.ts': `export const environment = { production: false };`,
    'client/src/environments/environment.prod.ts': `export const environment = { production: true };`,
    'client/karma.conf.js': `module.exports = function (config) { config.set({ basePath: '', frameworks: ['jasmine', '@angular-devkit/build-angular'], plugins: [require('karma-jasmine'), require('karma-chrome-launcher'), require('karma-jasmine-html-reporter'), require('@angular-devkit/build-angular/plugins/karma')], client: { jasmine: { random: false }, clearContext: false }, jasmineHtmlReporter: { suppressAll: true }, coverageReporter: { dir: require('path').join(__dirname, './coverage/client'), subdir: '.', reporters: [{ type: 'html' }, { type: 'text-summary' }] }, reporters: ['progress', 'kjhtml'], browsers: ['Chrome'], restartOnFileChange: true }); };`,
    'client/src/app/app.module.ts': `import { NgModule } from '@angular/core'; import { BrowserModule } from '@angular/platform-browser'; import { HttpClientModule } from '@angular/common/http'; import { FormsModule } from '@angular/forms'; import { AppComponent } from './app.component'; import { CategoryListComponent } from './components/category/category-list/category-list.component'; import { CategoryFormComponent } from './components/category/category-form/category-form.component'; import { ProductListComponent } from './components/product/product-list/product-list.component'; import { ProductFormComponent } from './components/product/product-form/product-form.component'; @NgModule({ declarations: [AppComponent, CategoryListComponent, CategoryFormComponent, ProductListComponent, ProductFormComponent], imports: [BrowserModule, HttpClientModule, FormsModule], bootstrap: [AppComponent] }) export class AppModule { }`,
    'client/src/app/app.component.html': `<div class="container"><h1>Inventory Management</h1><h2>Categories</h2><app-category-form (categoryAdded)="loadCategories()"></app-category-form><app-category-list [categories]="categories" (categoryDeleted)="loadCategories()"></app-category-list><h2>Products</h2><app-product-form [categories]="categories" (productAdded)="loadProducts()"></app-product-form><app-product-list [products]="products" [pagination]="pagination" (pageChanged)="changePage($event)" (productDeleted)="loadProducts()"></app-product-list></div>`,
    'client/src/app/app.component.ts': `import { Component, OnInit } from '@angular/core'; import { CategoryService } from './services/category.service'; import { ProductService } from './services/product.service'; @Component({ selector: 'app-root', templateUrl: './app.component.html' }) export class AppComponent implements OnInit { categories: any[] = []; products: any[] = []; pagination: any = { page: 1, limit: 10, total: 0 }; constructor(private categoryService: CategoryService, private productService: ProductService) {} ngOnInit() { this.loadCategories(); this.loadProducts(); } loadCategories() { this.categoryService.getCategories().subscribe(data => { this.categories = data; }); } loadProducts() { this.productService.getProducts(this.pagination.page, this.pagination.limit).subscribe(data => { this.products = data.data; this.pagination = { page: data.page, limit: data.limit, total: data.total }; }); } changePage(page: number) { this.pagination.page = page; this.loadProducts(); } }`,
    'client/src/app/services/category.service.ts': `import { Injectable } from '@angular/core'; import { HttpClient } from '@angular/common/http'; import { Observable } from 'rxjs'; @Injectable({ providedIn: 'root' }) export class CategoryService { private apiUrl = 'http://localhost:3000/api/categories'; constructor(private http: HttpClient) {} getCategories(): Observable<any> { return this.http.get(this.apiUrl); } createCategory(category: any): Observable<any> { return this.http.post(this.apiUrl, category); } updateCategory(id: number, category: any): Observable<any> { return this.http.put(\`\${this.apiUrl}/\${id}\`, category); } deleteCategory(id: number): Observable<any> { return this.http.delete(\`\${this.apiUrl}/\${id}\`); } }`,
    'client/src/app/services/product.service.ts': `import { Injectable } from '@angular/core'; import { HttpClient } from '@angular/common/http'; import { Observable } from 'rxjs'; @Injectable({ providedIn: 'root' }) export class ProductService { private apiUrl = 'http://localhost:3000/api/products'; constructor(private http: HttpClient) {} getProducts(page: number, limit: number): Observable<any> { return this.http.get(\`\${this.apiUrl}?page=\${page}&limit=\${limit}\`); } createProduct(product: any): Observable<any> { return this.http.post(this.apiUrl, product); } updateProduct(id: number, product: any): Observable<any> { return this.http.put(\`\${this.apiUrl}/\${id}\`, product); } deleteProduct(id: number): Observable<any> { return this.http.delete(\`\${this.apiUrl}/\${id}\`); } }`,
    'client/src/app/components/category/category-list/category-list.component.html': `<table class="table"><thead><tr><th>ID</th><th>Name</th><th>Actions</th></tr></thead><tbody><tr *ngFor="let category of categories"><td>{{ category.id }}</td><td>{{ category.name }}</td><td><button (click)="editCategory(category)">Edit</button><button (click)="deleteCategory(category.id)">Delete</button></td></tr></tbody></table>`,
    'client/src/app/components/category/category-list/category-list.component.ts': `import { Component, Input, Output, EventEmitter } from '@angular/core'; import { CategoryService } from '../../../services/category.service'; @Component({ selector: 'app-category-list', templateUrl: './category-list.component.html' }) export class CategoryListComponent { @Input() categories: any[] = []; @Output() categoryDeleted = new EventEmitter<void>(); constructor(private categoryService: CategoryService) {} editCategory(category: any) { const name = prompt('Enter new category name:', category.name); if (name) { this.categoryService.updateCategory(category.id, { name }).subscribe(() => this.categoryDeleted.emit()); } } deleteCategory(id: number) { if (confirm('Are you sure you want to delete this category?')) { this.categoryService.deleteCategory(id).subscribe(() => this.categoryDeleted.emit()); } } }`,
    'client/src/app/components/category/category-form/category-form.component.html': `<div><input [(ngModel)]="category.name" placeholder="Category Name" /><button (click)="saveCategory()">Save</button></div>`,
    'client/src/app/components/category/category-form/category-form.component.ts': `import { Component, Output, EventEmitter } from '@angular/core'; import { CategoryService } from '../../../services/category.service'; @Component({ selector: 'app-category-form', templateUrl: './category-form.component.html' }) export class CategoryFormComponent { category = { name: '' }; @Output() categoryAdded = new EventEmitter<void>(); constructor(private categoryService: CategoryService) {} saveCategory() { this.categoryService.createCategory(this.category).subscribe(() => { this.category.name = ''; this.categoryAdded.emit(); }); } }`,
    'client/src/app/components/product/product-list/product-list.component.html': `<table class="table"><thead><tr><th>Product ID</th><th>Product Name</th><th>Category Name</th><th>Category ID</th><th>Actions</th></tr></thead><tbody><tr *ngFor="let product of products"><td>{{ product.product_id }}</td><td>{{ product.product_name }}</td><td>{{ product.category_name }}</td><td>{{ product.category_id }}</td><td><button (click)="editProduct(product)">Edit</button><button (click)="deleteProduct(product.product_id)">Delete</button></td></tr></tbody></table><div class="pagination"><button [disabled]="pagination.page === 1" (click)="changePage(pagination.page - 1)">Previous</button><span>Page {{ pagination.page }} of {{ totalPages }}</span><button [disabled]="pagination.page === totalPages" (click)="changePage(pagination.page + 1)">Next</button></div>`,
    'client/src/app/components/product/product-list/product-list.component.ts': `import { Component, Input, Output, EventEmitter } from '@angular/core'; import { ProductService } from '../../../services/product.service'; @Component({ selector: 'app-product-list', templateUrl: './product-list.component.html' }) export class ProductListComponent { @Input() products: any[] = []; @Input() pagination: any = {}; @Output() pageChanged = new EventEmitter<number>(); @Output() productDeleted = new EventEmitter<void>(); constructor(private productService: ProductService) {} get totalPages() { return Math.ceil(this.pagination.total / this.pagination.limit); } changePage(page: number) { this.pageChanged.emit(page); } editProduct(product: any) { const name = prompt('Enter new product name:', product.product_name); const categoryId = prompt('Enter category ID:', product.category_id); if (name && categoryId) { this.productService.updateProduct(product.product_id, { name, categoryId }).subscribe(() => this.productDeleted.emit()); } } deleteProduct(id: number) { if (confirm('Are you sure you want to delete this product?')) { this.productService.deleteProduct(id).subscribe(() => this.productDeleted.emit()); } } }`,
    'client/src/app/components/product/product-form/product-form.component.html': `<div><input [(ngModel)]="product.name" placeholder="Product Name" /><select [(ngModel)]="product.categoryId"><option *ngFor="let category of categories" [value]="category.id">{{ category.name }}</option></select><button (click)="saveProduct()">Save</button></div>`,
    'client/src/app/components/product/product-form/product-form.component.ts': `import { Component, Input, Output, EventEmitter } from '@angular/core'; import { ProductService } from '../../../services/product.service'; @Component({ selector: 'app-product-form', templateUrl: './product-form.component.html' }) export class ProductFormComponent { @Input() categories: any[] = []; product = { name: '', categoryId: '' }; @Output() productAdded = new EventEmitter<void>(); constructor(private productService: ProductService) {} saveProduct() { this.productService.createProduct(this.product).subscribe(() => { this.product = { name: '', categoryId: '' }; this.productAdded.emit(); }); } }`,
    'database.sql': `CREATE DATABASE IF NOT EXISTS inventory_db;
    USE inventory_db;
    CREATE TABLE IF NOT EXISTS categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL
    );
    CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      category_id INT,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );`,
    'README.md': `# Inventory Management System
    ## Prerequisites
    - Node.js (18.x recommended, 20.12.2 may work)
    - MySQL (via Workbench)
    - Angular CLI (16.2.14)
    ## Setup Instructions
    1. **Database Setup**
       - Install MySQL and Workbench
       - Execute \`database.sql\` in Workbench
       - Update database credentials in \`server/config/db.js\`
    2. **Server Setup**
       \`\`\`bash
       cd server
       npm install
       npm start
       \`\`\`
    3. **Client Setup**
       \`\`\`bash
       cd client
       npm install
       ng serve
       \`\`\`
    4. **Access Application**
       - Backend runs on \`http://localhost:3000\`
       - Frontend runs on \`http://localhost:4200\`
    ## Features
    - Category CRUD operations
    - Product CRUD operations
    - Server-side pagination for product list
    - Displays ProductId, ProductName, CategoryName, CategoryId`
  };

  for (const dir of directories) {
    await fs.mkdir(path.join(projectRoot, dir), { recursive: true });
  }

  for (const [filePath, content] of Object.entries(files)) {
    await fs.writeFile(path.join(projectRoot, filePath), content);
  }

  await fs.mkdir(path.join(projectRoot, 'client/src/assets'), { recursive: true });

  const output = require('fs').createWriteStream('inventory-management.zip');
  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.pipe(output);
  archive.directory(projectRoot, 'project');
  await archive.finalize();
  console.log('ZIP file created: inventory-management.zip');
}

createProjectZip().catch(err => console.error('Error:', err.message));