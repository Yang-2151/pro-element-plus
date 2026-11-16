import { withInstall } from '../utils'
import { ProDescriptions as ProDescriptionsBase } from './ProDescriptions'

import './style/index.scss'

export const ProDescriptions = withInstall(ProDescriptionsBase, 'ProDescriptions')

export const descriptionsComponents = [ProDescriptions]

export { normalizeRecords, normalizeResponse, packRows, resolveTitle as resolveDescriptionsTitle, slotSuffix } from './ProDescriptions'
export * from './types'
