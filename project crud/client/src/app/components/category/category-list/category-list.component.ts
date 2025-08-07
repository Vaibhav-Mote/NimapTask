import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CategoryService } from '../../../services/category.service';
@Component({
  selector: 'app-category-list',
  templateUrl: './category-list.component.html'
})
export class CategoryListComponent {
  @Input() categories: any[] = [];
  @Output() categoryDeleted = new EventEmitter<void>();
  constructor(private categoryService: CategoryService) {}
  editCategory(category: any) {
    const name = prompt('Enter new category name:', category.name);
    if (name) {
      this.categoryService.updateCategory(category.id, { name })
        .subscribe(() => this.categoryDeleted.emit());
    }
  }
  deleteCategory(id: number) {
    if (confirm('Are you sure you want to delete this category?')) {
      this.categoryService.deleteCategory(id)
        .subscribe(() => this.categoryDeleted.emit());
    }
  }
}