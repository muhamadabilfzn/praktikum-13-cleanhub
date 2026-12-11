import Home from './Home'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { AuthProvider, ProtectedRoute } from './auth'
import { AuthForm, Heading, Shell } from './ui'
import { RecordDetail, RecordForm, Records, categories, reports } from './records'
import './style.css'

function protectedPage(element) {
  return <ProtectedRoute>{element}</ProtectedRoute>
}

function App() {
  return <BrowserRouter><AuthProvider>
    <Shell brand="CleanHub" links={[
      { to: '/', label: 'Beranda' },
      { to: categories.route, label: 'Kategori Sampah', privatePage: true },
      { to: reports.route, label: 'Laporan Sampah', privatePage: true },
    ]}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthForm key="login" home={categories.route} />} />
        <Route path="/register" element={<AuthForm key="register" register />} />
        {[categories, reports].map((section) => <Route key={section.route} path={section.route}>
          <Route index element={protectedPage(<Records key={section.route} section={section} />)} />
          <Route path="tambah" element={protectedPage(<RecordForm key={section.route} section={section} />)} />
          <Route path=":id" element={protectedPage(<RecordDetail key={section.route} section={section} />)} />
          <Route path=":id/ubah" element={protectedPage(<RecordForm key={section.route} section={section} />)} />
        </Route>)}
        <Route path="*" element={<><Heading title="Halaman tidak ditemukan" /><Link to="/">Buka CleanHub</Link></>} />
      </Routes>
    </Shell>
  </AuthProvider></BrowserRouter>
}

createRoot(document.getElementById('root')).render(<App />)
