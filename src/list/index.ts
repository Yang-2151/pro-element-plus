import { withInstall } from '../utils'
import { ProListBase } from './ProList'

import './style/index.scss'

/** Schema driven list: the `request` / `search` / `pagination` contract of ProTable, rendered as rows or cards. */
export const ProList = withInstall(ProListBase, 'ProList')

/** Every list component, so `app.use()` and the docs can register them in one go. */
export const listComponents = [ProList]

export { ProListBase }
export * from './types'
