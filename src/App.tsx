import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { ProvedorDados } from '@/context/dados'
import { Layout } from '@/components/Layout'
import Painel from '@/pages/Painel'
import Ferramentas from '@/pages/Ferramentas'
import FerramentaDetalhe from '@/pages/FerramentaDetalhe'
import Mecanicos from '@/pages/Mecanicos'
import Historico from '@/pages/Historico'

export default function App() {
  return (
    <ProvedorDados>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Painel />} />
            <Route path="/ferramentas" element={<Ferramentas />} />
            <Route path="/ferramentas/:id" element={<FerramentaDetalhe />} />
            <Route path="/mecanicos" element={<Mecanicos />} />
            <Route path="/historico" element={<Historico />} />
            <Route path="*" element={<Painel />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="bottom-right" richColors />
    </ProvedorDados>
  )
}
