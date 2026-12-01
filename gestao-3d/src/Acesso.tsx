import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { DBProvider, dbInicial, enviarTudo, lerDBLocal, temDadosLocais, type Modo } from './store'
import App from './App'

const CHAVE_MODO = 'gestao3d:modo'
const CHAVE_LOJA = 'gestao3d:loja'
const ler = (k: string) => {
  try { return localStorage.getItem(k) } catch { return null }
}
const gravar = (k: string, v: string | null) => {
  try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch { /* ignora */ }
}

export type Loja = { id: string; nome: string; dono: string }

/** ações de conta disponíveis para as telas internas (Ajustes) */
export type AcoesConta = {
  sair: () => void
  trocarLoja: (id: string) => void
  lojas: Loja[]
  recarregarLojas: () => Promise<void>
  irParaNuvem: () => void
}

export default function Acesso() {
  const [local, setLocal] = useState(ler(CHAVE_MODO) === 'local')
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined)
  const [lojas, setLojas] = useState<Loja[] | null>(null)
  const [lojaId, setLojaId] = useState<string | null>(ler(CHAVE_LOJA))
  const [erroLojas, setErroLojas] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = sessao?.user.id
  const recarregarLojas = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase.from('g3d_lojas').select('id,nome,dono').order('criado_em')
    if (error) {
      // sem internet: usa a última loja conhecida (dados em cache)
      const ultima = ler(CHAVE_LOJA)
      const cache = ler('gestao3d:lojas')
      if (ultima && cache) setLojas(JSON.parse(cache))
      else setErroLojas(error.message)
      return
    }
    setLojas(data)
    gravar('gestao3d:lojas', JSON.stringify(data))
  }, [userId])

  useEffect(() => {
    if (userId) recarregarLojas()
    else setLojas(null)
  }, [userId, recarregarLojas])

  const trocarLoja = (id: string) => {
    gravar(CHAVE_LOJA, id)
    setLojaId(id)
  }
  const sair = async () => {
    await supabase.auth.signOut()
    gravar(CHAVE_LOJA, null)
    setLojaId(null)
  }
  const irParaNuvem = () => {
    gravar(CHAVE_MODO, null)
    setLocal(false)
  }

  if (local) {
    const acoes: AcoesConta = { sair: () => {}, trocarLoja: () => {}, lojas: [], recarregarLojas: async () => {}, irParaNuvem }
    return (
      <DBProvider modo={{ tipo: 'local' }}>
        <App conta={acoes} />
      </DBProvider>
    )
  }

  if (sessao === undefined) return <Carregando />
  if (!sessao)
    return (
      <Login
        onLocal={() => {
          gravar(CHAVE_MODO, 'local')
          setLocal(true)
        }}
      />
    )
  if (erroLojas) return <Tela titulo="Não foi possível conectar"><p className="nota">{erroLojas}</p><button className="btn primario" onClick={() => { setErroLojas(''); recarregarLojas() }}>Tentar de novo</button></Tela>
  if (!lojas) return <Carregando />

  const loja = lojas.find((l) => l.id === lojaId) ?? lojas[0]
  if (!loja) return <CriarLoja email={sessao.user.email ?? ''} onCriada={async (id) => { await recarregarLojas(); trocarLoja(id) }} onSair={sair} />

  const modo: Modo = {
    tipo: 'nuvem', lojaId: loja.id, lojaNome: loja.nome, userId: sessao.user.id, email: sessao.user.email ?? '', dono: loja.dono === sessao.user.id,
  }
  return (
    <DBProvider key={loja.id} modo={modo}>
      <App conta={{ sair, trocarLoja, lojas, recarregarLojas, irParaNuvem }} />
    </DBProvider>
  )
}

function Carregando() {
  return <div className="tela-centro"><div className="girando" aria-label="Carregando" /></div>
}

function Tela({ titulo, sub, children }: { titulo: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="tela-centro">
      <div className="acesso">
        <div className="marca">
          <span className="marca-logo" aria-hidden><svg viewBox="0 0 32 32"><path d="M9 22h14M11 18h10M13 14h6M15 10h2" /></svg></span>
          <span className="marca-nome">Gestão 3D</span>
        </div>
        <h1>{titulo}</h1>
        {sub && <p className="nota">{sub}</p>}
        {children}
      </div>
    </div>
  )
}

