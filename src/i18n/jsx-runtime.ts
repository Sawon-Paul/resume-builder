import * as R from 'react/jsx-runtime'
import { translate } from './index'

export const Fragment = R.Fragment
export const jsx = (type: any, props: any, key?: any) => R.jsx(type, translate(type, props), key)
export const jsxs = (type: any, props: any, key?: any) => {
  const p = translate(type, props)
  return (Array.isArray(p?.children) ? R.jsxs : R.jsx)(type, p, key)
}
