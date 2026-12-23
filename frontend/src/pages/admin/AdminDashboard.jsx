import { useState, useEffect, useMemo } from 'react'
import {
  LayoutDashboard,
  ShieldCheck,
  Users,
  LogOut,
  Menu,
  X,
  Landmark,
  CheckCircle,
  XCircle,
  RefreshCw,
  Snowflake,
  Search
} from 'lucide-react'

import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'

const navigation = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'kyc', label: 'KYC Management', icon: ShieldCheck },
  { id: 'customers', label: 'Customers', icon: Users }
]

const money = n =>
  `₹${Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`

export default function AdminDashboard() {
  const { user, logout } = useAuth()

  const [activeSection, setActiveSection] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Dashboard statistics
  const [stats, setStats] = useState({
    totalCustomers: 0,
    pendingKyc: 0,
    frozenAccounts: 0,
    verifiedKyc: 0
  })

  const [loadingStats, setLoadingStats] = useState(false)
  const [statsError, setStatsError] = useState('')

  // KYC state
  const [applications, setApplications] = useState([])
  const [loadingKyc, setLoadingKyc] = useState(false)
  const [kycError, setKycError] = useState('')
  const [processingId, setProcessingId] = useState(null)

  // Customers state
  const [customers, setCustomers] = useState([])
  const [loadingCustomers, setLoadingCustomers] = useState(false)
  const [customersError, setCustomersError] = useState('')
  const [customerSearch, setCustomerSearch] = useState('')
  const [customerFilter, setCustomerFilter] = useState('ALL') // ALL | FROZEN | ACTIVE | PENDING_KYC | CARD_FROZEN
  const [togglingAccountId, setTogglingAccountId] = useState(null)

  function handleLogout() {
    logout()
    window.location.href = '/admin/login'
  }

  const activeItem = navigation.find(item => item.id === activeSection)

  async function fetchDashboardStats() {
    setLoadingStats(true)
    setStatsError('')
    try {
      const response = await api.get('/admin/stats')
      setStats(response.data)
    } catch (error) {
      setStatsError(
        error.response?.data?.message ||
        'Unable to load dashboard statistics.'
      )
    } finally {
      setLoadingStats(false)
    }
  }

  async function fetchPendingKyc() {
    setLoadingKyc(true)
    setKycError('')
    try {
      const response = await api.get('/admin/kyc/pending')
      setApplications(response.data)
    } catch (error) {
      setKycError(
        error.response?.data?.message ||
        'Unable to load pending KYC applications.'
      )
    } finally {
      setLoadingKyc(false)
    }
  }

  async function fetchCustomers() {
    setLoadingCustomers(true)
    setCustomersError('')
    try {
      const response = await api.get('/admin/customers')
      setCustomers(response.data || [])
    } catch (error) {
      setCustomersError(
        error.response?.data?.message ||
        'Unable to load customer accounts.'
      )
    } finally {
      setLoadingCustomers(false)
    }
  }

  async function updateKyc(accountId, action) {
    const actionLabel = action === 'approve' ? 'approve' : 'reject'
    if (!window.confirm(`Are you sure you want to ${actionLabel} this KYC application?`)) {
      return
    }

    setProcessingId(accountId)
    setKycError('')
    try {
      await api.put(`/admin/kyc/${accountId}/${action}`)
      await fetchPendingKyc()
      await fetchDashboardStats()
    } catch (error) {
      setKycError(
        error.response?.data?.message ||
        `Unable to ${actionLabel} this application.`
      )
    } finally {
      setProcessingId(null)
    }
  }

  async function toggleCustomerStatus(customer) {
    const nextStatus = customer.status === 'FROZEN' ? 'ACTIVE' : 'FROZEN'
    const verb = nextStatus === 'FROZEN' ? 'freeze' : 'unfreeze'
    if (!window.confirm(`Are you sure you want to ${verb} ${customer.customerName}'s account (${customer.accountNumber})?`)) {
      return
    }

    setTogglingAccountId(customer.accountId)
    setCustomersError('')
    try {
      await api.put(`/admin/customers/${customer.accountId}/status`, {
        status: nextStatus
      })
      await fetchCustomers()
      await fetchDashboardStats()
    } catch (error) {
      setCustomersError(
        error.response?.data?.message ||
        `Unable to ${verb} this account.`
      )
    } finally {
      setTogglingAccountId(null)
    }
  }

  useEffect(() => {
    if (activeSection === 'overview') {
      fetchDashboardStats()
    } else if (activeSection === 'kyc') {
      fetchPendingKyc()
    } else if (activeSection === 'customers') {
      fetchCustomers()
    }
  }, [activeSection])

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const q = customerSearch.trim().toLowerCase()
      const matchesSearch = !q || `${c.customerName || ''} ${c.email || ''} ${c.accountNumber || ''}`.toLowerCase().includes(q)
      if (!matchesSearch) return false

      if (customerFilter === 'FROZEN') return c.status === 'FROZEN'
      if (customerFilter === 'ACTIVE') return c.status === 'ACTIVE'
      if (customerFilter === 'PENDING_KYC') return c.kycStatus === 'PENDING'
      if (customerFilter === 'CARD_FROZEN') return Boolean(c.cardFrozen)
      return true
    })
  }, [customers, customerSearch, customerFilter])

  function openCustomersWithFilter(filterKey) {
    setCustomerFilter(filterKey)
    setActiveSection('customers')
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800 bg-slate-900 transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-slate-800 px-6">
          <div className="flex items-center gap-3">
            <Landmark className="text-blue-400" size={28} />
            <div>
              <h1 className="font-bold">FinStream</h1>
              <p className="text-xs text-slate-400">Admin Portal</p>
            </div>
          </div>

          <button className="lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-2 p-4">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Administration
          </p>

          {navigation.map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveSection(item.id)
                  setSidebarOpen(false)
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition ${
                  activeSection === item.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon size={19} />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="mb-4 px-2">
            <p className="text-sm font-medium">{user?.fullName || 'Administrator'}</p>
            <p className="text-xs text-slate-400">{user?.email}</p>
            <p className="mt-1 text-xs text-blue-400">ADMIN</p>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-red-400 hover:bg-red-500/10"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-h-screen lg:ml-64">
        <header className="flex h-20 items-center justify-between border-b border-slate-800 px-6">
          <div className="flex items-center gap-3">
            <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
              <Menu size={22} />
            </button>
            <div>
              <h2 className="text-lg font-semibold">{activeItem?.label}</h2>
              <p className="text-xs text-slate-400">FinStream Administration</p>
            </div>
          </div>

          <div className="rounded-full border border-slate-700 px-3 py-1.5 text-xs text-blue-400">
            Administrator
          </div>
        </header>

        <section className="p-6">
          {/* Overview */}
          {activeSection === 'overview' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold">Welcome to Admin Portal</h2>
                  <p className="mt-2 text-slate-400">
                    Review KYC applications and monitor customer account status.
                  </p>
                </div>

                <button
                  onClick={fetchDashboardStats}
                  disabled={loadingStats}
                  className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>

              {statsError && (
                <div className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                  {statsError}
                </div>
              )}

              <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <button
                  type="button"
                  onClick={() => openCustomersWithFilter('ALL')}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-left transition hover:border-slate-600"
                >
                  <p className="text-sm text-slate-400">Total Customers</p>
                  <p className="mt-3 text-3xl font-bold">
                    {loadingStats ? '...' : stats.totalCustomers}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">View all customer accounts</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSection('kyc')}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-left transition hover:border-slate-600"
                >
                  <p className="text-sm text-slate-400">Pending KYC</p>
                  <p className="mt-3 text-3xl font-bold text-amber-400">
                    {loadingStats ? '...' : stats.pendingKyc}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">Awaiting admin verification</p>
                </button>

                <button
                  type="button"
                  onClick={() => openCustomersWithFilter('FROZEN')}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-left transition hover:border-slate-600"
                >
                  <p className="text-sm text-slate-400">Frozen Accounts</p>
                  <p className="mt-3 text-3xl font-bold text-red-400">
                    {loadingStats ? '...' : stats.frozenAccounts}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">Click to inspect frozen accounts</p>
                </button>

                <button
                  type="button"
                  onClick={() => openCustomersWithFilter('ALL')}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-left transition hover:border-slate-600"
                >
                  <p className="text-sm text-slate-400">Verified KYC</p>
                  <p className="mt-3 text-3xl font-bold text-emerald-400">
                    {loadingStats ? '...' : stats.verifiedKyc}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">Approved & verified accounts</p>
                </button>
              </div>
            </div>
          )}

          {/* KYC Management */}
          {activeSection === 'kyc' && (
            <div>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold">KYC Management</h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Review and manage pending customer KYC applications.
                  </p>
                </div>

                <button
                  onClick={fetchPendingKyc}
                  disabled={loadingKyc}
                  className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>

              {kycError && (
                <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                  {kycError}
                </div>
              )}

              <div className="mb-5 rounded-xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">Pending Applications</p>
                <p className="mt-2 text-3xl font-bold">{applications.length}</p>
              </div>

              {loadingKyc ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center text-slate-400">
                  Loading KYC applications...
                </div>
              ) : applications.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center">
                  <ShieldCheck className="mx-auto text-slate-500" size={36} />
                  <h3 className="mt-4 font-semibold">No Pending Applications</h3>
                  <p className="mt-2 text-sm text-slate-400">
                    All KYC applications have been reviewed.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {applications.map(application => (
                    <div
                      key={application.accountId}
                      className="rounded-xl border border-slate-800 bg-slate-900 p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-semibold">{application.customerName}</h3>
                          <p className="mt-1 text-sm text-slate-400">{application.email}</p>
                        </div>

                        <span className="rounded-full bg-yellow-500/10 px-3 py-1 text-xs font-medium text-yellow-400">
                          PENDING
                        </span>
                      </div>

                      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <p className="text-xs text-slate-500">Account Number</p>
                          <p className="mt-1 text-sm">{application.accountNumber}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Account Type</p>
                          <p className="mt-1 text-sm">{application.accountType}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Account Balance</p>
                          <p className="mt-1 text-sm">
                            {money(application.balance)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Account Status</p>
                          <p className="mt-1 text-sm">{application.accountStatus}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Application Date</p>
                          <p className="mt-1 text-sm">
                            {application.createdAt
                              ? new Date(application.createdAt).toLocaleDateString('en-IN')
                              : '—'}
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-800 pt-5">
                        <button
                          onClick={() => updateKyc(application.accountId, 'approve')}
                          disabled={processingId === application.accountId}
                          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-500 disabled:opacity-50"
                        >
                          <CheckCircle size={16} />
                          Approve
                        </button>

                        <button
                          onClick={() => updateKyc(application.accountId, 'reject')}
                          disabled={processingId === application.accountId}
                          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium hover:bg-red-500 disabled:opacity-50"
                        >
                          <XCircle size={16} />
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Customers Directory */}
          {activeSection === 'customers' && (
            <div>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold">Customers</h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Inspect customer accounts, balances, KYC status, and frozen accounts.
                  </p>
                </div>

                <button
                  onClick={fetchCustomers}
                  disabled={loadingCustomers}
                  className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>

              {customersError && (
                <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                  {customersError}
                </div>
              )}

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full max-w-sm">
                  <Search size={15} className="absolute left-3 top-3 text-slate-500" />
                  <input
                    value={customerSearch}
                    onChange={e => setCustomerSearch(e.target.value)}
                    placeholder="Search name, email, or account..."
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    ['ALL', 'All'],
                    ['FROZEN', 'Frozen Accounts'],
                    ['ACTIVE', 'Active'],
                    ['PENDING_KYC', 'Pending KYC'],
                    ['CARD_FROZEN', 'Card Frozen']
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCustomerFilter(key)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        customerFilter === key
                          ? 'bg-blue-600 text-white'
                          : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {loadingCustomers ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center text-slate-400">
                  Loading customer accounts...
                </div>
              ) : filteredCustomers.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-10 text-center text-slate-400">
                  No customer accounts match the current filter.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                      <tr>
                        <th className="px-5 py-3.5">Customer</th>
                        <th className="px-5 py-3.5">Account</th>
                        <th className="px-5 py-3.5">Balance</th>
                        <th className="px-5 py-3.5">KYC</th>
                        <th className="px-5 py-3.5">Account / Card</th>
                        <th className="px-5 py-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredCustomers.map(c => (
                        <tr key={c.accountId} className="hover:bg-slate-800/40">
                          <td className="px-5 py-4">
                            <p className="font-medium text-white">{c.customerName}</p>
                            <p className="text-xs text-slate-400">{c.email}</p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-mono text-xs text-slate-200">{c.accountNumber}</p>
                            <p className="text-xs text-slate-500">{c.accountType}</p>
                          </td>
                          <td className="px-5 py-4 font-semibold tabular-nums text-slate-100">
                            {money(c.balance)}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                c.kycStatus === 'VERIFIED' || c.kycStatus === 'APPROVED'
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : c.kycStatus === 'REJECTED'
                                    ? 'bg-red-500/15 text-red-400'
                                    : 'bg-amber-500/15 text-amber-400'
                              }`}
                            >
                              {c.kycStatus}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap gap-1.5">
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                  c.status === 'FROZEN'
                                    ? 'bg-red-500/15 text-red-400'
                                    : 'bg-emerald-500/15 text-emerald-400'
                                }`}
                              >
                                {c.status}
                              </span>
                              {c.cardFrozen && (
                                <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-400">
                                  CARD FROZEN
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              disabled={togglingAccountId === c.accountId}
                              onClick={() => toggleCustomerStatus(c)}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                                c.status === 'FROZEN'
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                                  : 'border border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                              }`}
                            >
                              <Snowflake size={13} />
                              {c.status === 'FROZEN' ? 'Unfreeze' : 'Freeze'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
