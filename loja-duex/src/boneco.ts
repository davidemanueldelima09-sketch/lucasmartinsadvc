export interface Boneco {
  cabelo: 'curto' | 'longo' | 'cacheado' | 'coque' | 'careca'
  traje: 'camiseta' | 'vestido'
  pele: string
  corCabelo: string
  roupa: string
  calca: string
  oculos: boolean
  barba: boolean
}
export const PELES: [string, string][] = [['Muito clara', '#f6d3b8'], ['Clara', '#e9b48d'], ['Morena clara', '#cc9063'], ['Morena', '#a86c43'], ['Negra', '#79482b'], ['Negra escura', '#4c2c1c']]
export const CABELOS: [string, string][] = [['Preto', '#17130f'], ['Castanho escuro', '#3b2214'], ['Castanho', '#6b3f20'], ['Ruivo', '#a3441b'], ['Loiro', '#d9a648'], ['Grisalho', '#a9a7a3'], ['Rosa', '#e2689f'], ['Azul', '#2d5fc0']]
export const ROUPAS: [string, string][] = [['Branco', '#f1eee6'], ['Preto', '#1d1d20'], ['Cinza', '#7e8187'], ['Vermelho', '#bf242c'], ['Rosa', '#ec74a7'], ['Azul', '#2659c4'], ['Verde', '#2f8a4e'], ['Amarelo', '#efc02e'], ['Bege', '#cfae84'], ['Jeans', '#3e5c86']]
export const FORMAS: [Boneco['cabelo'], string][] = [['curto', 'Curto'], ['longo', 'Longo'], ['cacheado', 'Cacheado'], ['coque', 'Coque'], ['careca', 'Sem cabelo']]
export const BONECO: Boneco = { cabelo: 'curto', traje: 'camiseta', pele: PELES[1][1], corCabelo: CABELOS[2][1], roupa: ROUPAS[0][1], calca: ROUPAS[9][1], oculos: false, barba: false }
export const nomeDe = (lista: [string, string][], v: string) => lista.find(([, c]) => c === v)?.[0] ?? ''
