import { Component, Input, Output, EventEmitter } from '@angular/core';
import { ProductService } from '../../../services/product.service';
@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.component.html'
})
export class ProductListComponent {
  @Input() products: any[] = [];
  @Input() pagination: any = {};
  @Output() pageChanged = new EventEmitter<number>();
  @Output() productDeleted = new EventEmitter<void>();
  constructor(private productService: ProductService) {}
  get totalPages() {
    return Math.ceil(this.pagination.total / this.pagination.limit);
  }
  changePage(page: number) {
    this.pageChanged.emit(page);
  }
  editProduct(product: any) {
    const name = prompt('Enter new product name:', product.product_name);
    const categoryId = prompt('Enter category ID:', product.category_id);
    if (name && categoryId) {
      this.productService.updateProduct(product.product_id, { name, categoryId })
        .subscribe(() => this.productDeleted.emit());
    }
  }
  deleteProduct(id: number) {
    if (confirm('Are you sure you want to delete this product?')) {
      this.productService.deleteProduct(id)
        .subscribe(() => this.productDeleted.emit());
    }
  }
}