import { withInstall } from '../utils'
import { ProCardBase } from './ProCard'
import { ProCardDivider as ProCardDividerImpl, ProCardGroup as ProCardGroupImpl } from './ProCardGroup'
import { Statistic as StatisticImpl } from './Statistic'
import { StatisticCard as StatisticCardImpl, StatisticCardGroup as StatisticCardGroupImpl } from './StatisticCard'
import { CheckCard as CheckCardImpl, CheckCardGroup as CheckCardGroupImpl } from './CheckCard'

import './style/index.scss'

export const ProCardGroup = withInstall(ProCardGroupImpl, 'ProCardGroup')
export const ProCardDivider = withInstall(ProCardDividerImpl, 'ProCardDivider')
export const Statistic = withInstall(StatisticImpl, 'ProStatistic')
export const StatisticCard = withInstall(StatisticCardImpl, 'ProStatisticCard')
export const StatisticCardGroup = withInstall(StatisticCardGroupImpl, 'ProStatisticCardGroup')
export const CheckCard = withInstall(CheckCardImpl, 'ProCheckCard')
export const CheckCardGroup = withInstall(CheckCardGroupImpl, 'ProCheckCardGroup')

/** `ProCard` carries `Group` / `Divider` statics, mirroring `ProCard.Group` in ProComponents. */
export const ProCard = Object.assign(withInstall(ProCardBase, 'ProCard'), {
  Group: ProCardGroup,
  Divider: ProCardDivider,
})

/** Everything the root `app.use()` registers from this module. */
export const cardComponents = [ProCard, ProCardGroup, ProCardDivider, Statistic, StatisticCard, StatisticCardGroup, CheckCard, CheckCardGroup]

export { ProCardBase }
export type { StatisticChartPlacement } from './StatisticCard'
export * from './types'
export {
  PRO_CARD_MAX_SPAN,
  PRO_CARD_BREAKPOINTS,
  cascadeSpans,
  clampSpan,
  createCheckCardGroupContext,
  createProCardGroupContext,
  createProCardSelectContext,
  isResponsiveSpan,
  resolveDirection,
  resolveSpan,
  spanStyle,
  useCheckCardGroup,
  useProCardChild,
  useProCardGroup,
  useProCardSelect,
  type CheckCardGroupContext,
  type ProCardChildHandle,
  type ProCardGroupContext,
  type ProCardSelectContext,
} from './context'
