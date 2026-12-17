declare module 'nspell' {
  export default function nspell(aff: string, dic: string): { correct(w: string): boolean; suggest(w: string): string[] }
}
