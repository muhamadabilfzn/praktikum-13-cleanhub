import { Link } from 'react-router-dom'
import { apiRequest } from './api/client'
import { useAuth } from './auth'
import { LoadState, useLoad } from './ui'

export default function Home() {
  const { user } = useAuth()
  const stats = useLoad(signal => apiRequest('/statistik', { signal }), [])
  const categoryUrl = new URL('/kategori', window.location.href)
  return <section className="hero">
    <div className="home-inner">
      <div>
        <p className="campus">Sistem Kota Cerdas – Universitas Telkom</p>
        <h1>CleanHub<br/><span>Solusi Digital</span><br/>Pengaduan Sampah</h1>
        <p className="intro">Platform pelaporan dan pemantauan sampah. Kirim foto, deskripsi, dan lokasi sampah untuk ditindaklanjuti oleh petugas kebersihan.</p>
        <div className="actions"><Link className="btn-hero" to={user ? '/laporan' : '/login'}>{user ? 'Laporan Saya' : 'Masuk Sekarang'}</Link><a className="btn-hero-outline" href={categoryUrl.href}>Lihat Kategori</a></div>
      </div>
      <LoadState state={stats}>{({total, selesai, aktif}) => <div className="stats">
        {[[total,'Total Laporan','#007f90'],[selesai,'Laporan Selesai','#218240'],[aktif,'Laporan Aktif','#946300'],[Math.round(total ? selesai/total*100 : 0)+'%','Tingkat Penyelesaian','#137e90']].map(([value,label,color]) => <div key={label} className="stat-card"><strong className="val" style={{color}}>{value}</strong><p>{label}</p></div>)}
      </div>}</LoadState>
    </div>
  </section>
}
