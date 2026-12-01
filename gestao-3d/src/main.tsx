import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Acesso from './Acesso'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Acesso />
  </StrictMode>,
)
