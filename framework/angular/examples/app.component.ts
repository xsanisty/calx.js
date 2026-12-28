import { Component } from '@angular/core';
import { CalxComponent } from '../src/calx.component';
import { WorkbookComponent } from '../src/workbook.component';
import { SheetComponent } from '../src/sheet.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CalxComponent, WorkbookComponent, SheetComponent],
  template: `
    <h1>Angular components</h1>
    <p class="intro">Each block is one sheet in the same workbook.</p>

    <calx-container [autoCalculate]="true">
      <calx-workbook name="main">

        <!-- Example 1: Simple Calculator -->
        <calx-sheet name="Calculator">
          <div class="example">
            <h2>Simple Calculator</h2>
            <div class="form-group">
              <label>Value A:</label>
              <input data-cell="A1" type="number" value="10" />
            </div>
            <div class="form-group">
              <label>Value B:</label>
              <input data-cell="B1" type="number" value="20" />
            </div>
            <div class="form-group">
              <label>Sum (A1 + B1):</label>
              <span data-cell="C1" data-formula="A1+B1" class="result"></span>
            </div>
            <div class="form-group">
              <label>Product (A1 * B1):</label>
              <span data-cell="D1" data-formula="A1*B1" class="result"></span>
            </div>
            <div class="form-group">
              <label>Average:</label>
              <span data-cell="E1" data-formula="AVERAGE(A1,B1)" class="result"></span>
            </div>
          </div>
        </calx-sheet>

        <!-- Example 2: Shopping Cart -->
        <calx-sheet name="Shopping">
          <div class="example">
            <h2>Shopping Cart</h2>
            <div class="container">
              <div>
                <label>Product Name:</label>
                <input data-cell="F1" value="Laptop" data-type="text" />
              </div>
              <div>
                <label>Price:</label>
                <input data-cell="G1" type="number" value="999" data-type="number" />
              </div>
              <div>
                <label>Quantity:</label>
                <input data-cell="H1" type="number" value="2" data-type="number" />
              </div>
            </div>
            <div class="form-group">
              <label>Subtotal:</label>
              <span data-cell="I1" data-formula="G1*H1" data-format="currency" class="result"></span>
            </div>
            <div class="form-group">
              <label>Tax (8%):</label>
              <span data-cell="J1" data-formula="I1*0.08" data-format="currency" class="result"></span>
            </div>
            <div class="form-group">
              <label>Total:</label>
              <span data-cell="K1" data-formula="I1+J1" data-format="currency" class="result"></span>
            </div>
          </div>
        </calx-sheet>

        <!-- Example 3: Date Calculations -->
        <calx-sheet name="Dates">
          <div class="example">
            <h2>Date Calculations</h2>
            <div class="form-group">
              <label>Start Date:</label>
              <input data-cell="L1" type="date" value="2024-01-15" data-type="date" />
            </div>
            <div class="form-group">
              <label>Days to Add:</label>
              <input data-cell="M1" type="number" value="30" />
            </div>
            <div class="form-group">
              <label>End Date:</label>
              <span data-cell="N1" data-formula="L1+M1" data-format="date" class="result"></span>
            </div>
            <div class="form-group">
              <label>Days Between:</label>
              <span data-cell="O1" data-formula="N1-L1" class="result"></span>
            </div>
          </div>
        </calx-sheet>

        <!-- Example 4: Statistical Functions -->
        <calx-sheet name="Statistics">
          <div class="example">
            <h2>Statistical Functions</h2>
            <div class="form-group">
              <label>Values:</label>
              <div class="inputs">
                <input data-cell="P1" type="number" value="10" />
                <input data-cell="P2" type="number" value="25" />
                <input data-cell="P3" type="number" value="15" />
                <input data-cell="P4" type="number" value="30" />
                <input data-cell="P5" type="number" value="20" />
              </div>
            </div>
            <div class="form-group">
              <label>SUM:</label>
              <span data-cell="Q1" data-formula="SUM(P1:P5)" class="result"></span>
            </div>
            <div class="form-group">
              <label>AVERAGE:</label>
              <span data-cell="Q2" data-formula="AVERAGE(P1:P5)" class="result"></span>
            </div>
            <div class="form-group">
              <label>MAX:</label>
              <span data-cell="Q3" data-formula="MAX(P1:P5)" class="result"></span>
            </div>
            <div class="form-group">
              <label>MIN:</label>
              <span data-cell="Q4" data-formula="MIN(P1:P5)" class="result"></span>
            </div>
            <div class="form-group">
              <label>STDEV:</label>
              <span data-cell="Q5" data-formula="STDEV(P1:P5)" class="result"></span>
            </div>
          </div>
        </calx-sheet>

        <!-- Example 5: Cross-Sheet References -->
        <calx-sheet name="Source">
          <div class="example">
            <h2>Cross-Sheet References - Source</h2>
            <div class="form-group">
              <label>Price per Unit:</label>
              <input data-cell="A1" type="number" value="50" />
            </div>
            <div class="form-group">
              <label>Tax Rate (%):</label>
              <input data-cell="A2" type="number" value="10" />
            </div>
            <div class="form-group">
              <label>Discount (%):</label>
              <input data-cell="A3" type="number" value="5" />
            </div>
          </div>
        </calx-sheet>

        <calx-sheet name="Calculation">
          <div class="example">
            <h2>Cross-Sheet References - Calculation</h2>
            <div class="form-group">
              <label>Units:</label>
              <input data-cell="B1" type="number" value="10" />
            </div>
            <div class="form-group">
              <label>Subtotal (Source!A1 * B1):</label>
              <span data-cell="B2" data-formula="Source!A1*B1" data-format="currency" class="result"></span>
            </div>
            <div class="form-group">
              <label>Tax (B2 * Source!A2 / 100):</label>
              <span data-cell="B3" data-formula="B2*Source!A2/100" data-format="currency" class="result"></span>
            </div>
            <div class="form-group">
              <label>Discount (B2 * Source!A3 / 100):</label>
              <span data-cell="B4" data-formula="B2*Source!A3/100" data-format="currency" class="result"></span>
            </div>
            <div class="form-group">
              <label>Total (B2 + B3 - B4):</label>
              <span data-cell="B5" data-formula="B2+B3-B4" data-format="currency" class="result"></span>
            </div>
          </div>
        </calx-sheet>

      </calx-workbook>
    </calx-container>
  `
})
export class AppComponent {}
