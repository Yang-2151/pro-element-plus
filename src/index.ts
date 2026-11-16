import type { App, Component, Plugin } from 'vue'
import { ProField } from './field/ProField'
import { ProProvider } from './core/ProProvider'
import { cardComponents } from './card'
import { descriptionsComponents } from './descriptions'
import { formComponents } from './form'
import { layoutComponents } from './layout'
import { listComponents } from './list'
import { tableComponents } from './table'

import './theme/index.scss'

/** Every installable component in the library, in module order. */
const components: Component[] = [
  ProField,
  ProProvider,
  ...layoutComponents,
  ...cardComponents,
  ...tableComponents,
  ...listComponents,
  ...descriptionsComponents,
  ...formComponents,
]

/** `app.use(ProElement)` registers every component globally; individual imports stay tree-shakeable. */
export function install(app: App): App {
  for (const component of components) {
    const name = (component as any).name
    if (name) app.component(name, component as any)
  }
  return app
}

export const ProElement: Plugin = { install }

export default ProElement

export { ProField, ProProvider }
export { cardComponents, CheckCard, CheckCardGroup, ProCard, ProCardDivider, ProCardGroup, Statistic, StatisticCard, StatisticCardGroup } from './card'
export { descriptionsComponents, ProDescriptions } from './descriptions'
export { layoutComponents, PageContainer, PageLoading, ProLayout, ProMenuList, ProSkeleton, SettingDrawer, WaterMark, DEFAULT_LAYOUT_SETTINGS } from './layout'
export { EditableProTable, ProTable, ProTableColumnSetting, ProTableToolbar, tableComponents } from './table'
export { listComponents, ProList } from './list'
export {
  DrawerForm,
  FormScope,
  LightFilter,
  ModalForm,
  ProForm,
  ProFormDependency,
  ProFormField,
  ProFormFieldSet,
  ProFormItem,
  ProFormList,
  ProFormRadioButton,
  ProFormUploadButton,
  ProFormUploadDragger,
  QueryFilter,
  StepsForm,
  formComponents,
} from './form'

/** One component per editable `valueType`; `app.use()` registers these globally as well. */
export {
  ProFormAutoComplete,
  ProFormCascader,
  ProFormCheckbox,
  ProFormCode,
  ProFormColor,
  ProFormDate,
  ProFormDateTime,
  ProFormDateTimeRange,
  ProFormDateMonth,
  ProFormDateQuarter,
  ProFormDateRange,
  ProFormDateWeek,
  ProFormDateYear,
  ProFormDigit,
  ProFormDigitRange,
  ProFormFromNow,
  ProFormJsonCode,
  ProFormMentions,
  ProFormMoney,
  ProFormMultiSelect,
  ProFormPassword,
  ProFormPercent,
  ProFormProgress,
  ProFormRadio,
  ProFormRate,
  ProFormSegmented,
  ProFormSelect,
  ProFormSlider,
  ProFormSwitch,
  ProFormTagsMode,
  ProFormText,
  ProFormTextArea,
  ProFormTime,
  ProFormTimeRange,
  ProFormTransfer,
  ProFormTreeSelect,
} from './form'

export * from './core'
export * from './locale'
export * from './utils'
export type * from './card/types'
export type * from './descriptions/types'
export type * from './form/types'
export type * from './layout/types'
export type * from './list/types'
export type * from './table/types'
