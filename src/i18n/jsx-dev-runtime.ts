import * as R from 'react/jsx-dev-runtime'
import { translate } from './index'

export const Fragment = R.Fragment
export const jsxDEV = (type: any, props: any, key: any, many: boolean, ...rest: any[]) => {
  const p = translate(type, props)
  return R.jsxDEV(type, p, key, many && Array.isArray(p?.children), ...rest)
}
