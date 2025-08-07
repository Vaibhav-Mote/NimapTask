import { Component, Input, Output, EventEmitter } from '@angular/core';
import { ProductService } from '../../../services/product.service';
@Component({
  selector: 'app-product-form',
  templateUrl: './product-form.component.html'
})
export class ProductFormComponent {
  @Input() categories: any[] = [];
  product = { name: '', categoryId: '' };
  @Output() productAdded = new EventEmitter<void>();
  constructor(private productService: ProductService) {}
  saveProduct() {
    this.productService.createProduct(this.product)
      .subscribe(() => {
        this.product = { name: '', categoryId: '' };
        this.productAdded.emit();
      });
  }
}