import { Component, OnInit } from '@angular/core';
import { CategoryService } from './services/category.service';
import { ProductService } from './services/product.service';
@Component({
  selector: 'app-root',
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {
  categories: any[] = [];
  products: any[] = [];
  pagination: any = { page: 1, limit: 10, total: 0 };
  constructor(
    private categoryService: CategoryService,
    private productService: ProductService
  ) {}
  ngOnInit() {
    this.loadCategories();
    this.loadProducts();
  }
  loadCategories() {
    this.categoryService.getCategories().subscribe(data => {
      this.categories = data;
    });
  }
  loadProducts() {
    this.productService.getProducts(this.pagination.page, this.pagination.limit)
      .subscribe(data => {
        this.products = data.data;
        this.pagination = {
          page: data.page,
          limit: data.limit,
          total: data.total
        };
      });
  }
  changePage(page: number) {
    this.pagination.page = page;
    this.loadProducts();
  }
}