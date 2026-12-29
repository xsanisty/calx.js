import { Component, Input, OnInit, OnDestroy, Injectable, inject } from '@angular/core';
import { Calx } from '@xsanisty/calxjs';
import { CalxService } from './calx.component';

@Injectable()
export class WorkbookService {
  workbook: any = null;
  loadedData: any = null;
  setReady!: (workbook: any) => void;
  readonly ready = new Promise<any>(resolve => { this.setReady = resolve; });
  sheets = new Map<string, any>();
  private updateCallbacks = new Map<string, () => void>();

  registerSheet(name: string, sheet: any) {
    this.sheets.set(name, sheet);
  }

  registerUpdateCallback(name: string, callback: () => void) {
    this.updateCallbacks.set(name, callback);
  }

  updateAllSheets() {
    this.updateCallbacks.forEach((callback) => {
      if (typeof callback === 'function') {
        callback();
      }
    });
  }

  getLoadedCell(sheetName: string, cellAddress: string): any {
    return this.loadedData?.sheets?.[sheetName]?.cells?.[cellAddress];
  }

  getCellValue(sheetName: string, cellAddress: string): any {
    if (!this.workbook) return null;
    const sheet = this.workbook.getSheet(sheetName);
    return sheet ? sheet.getCellValue(cellAddress) : null;
  }

  setCellValue(sheetName: string, cellAddress: string, value: any): void {
    if (!this.workbook) return;
    const sheet = this.workbook.getSheet(sheetName);
    if (sheet) {
      const cell = sheet.getCell(cellAddress);
      if (cell) {
        cell.value = value;
      }
    }
  }
}

@Component({
  selector: 'calx-workbook',
  standalone: true,
  template: '<ng-content></ng-content>',
  providers: [WorkbookService]
})
export class WorkbookComponent implements OnInit, OnDestroy {
  @Input() name = 'default';
  @Input() dataSource?: string | object;

  private calxService = inject(CalxService);
  private workbookService = inject(WorkbookService);

  async ngOnInit() {
    let data = null;
    if (this.dataSource) {
      if (typeof this.dataSource === 'string') {
        try {
          const response = await fetch(this.dataSource);
          data = await response.json();
        } catch (error) {
          console.error('Failed to load data source:', error);
        }
      } else {
        data = this.dataSource;
      }
    }

    const workbook = data ? Calx.createWorkbookFromData(data) : Calx.createWorkbook();
    workbook.autoCalculate = this.calxService.autoCalculate;

    this.workbookService.loadedData = data;
    this.workbookService.workbook = workbook;
    this.workbookService.setReady(workbook);
    this.calxService.workbooks.set(this.name, workbook);
  }

  ngOnDestroy() {
    this.calxService.workbooks.delete(this.name);
  }
}
