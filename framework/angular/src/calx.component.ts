import { Component, Input, Injectable, inject } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class CalxService {
  workbooks = new Map<string, any>();
  autoCalculate = true;
}

@Component({
  selector: 'calx-container',
  standalone: true,
  template: '<ng-content></ng-content>'
})
export class CalxComponent {
  @Input() autoCalculate = true;

  private calxService = inject(CalxService);

  ngOnInit() {
    this.calxService.autoCalculate = this.autoCalculate;
  }
}
