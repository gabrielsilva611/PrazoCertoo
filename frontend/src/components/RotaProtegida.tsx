import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { temPermissao } from '../lib/permissoes'
import type { PermissoesFuncionario } from '../types'

interface RotaProtegidaProps {
  children: ReactNode
  // Área delegável (Dono sempre acessa, Funcionário só com a flag ligada).
  permissao?: keyof PermissoesFuncionario
  // Área que nem permissão delega — só o próprio Dono, nunca o Funcionário
  // (ex: gerenciar a equipe).
  somenteDono?: boolean
}

export function RotaProtegida({ children, permissao, somenteDono }: RotaProtegidaProps) {
  const { usuario } = useAuth()

  if (!usuario) return <Navigate to="/login" replace />
  if (somenteDono && usuario.perfil !== 'DONO') return <Navigate to="/clientes" replace />
  if (permissao && !temPermissao(usuario, permissao)) return <Navigate to="/clientes" replace />

  return children
}
