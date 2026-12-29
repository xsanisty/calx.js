import Calx from './Calx.vue'
import Workbook from './Workbook.vue'
import Sheet from './Sheet.vue'

export { Calx, Workbook, Sheet }

export default {
  install(app) {
    app.component('Calx', Calx)
    app.component('CalxWorkbook', Workbook)
    app.component('CalxSheet', Sheet)
  }
}
