import { withInstall } from '../utils'
import './style/index.scss'
import { ProForm as ProFormBase } from './ProForm'
import { QueryFilter as QueryFilterBase } from './QueryFilter'
import { LightFilter as LightFilterBase } from './LightFilter'
import { DrawerForm as DrawerFormBase, ModalForm as ModalFormBase } from './ModalForm'
import { StepsForm as StepsFormBase, StepsFormStep as StepsFormStepBase } from './StepsForm'
import { ProFormField as ProFormFieldBase } from './ProFormField'
import { ProFormItem as ProFormItemBase } from './ProFormItem'
import { ProFormGroup as ProFormGroupBase } from './ProFormGroup'
import { ProFormList as ProFormListBase } from './ProFormList'
import { ProFormDependency as ProFormDependencyBase } from './ProFormDependency'
import { ProFormFieldSet as ProFormFieldSetBase } from './ProFormFieldSet'
import { FormScope as FormScopeBase } from './FormScope'
import { ProFormRadioButton, ProFormUploadButton, ProFormUploadDragger, proFormFields } from './fields'

/** Containers own the interaction; the plain `ProForm` underneath is the engine they all share. */
export const ProForm = withInstall(ProFormBase, 'ProForm')
export const QueryFilter = withInstall(QueryFilterBase, 'QueryFilter')
export const LightFilter = withInstall(LightFilterBase, 'LightFilter')
export const ModalForm = withInstall(ModalFormBase, 'ModalForm')
export const DrawerForm = withInstall(DrawerFormBase, 'DrawerForm')
export const ProFormStep = withInstall(StepsFormStepBase, 'ProFormStep')
export const StepsForm = Object.assign(withInstall(StepsFormBase, 'StepsForm'), { StepForm: ProFormStep })

export const ProFormField = withInstall(ProFormFieldBase, 'ProFormField')
export const ProFormItem = withInstall(ProFormItemBase, 'ProFormItem')
export const ProFormGroup = withInstall(ProFormGroupBase, 'ProFormGroup')
export const ProFormList = withInstall(ProFormListBase, 'ProFormList')
export const ProFormDependency = withInstall(ProFormDependencyBase, 'ProFormDependency')
export const ProFormFieldSet = withInstall(ProFormFieldSetBase, 'ProFormFieldSet')
export const FormScope = withInstall(FormScopeBase, 'FormScope')

/** One named field per `valueType`, plus the three that need an Element Plus-only control. */
export * from './fields'

/** Everything `app.use(ProElement)` registers from this module. */
export const formComponents = [
  ProForm,
  QueryFilter,
  LightFilter,
  ModalForm,
  DrawerForm,
  StepsForm,
  ProFormStep,
  ProFormField,
  ProFormItem,
  ProFormGroup,
  ProFormList,
  ProFormDependency,
  ProFormFieldSet,
  FormScope,
  ProFormRadioButton,
  ProFormUploadButton,
  ProFormUploadDragger,
  ...Object.values(proFormFields),
]

export { createProFormField, proFormFieldProps } from './ProFormField'
export type { ProFormFieldControlContext } from './ProFormField'
export { createOverlayForm } from './ModalForm'
export type { OverlayFormProps } from './ModalForm'
export type { ProFormStepEntry, ProFormStepsSubmitter } from './StepsForm'
export type { ProFormListButtonProps, ProFormListOperation } from './ProFormList'
export { DEFAULT_QUERY_SPAN } from './QueryFilter'
export { registerStructuralField, getStructuralField } from './structuralRegistry'
export { renderSchemaColumns, schemaColumnsNode, searchColumnsOf } from './schema'
export { useProFormContext, createFormScope, provideProFormContext } from './useFormContext'
export * from './types'
export type { ProFormDateFormatterInput } from './formatValue'
