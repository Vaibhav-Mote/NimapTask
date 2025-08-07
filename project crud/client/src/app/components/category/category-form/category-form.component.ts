import { Component, Output, EventEmitter } from '@angular/core';
import { CategoryService } from '../../../services/category.service';
@Component({
  selector: 'app-category-form',
  templateUrl: './category-form.component.html'
})
export class CategoryFormComponent {
  category = { name: '' };
  @Output() categoryAdded = new EventEmitter<void>();
  constructor(private categoryService: CategoryService) {}
  saveCategory() {
    this.categoryService.createCategory(this.category)
      .subscribe(() => {
        this.category.name = '';
        this.categoryAdded.emit();
      });
  }
}