function Login({ onLocal }: { onLocal: () => void }) {
  const [modo, setModo] = useState<'entrar' | 'criar' | 'esqueci'>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'ok'; texto: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const traduz = (m: string) =>
    /invalid login/i.test(m) ? 'E-mail ou senha incorretos.'
    : /not confirmed/i.test(m) ? 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
    : /already registered/i.test(m) ? 'Este e-mail já tem conta. Use "Entrar".'
    : /at least/i.test(m) || /password/i.test(m) ? 'A senha precisa ter pelo menos 10 caracteres.'
    : /rate limit/i.test(m) ? 'Muitas tentativas. Aguarde alguns minutos.'
    : m

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setOcupado(true)
    setMsg(null)
    const destino = location.origin + location.pathname
    try {
      if (modo === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) throw error
      } else if (modo === 'criar') {
        const { data, error } = await supabase.auth.signUp({ email, password: senha, options: { emailRedirectTo: destino } })
        if (error) throw error
        if (!data.session) setMsg({ tipo: 'ok', texto: 'Conta criada! Abra o link de confirmação enviado para o seu e-mail e depois entre aqui.' })
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: destino })
        if (error) throw error
        setMsg({ tipo: 'ok', texto: 'Se o e-mail tiver conta, enviamos um link para criar uma nova senha.' })
      }
    } catch (er) {
      setMsg({ tipo: 'erro', texto: traduz((er as Error).message) })
    }
    setOcupado(false)
  }

  return (
    <Tela
      titulo={modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar conta' : 'Recuperar senha'}
      sub={modo === 'entrar' ? 'Seus dados ficam salvos na nuvem e sincronizados entre computador e celular.' : undefined}
    >
      <form onSubmit={enviar} className="acesso-form">
        <label className="campo"><span>E-mail</span><input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        {modo !== 'esqueci' && (
          <label className="campo">
            <span>Senha</span>
            <input type="password" required minLength={modo === 'criar' ? 10 : undefined} autoComplete={modo === 'criar' ? 'new-password' : 'current-password'} value={senha} onChange={(e) => setSenha(e.target.value)} />
            {modo === 'criar' && <small>Pelo menos 10 caracteres</small>}
          </label>
        )}
        {msg && <p className={'msg ' + msg.tipo} role="status">{msg.texto}</p>}
        <button className="btn primario" disabled={ocupado}>
          {ocupado ? 'Aguarde…' : modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar conta' : 'Enviar link'}
        </button>
      </form>
      <div className="acesso-links">
        {modo !== 'entrar' && <button className="link" onClick={() => { setModo('entrar'); setMsg(null) }}>Já tenho conta</button>}
        {modo !== 'criar' && <button className="link" onClick={() => { setModo('criar'); setMsg(null) }}>Criar conta</button>}
        {modo === 'entrar' && <button className="link" onClick={() => { setModo('esqueci'); setMsg(null) }}>Esqueci a senha</button>}
      </div>
      <hr />
      <button className="link mudo" onClick={onLocal}>Usar sem conta (dados só neste aparelho)</button>
    </Tela>
  )
}

function CriarLoja({ email, onCriada, onSair }: { email: string; onCriada: (id: string) => Promise<void>; onSair: () => void }) {
  const locais = lerDBLocal()
  const [nome, setNome] = useState(locais?.config.nomeLoja && locais.config.nomeLoja !== 'Minha Loja 3D' ? locais.config.nomeLoja : '')
  const [importar, setImportar] = useState(temDadosLocais(locais))
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const criar = async (e: FormEvent) => {
    e.preventDefault()
    setOcupado(true)
    setErro('')
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data, error } = await supabase.from('g3d_lojas').insert({ nome: nome.trim(), dono: user!.id }).select('id').single()
      if (error) throw error
      const base = importar && locais ? locais : dbInicial()
      await enviarTudo(data.id, { ...base, config: { ...base.config, nomeLoja: nome.trim() } })
      await onCriada(data.id)
    } catch (er) {
      setErro((er as Error).message)
      setOcupado(false)
    }
  }

  return (
    <Tela titulo="Criar sua loja" sub={`Conectado como ${email}. Se alguém da equipe já criou a loja, peça para adicionar este e-mail em Ajustes → Equipe.`}>
      <form onSubmit={criar} className="acesso-form">
        <label className="campo"><span>Nome da loja</span><input required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Atelier 3D" autoFocus /></label>
        {temDadosLocais(locais) && (
          <label className="check">
            <input type="checkbox" checked={importar} onChange={(e) => setImportar(e.target.checked)} />
            Levar os dados já cadastrados neste aparelho ({locais!.vendas.length} vendas, {locais!.produtos.length} produtos)
          </label>
        )}
        {erro && <p className="msg erro">{erro}</p>}
        <button className="btn primario" disabled={ocupado || !nome.trim()}>{ocupado ? 'Criando…' : 'Criar loja'}</button>
      </form>
      <hr />
      <button className="link mudo" onClick={onSair}>Sair</button>
    </Tela>
  )
}
