import { createContext, useContext } from 'react'
import type { AcoesConta } from './Acesso'

export const ContaCtx = createContext<AcoesConta | null>(null)
export const useConta = () => useContext(ContaCtx)!
