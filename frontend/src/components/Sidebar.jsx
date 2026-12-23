import { Activity, ArrowLeftRight, BarChart3, CreditCard, LayoutDashboard, ShieldCheck, Users, Wallet } from 'lucide-react'
const items = [
  ['Overview', LayoutDashboard], ['Transactions', Activity], ['Transfers & AutoPay', ArrowLeftRight],
  ['Beneficiaries', Users], ['Analytics', BarChart3], ['Card & Limits + Security', ShieldCheck]
]
export default function Sidebar({ active, onChange }) {
  return <aside className="sidebar">
    <div className="brand"><span className="brand-mark">F</span><span>finstream<span className="brand-dot">.</span></span></div>
    <div className="nav-label">WORKSPACE</div>
    <nav>{items.map(([label, Icon]) => <button key={label} className={`nav-item ${active === label ? 'active' : ''}`} onClick={() => onChange(label)}><Icon size={18}/><span>{label}</span></button>)}</nav>
    <div className="sidebar-bottom"><div className="secure-dot"/> Secure banking environment <small>LOCAL DEMO</small></div>
  </aside>
}
