
import { useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowDownLeft, ArrowUpRight, BarChart3, Bell,
  Check, Copy, CreditCard, Download, Eye, EyeOff, FlaskConical, Globe,
  IndianRupee, KeyRound, Landmark, Lock, LogOut, Plus, Printer, RefreshCw,
  Search, Send, Share2, ShieldCheck, ShoppingBag, SlidersHorizontal,
  Snowflake, Sparkles, CalendarClock, Trash2, Wallet, X, XCircle
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import StatCard from '../components/StatCard'
import TransactionTable from '../components/TransactionTable'

const money = n =>
  `₹${Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`

const blankPayee = {
  beneficiaryName: '',
  accountNumber: '',
  bankName: '',
  ifscCode: '',
  nickname: ''
}

const purchaseCategories = [
  'Shopping',
  'Food',
  'Travel',
  'Bills',
  'Subscriptions'
]

export default function Dashboard() {
  const { user, logout } = useAuth()

  const [active, setActive] = useState('Overview')
  const [account, setAccount] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [beneficiaries, setBeneficiaries] = useState([])
  const [autopays, setAutopays] = useState([])

  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const [transfer, setTransfer] = useState({
    toAccount: '',
    amount: '',
    mpin: '',
    description: ''
  })

  const [beneficiary, setBeneficiary] = useState(blankPayee)

  const [pay, setPay] = useState({
    destinationAccountNumber: '',
    amount: '',
    frequency: 'MONTHLY',
    nextRunDate: new Date().toISOString().slice(0, 10)
  })

  const [filter, setFilter] = useState('')
  const [txnTypeFilter, setTxnTypeFilter] = useState('ALL')
  const [txnCategoryFilter, setTxnCategoryFilter] = useState('ALL')
  const [beneficiaryFilter, setBeneficiaryFilter] = useState('')
  const [analyticsPeriod, setAnalyticsPeriod] = useState('THIS_MONTH')
  const [dark, setDark] = useState(true)

  const [hideBalance, setHideBalance] = useState(false)
  const [copiedAcct, setCopiedAcct] = useState(false)
  const [transferRail, setTransferRail] = useState('IMPS')
  const [reviewOpen, setReviewOpen] = useState(false)
  const [selectedTxn, setSelectedTxn] = useState(null)

  // Card, Limits & Security state
  const [cardRevealed, setCardRevealed] = useState(false)
  const [revealModalOpen, setRevealModalOpen] = useState(false)
  const [revealMpin, setRevealMpin] = useState('')
  const [revealError, setRevealError] = useState('')
  const [limitForm, setLimitForm] = useState({ perTxnLimit: 100000, dailyTransferLimit: 200000 })
  const [credModal, setCredModal] = useState(null) // 'mpin' | 'password' | null
  const [mpinForm, setMpinForm] = useState({ currentMpin: '', newMpin: '', confirmMpin: '' })
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [credError, setCredError] = useState('')

  const [simCategory, setSimCategory] = useState('Shopping')
  const [simCount, setSimCount] = useState(5)
  const [simBusy, setSimBusy] = useState(false)
  const [simOpen, setSimOpen] = useState(false)
  const [poolType, setPoolType] = useState('FIXED')
  const [threadPoolSize, setThreadPoolSize] = useState(4)
  const [batchResult, setBatchResult] = useState(null)

  // Ask FinStream AI (BYOK Gemini) state
  const [aiOpen, setAiOpen] = useState(false)
  const [geminiKey, setGeminiKey] = useState(() => sessionStorage.getItem('finstream_gemini_key') || '')
  const [keyInput, setKeyInput] = useState('')
  const [aiQuestion, setAiQuestion] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiMessages, setAiMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I am FinStream AI. Ask me about your balance, monthly budget, or recent spending.'
    }
  ])

  async function load() {
    try {
      const [a, t, b, p] = await Promise.all([
        api.get('/accounts/me'),
        api.get('/transfers/history'),
        api.get('/beneficiaries'),
        api.get('/autopay')
      ])

      const acct = a.data[0] || null
      setAccount(acct)
      if (acct) {
        setLimitForm({
          perTxnLimit: Number(acct.perTxnLimit || 100000),
          dailyTransferLimit: Number(acct.dailyTransferLimit || 200000)
        })
      }
      setTransactions(t.data || [])
      setBeneficiaries(b.data || [])
      setAutopays(p.data || [])
      setError('')
    } catch (e) {
      setError(
        e.response?.data?.message ||
        'Unable to load your banking data. Check that the backend and database are running.'
      )
    }
  }

  useEffect(() => {
    load()
    const onRefresh = () => load()
    window.addEventListener('finstream:refresh', onRefresh)
    return () => window.removeEventListener('finstream:refresh', onRefresh)
  }, [])

  const filtered = useMemo(
    () =>
      transactions.filter(t => {
        const matchesText = `${t.category || ''} ${t.description || ''} ${t.fromAccount || ''} ${t.toAccount || ''} ${t.transactionId || ''}`
          .toLowerCase()
          .includes(filter.toLowerCase())

        if (!matchesText) return false

        if (txnTypeFilter === 'CREDIT' && t.toAccount !== account?.accountNumber) {
          return false
        }

        if (txnTypeFilter === 'DEBIT' && t.fromAccount !== account?.accountNumber) {
          return false
        }

        if (txnCategoryFilter !== 'ALL' && t.category !== txnCategoryFilter) {
          return false
        }

        return true
      }),
    [transactions, filter, txnTypeFilter, txnCategoryFilter, account]
  )

  const filteredBeneficiaries = useMemo(
    () =>
      beneficiaries.filter(b =>
        `${b.beneficiaryName || ''} ${b.nickname || ''} ${b.accountNumber || ''} ${b.bankName || ''} ${b.ifscCode || ''}`
          .toLowerCase()
          .includes(beneficiaryFilter.toLowerCase())
      ),
    [beneficiaries, beneficiaryFilter]
  )

  // Existing Overview calculations
  const spent = transactions
    .filter(t => t.fromAccount === account?.accountNumber)
    .reduce((s, t) => s + Number(t.amount || 0), 0)

  const incoming = transactions
    .filter(t => t.toAccount === account?.accountNumber)
    .reduce((s, t) => s + Number(t.amount || 0), 0)

  // Analytics calculations using real transaction history
  const analytics = useMemo(() => {
    const now = new Date()
    let startDate = null
    let endDate = now

    if (analyticsPeriod === 'THIS_MONTH') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
    } else if (analyticsPeriod === 'LAST_30_DAYS') {
      startDate = new Date(now)
      startDate.setDate(now.getDate() - 30)
    } else if (analyticsPeriod === 'LAST_MONTH') {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      endDate = new Date(now.getFullYear(), now.getMonth(), 1)
    } else if (analyticsPeriod === 'LAST_3_MONTHS') {
      startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1)
    }

    const accountNumber = account?.accountNumber

    const periodTransactions = transactions.filter(t => {
      const date = new Date(t.createdAt)

      if (Number.isNaN(date.getTime())) return false

      if (analyticsPeriod === 'ALL_TIME') return true

      if (date < startDate) return false

      // Last month ends at the beginning of this month.
      if (analyticsPeriod === 'LAST_MONTH') {
        return date < endDate
      }

      return date <= endDate
    })

    const purchases = periodTransactions.filter(t =>
      t.fromAccount === accountNumber &&
      purchaseCategories.includes(t.category)
    )

    const incomeTransactions = periodTransactions.filter(t =>
      t.toAccount === accountNumber &&
      t.status !== 'FAILED' &&
      t.status !== 'FRAUD_REJECTED'
    )

    const spending = purchases.reduce(
      (total, t) => total + Number(t.amount || 0),
      0
    )

    const hasOpeningTxn = transactions.some(t => t.category === 'OPENING_BALANCE')
    let impliedOpening = 0
    if (!hasOpeningTxn && account && analyticsPeriod !== 'LAST_MONTH') {
      const validTxns = transactions.filter(
        t => t.status !== 'FAILED' && t.status !== 'FRAUD_REJECTED'
      )
      const allCredits = validTxns
        .filter(t => t.toAccount === accountNumber)
        .reduce((s, t) => s + Number(t.amount || 0), 0)
      const allDebits = validTxns
        .filter(t => t.fromAccount === accountNumber)
        .reduce((s, t) => s + Number(t.amount || 0), 0)
      impliedOpening = Math.max(0, Number(account.balance || 0) - allCredits + allDebits)
    }

    const income =
      incomeTransactions.reduce(
        (total, t) => total + Number(t.amount || 0),
        0
      ) + impliedOpening

    const categoryTotals = purchaseCategories.map(category => {
      const amount = purchases
        .filter(t => t.category === category)
        .reduce((total, t) => total + Number(t.amount || 0), 0)

      return {
        category,
        amount,
        percentage: spending > 0 ? (amount / spending) * 100 : 0
      }
    })

    return {
      income,
      spending,
      netSavings: income - spending,
      spendingRate: income > 0 ? (spending / income) * 100 : 0,
      categoryTotals
    }
  }, [transactions, account, analyticsPeriod])

  const monthlyTrend = useMemo(() => {
    const now = new Date()
    const months = []

    // Display the latest 6 calendar months
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1)

      months.push({
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: date.toLocaleDateString('en-IN', {
          month: 'short',
          year: '2-digit'
        }),
        income: 0,
        spending: 0
      })
    }

    transactions.forEach(t => {
      const date = new Date(t.createdAt)
      if (Number.isNaN(date.getTime())) return

      const key = `${date.getFullYear()}-${date.getMonth()}`
      const month = months.find(m => m.key === key)

      if (!month) return

      if (
        t.toAccount === account?.accountNumber &&
        t.status !== 'FAILED' &&
        t.status !== 'FRAUD_REJECTED'
      ) {
        month.income += Number(t.amount || 0)
      }

      if (
        t.fromAccount === account?.accountNumber &&
        purchaseCategories.includes(t.category)
      ) {
        month.spending += Number(t.amount || 0)
      }
    })

    return months
  }, [transactions, account])

  function copyAccountNumber() {
    if (!account?.accountNumber) return
    navigator.clipboard?.writeText(account.accountNumber)
    setCopiedAcct(true)
    setTimeout(() => setCopiedAcct(false), 1800)
  }

  function shareAccountDetails() {
    if (!account?.accountNumber) return
    const text = `FinStream Account: ${account.accountNumber} | Holder: ${user?.fullName || 'Customer'}`
    navigator.clipboard?.writeText(text)
    setNotice('Account details copied. Share them to receive an incoming transfer.')
  }

  function exportTransactionsCsv() {
    const headers = ['Transaction ID', 'Date', 'Type', 'Category', 'From Account', 'To Account', 'Status', 'Amount (INR)', 'Description']
    const csvRows = [
      headers.join(','),
      ...filtered.map(t => {
        const type = t.toAccount === account?.accountNumber ? 'CREDIT' : 'DEBIT'
        const cols = [
          t.transactionId || '',
          t.createdAt ? new Date(t.createdAt).toISOString() : '',
          type,
          t.category || '',
          t.fromAccount || '',
          t.toAccount || '',
          t.status || '',
          Number(t.amount || 0).toFixed(2),
          `"${String(t.description || '').replace(/"/g, '""')}"`
        ]
        return cols.join(',')
      })
    ]
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `finstream-statement-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function sendTransfer(e) {
    if (e) e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')

    try {
      const desc = transfer.description?.trim()
        ? `[${transferRail}] ${transfer.description.trim()}`
        : `${transferRail} transfer`

      await api.post(
        '/transfers',
        {
          fromAccountNumber: account.accountNumber,
          toAccountNumber: transfer.toAccount,
          amount: Number(transfer.amount),
          mpin: transfer.mpin,
          description: desc
        },
        {
          headers: {
            'X-Idempotency-Key': crypto.randomUUID()
          }
        }
      )

      setReviewOpen(false)
      setNotice(`${transferRail} transfer submitted successfully.`)
      setTransfer({
        toAccount: '',
        amount: '',
        mpin: '',
        description: ''
      })

      await load()
    } catch (e) {
      setError(e.response?.data?.message || 'Transfer failed.')
    } finally {
      setBusy(false)
    }
  }

  async function addBeneficiary(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')

    try {
      await api.post('/beneficiaries', beneficiary)
      setBeneficiary(blankPayee)
      setNotice('Beneficiary saved.')
      await load()
    } catch (e) {
      setError(e.response?.data?.message || 'Could not save beneficiary.')
    } finally {
      setBusy(false)
    }
  }

  async function createAutoPay(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')

    try {
      await api.post('/autopay', {
        sourceAccountNumber: account.accountNumber,
        ...pay,
        amount: Number(pay.amount)
      })

      setNotice(
        'AutoPay instruction created successfully. Automatic execution is enabled.'
      )

      setPay({
        ...pay,
        destinationAccountNumber: '',
        amount: ''
      })

      await load()
    } catch (e) {
      setError(e.response?.data?.message || 'Could not create AutoPay instruction.')
    } finally {
      setBusy(false)
    }
  }

  async function cancelAutoPay(id) {
    try {
      await api.delete(`/autopay/${id}`)
      setNotice('AutoPay instruction cancelled.')
      await load()
    } catch (e) {
      setError(e.response?.data?.message || 'Could not cancel AutoPay.')
    }
  }

  async function toggleFreeze() {
    const next = account.status === 'FROZEN' ? 'ACTIVE' : 'FROZEN'

    try {
      await api.put(`/accounts/${account.accountNumber}/status`, {
        status: next
      })

      setNotice(`Account ${next.toLowerCase()}.`)
      await load()
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to update account status.')
    }
  }

  async function updateCardControl(field, value) {
    if (!account) return
    setError('')
    try {
      await api.put(`/accounts/${account.accountNumber}/card-controls`, {
        [field]: value
      })
      setNotice('Card control preference updated.')
      await load()
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to update card control.')
    }
  }

  async function saveLimits(e) {
    e.preventDefault()
    if (!account) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.put(`/accounts/${account.accountNumber}/limits`, {
        perTxnLimit: Number(limitForm.perTxnLimit),
        dailyTransferLimit: Number(limitForm.dailyTransferLimit)
      })
      setNotice('Transaction and daily limits updated.')
      await load()
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to update limits.')
    } finally {
      setBusy(false)
    }
  }

  async function verifyMpinForCard(e) {
    e.preventDefault()
    setRevealError('')
    setBusy(true)
    try {
      await api.post(`/accounts/${account.accountNumber}/verify-mpin`, {
        mpin: revealMpin
      })
      setCardRevealed(true)
      setRevealModalOpen(false)
      setRevealMpin('')
    } catch (e) {
      setRevealError(e.response?.data?.message || 'Invalid 4-digit MPIN.')
    } finally {
      setBusy(false)
    }
  }

  async function submitCredentialChange(e) {
    e.preventDefault()
    setCredError('')
    if (credModal === 'mpin') {
      if (mpinForm.newMpin !== mpinForm.confirmMpin) {
        setCredError('New MPIN and confirmation do not match.')
        return
      }
      setBusy(true)
      try {
        await api.put('/security/mpin', {
          currentMpin: mpinForm.currentMpin,
          newMpin: mpinForm.newMpin
        })
        setCredModal(null)
        setMpinForm({ currentMpin: '', newMpin: '', confirmMpin: '' })
        setNotice('4-digit MPIN updated successfully.')
      } catch (err) {
        setCredError(err.response?.data?.message || 'Could not update MPIN.')
      } finally {
        setBusy(false)
      }
    } else if (credModal === 'password') {
      if (pwdForm.newPassword !== pwdForm.confirmPassword) {
        setCredError('New password and confirmation do not match.')
        return
      }
      setBusy(true)
      try {
        await api.put('/security/password', {
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword
        })
        setCredModal(null)
        setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
        setNotice('Login password updated successfully.')
      } catch (err) {
        setCredError(err.response?.data?.message || 'Could not update password.')
      } finally {
        setBusy(false)
      }
    }
  }

  function saveGeminiKey(e) {
    e.preventDefault()
    const trimmed = keyInput.trim()
    if (trimmed.length < 10) {
      setAiError('Please enter a valid Gemini API key.')
      return
    }
    sessionStorage.setItem('finstream_gemini_key', trimmed)
    setGeminiKey(trimmed)
    setKeyInput('')
    setAiError('')
  }

  function clearGeminiKey() {
    sessionStorage.removeItem('finstream_gemini_key')
    setGeminiKey('')
    setAiError('')
  }

  async function askAi(questionText) {
    const q = (questionText ?? aiQuestion).trim()
    if (!q || !geminiKey || aiBusy) return

    setAiError('')
    setAiMessages(prev => [...prev, { role: 'user', text: q }])
    if (!questionText) setAiQuestion('')
    setAiBusy(true)

    try {
      const res = await api.post('/ai/ask', {
        question: q,
        geminiApiKey: geminiKey
      })
      setAiMessages(prev => [
        ...prev,
        { role: 'assistant', text: res.data.reply }
      ])
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Could not reach FinStream AI.'
      setAiError(msg)
    } finally {
      setAiBusy(false)
    }
  }

  async function runSimulator() {
    setSimBusy(true)
    setError('')
    setNotice('')

    try {
      const res = await api.post('/simulator/batch', {
        category: simCategory,
        count: simCount,
        poolType,
        threadPoolSize
      })

      setBatchResult(res.data)
      setNotice(
        `Executor (${res.data.poolType}): ${res.data.succeeded} settled, ${res.data.failed} failed in ${res.data.totalWallTimeMs}ms across ${res.data.distinctThreadsUsed} thread(s).`
      )

      await load()
    } catch (e) {
      setError(e.response?.data?.message || 'Batch simulator failed.')
    } finally {
      setSimBusy(false)
    }
  }

  const nav = [
    ['Overview', Wallet],
    ['Transactions', Activity],
    ['Transfers & AutoPay', ArrowUpRight],
    ['Beneficiaries', Plus],
    ['Analytics', BarChart3],
    ['Card & Limits + Security', ShieldCheck]
  ]

  return (
    <div className={`app-shell ${dark ? '' : 'light-mode'}`}>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">F</span>
          <span>finstream<span className="brand-dot">.</span></span>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          {nav.map(([name, Icon]) => (
            <button
              key={name}
              className={`nav-item ${active === name ? 'active' : ''}`}
              onClick={() => setActive(name)}
            >
              <Icon size={18} />
              <span>{name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <span className="secure-dot" />
          Secure banking environment
          <small>256-BIT ENCRYPTED</small>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="eyebrow">PERSONAL BANKING / FINSTREAM</span>
            <h1>{active}</h1>
          </div>

          <div className="top-actions">
            <button
              className="icon-btn"
              title="Sandbox Simulator"
              onClick={() => setSimOpen(true)}
            >
              <FlaskConical size={17} />
            </button>

            <button
              className="icon-btn"
              title="Toggle theme"
              onClick={() => setDark(!dark)}
            >
              {dark ? '☀' : '☾'}
            </button>

            <button
              className="icon-btn"
              title="Refresh data"
              onClick={load}
            >
              <RefreshCw size={17} />
            </button>

            <div className="user-chip">
              <div className="avatar">{user?.fullName?.[0] || 'U'}</div>
              <span>
                {user?.fullName || 'Customer'}
                <small>{user?.email || 'Personal account'}</small>
              </span>
            </div>

            <button
              className="icon-btn"
              title="Sign out"
              onClick={logout}
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <section className="content">
          {error && <div className="error-banner">{error}</div>}
          {notice && <div className="success-banner">{notice}</div>}

          {active === 'Overview' && (
            <>
              <div className="welcome-row">
                <div>
                  <h2>Good day, {user?.fullName?.split(' ')[0] || 'there'}.</h2>
                  <p>A clear view of your money, activity and account health.</p>
                </div>

                <span className="date-pill">
                  {new Date().toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric'
                  })}
                </span>
              </div>

              <div className="stats-grid">
                <StatCard
                  label="TOTAL BALANCE"
                  value={hideBalance ? '₹••,•••.••' : money(account?.balance)}
                  note="Available account balance"
                  icon={Wallet}
                />

                <StatCard
                  label="MONEY SENT"
                  value={hideBalance ? '₹••,•••.••' : money(spent)}
                  note="Outgoing transfers & purchases"
                  icon={ArrowUpRight}
                />

                <StatCard
                  label="MONEY RECEIVED"
                  value={hideBalance ? '₹••,•••.••' : money(incoming)}
                  note="Incoming transfers credited"
                  icon={ArrowDownLeft}
                />
              </div>

              <div className="grid-two">
                <div className="surface balance-panel">
                  <div className="panel-head">
                    <span>PRIMARY SAVINGS ACCOUNT</span>
                    <div className="panel-head-actions">
                      <button
                        type="button"
                        className="balance-icon-btn"
                        onClick={() => setHideBalance(!hideBalance)}
                        title={hideBalance ? 'Show balance' : 'Hide balance'}
                      >
                        {hideBalance ? <Eye size={13} /> : <EyeOff size={13} />}
                        {hideBalance ? 'Show' : 'Hide'}
                      </button>
                      <CreditCard size={19} />
                    </div>
                  </div>

                  <div className="balance-number">
                    {hideBalance ? '₹••,•••.••' : money(account?.balance)}
                  </div>

                  <div className="account-number-row">
                    <div className="account-number">
                      ACCOUNT NUMBER{' '}
                      <b>
                        {hideBalance && account?.accountNumber
                          ? `•••• •••• ${account.accountNumber.slice(-4)}`
                          : account?.accountNumber || '—'}
                      </b>
                    </div>

                    {account?.accountNumber && (
                      <button
                        type="button"
                        className="balance-icon-btn"
                        onClick={copyAccountNumber}
                      >
                        {copiedAcct ? <Check size={13} /> : <Copy size={13} />}
                        {copiedAcct ? 'Copied' : 'Copy'}
                      </button>
                    )}
                  </div>

                  <div className="card-bottom">
                    <span>{account?.accountType || 'SAVINGS'}</span>
                    <span>INR • {account?.status || 'LOADING'}</span>
                  </div>
                </div>

                <div className="surface quick-panel">
                  <div className="panel-title">Quick actions</div>

                  <div className="quick-actions">
                    <button onClick={() => setActive('Transfers & AutoPay')}>
                      <span><ArrowUpRight /></span>
                      Send money
                    </button>

                    <button onClick={() => setActive('Transactions')}>
                      <span><Activity /></span>
                      Statements
                    </button>

                    <button onClick={() => setActive('Beneficiaries')}>
                      <span><Plus /></span>
                      Add payee
                    </button>

                    <button type="button" onClick={shareAccountDetails}>
                      <span><Share2 /></span>
                      Share account
                    </button>
                  </div>

                  <div className="security-row compact">
                    <ShieldCheck />
                    <div>
                      <b>Account verification</b>
                      <small>KYC: {account?.kycStatus || '—'}</small>
                    </div>
                    <span className="status">{account?.status || '—'}</span>
                  </div>
                </div>
              </div>

              <div className="surface">
                <div className="section-head">
                  <div>
                    <h3>Recent transactions</h3>
                    <p>Click any transaction to view its receipt</p>
                  </div>

                  <button
                    className="subtle-btn"
                    onClick={() => setActive('Transactions')}
                  >
                    View all
                  </button>
                </div>

                <TransactionTable
                  rows={transactions.slice(0, 6)}
                  accountNumber={account?.accountNumber}
                  onSelect={setSelectedTxn}
                />
              </div>
            </>
          )}

          {active === 'Transactions' && (
            <div className="surface transactions-panel">
              <div className="section-head">
                <div>
                  <h3>Transaction history</h3>
                  <p>Filter credits, debits, and export your account statement</p>
                </div>

                <div className="filter-bar">
                  <input
                    className="search-input"
                    placeholder="Search description, account, ref..."
                    value={filter}
                    onChange={e => setFilter(e.target.value)}
                  />

                  <select
                    className="filter-select"
                    value={txnTypeFilter}
                    onChange={e => setTxnTypeFilter(e.target.value)}
                  >
                    <option value="ALL">All Types</option>
                    <option value="CREDIT">Credits (Incoming)</option>
                    <option value="DEBIT">Debits (Outgoing)</option>
                  </select>

                  <select
                    className="filter-select"
                    value={txnCategoryFilter}
                    onChange={e => setTxnCategoryFilter(e.target.value)}
                  >
                    <option value="ALL">All Categories</option>
                    <option value="TRANSFER">Transfers</option>
                    {purchaseCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="export-btn"
                    onClick={exportTransactionsCsv}
                    disabled={!filtered.length}
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>

              <TransactionTable
                rows={filtered}
                accountNumber={account?.accountNumber}
                onSelect={setSelectedTxn}
              />
            </div>
          )}

          {active === 'Transfers & AutoPay' && (
            <div className="grid-two align-start">
              <div className="surface form-surface">
                <h3>Send money</h3>
                <p>Transfer funds between FinStream demo accounts.</p>

                <form
                  onSubmit={e => {
                    e.preventDefault()
                    setError('')
                    setReviewOpen(true)
                  }}
                >
                  <label className="span-two">
                    Transfer mode
                    <div className="rail-selector">
                      {[
                        ['IMPS', 'Instant 24×7'],
                        ['NEFT', 'Standard batch'],
                        ['RTGS', 'High value']
                      ].map(([rail, note]) => (
                        <button
                          key={rail}
                          type="button"
                          className={`rail-pill ${transferRail === rail ? 'active' : ''}`}
                          onClick={() => setTransferRail(rail)}
                        >
                          {rail}
                          <small>{note}</small>
                        </button>
                      ))}
                    </div>
                  </label>

                  <label>
                    From account ({money(account?.balance)})
                    <input value={account?.accountNumber || ''} readOnly />
                  </label>

                  <label>
                    Select payee
                    <select
                      value={transfer.toAccount}
                      onChange={e =>
                        setTransfer({ ...transfer, toAccount: e.target.value })
                      }
                      required
                      disabled={!beneficiaries.length}
                    >
                      <option value="">Choose a saved payee</option>

                      {beneficiaries.map(b => (
                        <option key={b.id} value={b.accountNumber}>
                          {b.nickname || b.beneficiaryName}
                          {' · '}
                          {b.bankName || 'Bank not specified'}
                        </option>
                      ))}
                    </select>

                    {!beneficiaries.length && (
                      <small className="muted">
                        No saved payees. Add a beneficiary first.
                      </small>
                    )}
                  </label>

                  <label>
                    Amount (INR)
                    <input
                      type="number"
                      min="1"
                      step=".01"
                      value={transfer.amount}
                      onChange={e =>
                        setTransfer({ ...transfer, amount: e.target.value })
                      }
                      required
                    />
                  </label>

                  <label>
                    4-digit MPIN
                    <input
                      type="password"
                      inputMode="numeric"
                      minLength="4"
                      maxLength="4"
                      value={transfer.mpin}
                      onChange={e =>
                        setTransfer({ ...transfer, mpin: e.target.value })
                      }
                      required
                    />
                  </label>

                  <label className="span-two">
                    Description
                    <input
                      value={transfer.description}
                      onChange={e =>
                        setTransfer({ ...transfer, description: e.target.value })
                      }
                    />
                  </label>

                  <button className="primary-btn" disabled={busy}>
                    Review transfer <ArrowUpRight size={17} />
                  </button>
                </form>

                <p className="muted tiny">
                  Transfers use a unique idempotency key and server-side ledger transaction.
                </p>
              </div>

              <div className="surface form-surface">
                <h3>Schedule AutoPay</h3>
                <p>Create a recurring payment instruction.</p>

                <form onSubmit={createAutoPay}>
                  <label>
                    Select payee
                    <select
                      value={pay.destinationAccountNumber}
                      onChange={e =>
                        setPay({
                          ...pay,
                          destinationAccountNumber: e.target.value
                        })
                      }
                      required
                      disabled={!beneficiaries.length}
                    >
                      <option value="">Choose a saved payee</option>

                      {beneficiaries.map(b => (
                        <option key={b.id} value={b.accountNumber}>
                          {b.nickname || b.beneficiaryName}
                          {' · '}
                          {b.bankName || 'Bank not specified'}
                        </option>
                      ))}
                    </select>

                    {!beneficiaries.length && (
                      <small className="muted">
                        No saved payees. Add a beneficiary first.
                      </small>
                    )}
                  </label>

                  <label>
                    Amount (INR)
                    <input
                      type="number"
                      min="1"
                      step=".01"
                      value={pay.amount}
                      onChange={e =>
                        setPay({ ...pay, amount: e.target.value })
                      }
                      required
                    />
                  </label>

                  <label>
                    Frequency
                    <select
                      value={pay.frequency}
                      onChange={e =>
                        setPay({ ...pay, frequency: e.target.value })
                      }
                    >
                      <option value="ONCE">Once</option>
                      <option value="DAILY">Daily</option>
                      <option value="WEEKLY">Weekly</option>
                      <option value="MONTHLY">Monthly</option>
                    </select>
                  </label>

                  <label>
                    First due date
                    <input
                      type="date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={pay.nextRunDate}
                      onChange={e =>
                        setPay({ ...pay, nextRunDate: e.target.value })
                      }
                      required
                    />
                  </label>

                  <button className="primary-btn" disabled={busy}>
                    Save AutoPay instruction <CalendarClock size={17} />
                  </button>
                </form>

                <p className="muted tiny">
                  AutoPay instructions are executed automatically according to their
                  frequency and scheduled date while the backend scheduler is running.
                </p>
              </div>

              <div className="surface span-two">
                <div className="section-head">
                  <div>
                    <h3>Your AutoPay instructions</h3>
                    <p>Pause/cancel controls for saved instructions</p>
                  </div>
                </div>

                {autopays.length ? (
                  autopays.map(p => (
                    <div className="security-row" key={p.id}>
                      <CalendarClock />
                      <div>
                        <b>{money(p.amount)} · {p.frequency}</b>
                        <small>
                          {p.sourceAccountNumber} → {p.destinationAccountNumber}
                          {' · Next: '}{p.nextRunDate}
                        </small>
                      </div>

                      <span className="status">{p.status}</span>

                      {p.status === 'ACTIVE' && (
                        <button
                          className="text-btn"
                          onClick={() => cancelAutoPay(p.id)}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="muted">No AutoPay instructions created.</p>
                )}
              </div>
            </div>
          )}

          {active === 'Beneficiaries' && (
            <div className="grid-two align-start">
              <div className="surface">
                <div className="section-head">
                  <div>
                    <h3>Saved beneficiaries</h3>
                    <p>{beneficiaries.length} registered payee(s)</p>
                  </div>
                  <input
                    className="search-input"
                    placeholder="Filter payees..."
                    value={beneficiaryFilter}
                    onChange={e => setBeneficiaryFilter(e.target.value)}
                  />
                </div>

                {filteredBeneficiaries.length ? (
                  filteredBeneficiaries.map(b => (
                    <div className="beneficiary-card" key={b.id}>
                      <div className="beneficiary-info">
                        <div className="avatar">
                          {b.beneficiaryName?.[0] || 'B'}
                        </div>
                        <div>
                          <b>
                            {b.beneficiaryName}
                            {b.nickname && (
                              <span className="nickname-tag">{b.nickname}</span>
                            )}
                          </b>
                          <small>
                            {b.accountNumber} · {b.bankName || 'Bank not specified'}
                            {b.ifscCode ? ` · ${b.ifscCode}` : ''}
                          </small>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="export-btn"
                        onClick={() => {
                          setTransfer(prev => ({
                            ...prev,
                            toAccount: b.accountNumber
                          }))
                          setActive('Transfers & AutoPay')
                        }}
                      >
                        <Send size={13} /> Send
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="muted">
                    {beneficiaries.length
                      ? 'No payees match your search.'
                      : 'No beneficiaries saved yet.'}
                  </p>
                )}
              </div>

              <div className="surface form-surface">
                <h3>Add beneficiary</h3>

                <form onSubmit={addBeneficiary}>
                  <label>
                    Name
                    <input
                      value={beneficiary.beneficiaryName}
                      onChange={e =>
                        setBeneficiary({
                          ...beneficiary,
                          beneficiaryName: e.target.value
                        })
                      }
                      required
                    />
                  </label>

                  <label>
                    Account number
                    <input
                      value={beneficiary.accountNumber}
                      onChange={e =>
                        setBeneficiary({
                          ...beneficiary,
                          accountNumber: e.target.value
                        })
                      }
                      required
                    />
                  </label>

                  <label>
                    Bank
                    <input
                      value={beneficiary.bankName}
                      onChange={e =>
                        setBeneficiary({
                          ...beneficiary,
                          bankName: e.target.value
                        })
                      }
                    />
                  </label>

                  <label>
                    IFSC
                    <input
                      value={beneficiary.ifscCode}
                      onChange={e =>
                        setBeneficiary({
                          ...beneficiary,
                          ifscCode: e.target.value
                        })
                      }
                    />
                  </label>

                  <label className="span-two">
                    Nickname
                    <input
                      value={beneficiary.nickname}
                      onChange={e =>
                        setBeneficiary({
                          ...beneficiary,
                          nickname: e.target.value
                        })
                      }
                    />
                  </label>

                  <button className="primary-btn" disabled={busy}>
                    Save beneficiary <Plus size={17} />
                  </button>
                </form>
              </div>
            </div>
          )}

          {active === 'Analytics' && (
            <>
              <div className="surface">
                <div className="section-head">
                  <div>
                    <h3>Financial analytics</h3>
                    <p>Analyze your income and purchase spending.</p>
                  </div>

                  <select
                    value={analyticsPeriod}
                    onChange={e => setAnalyticsPeriod(e.target.value)}
                  >
                    <option value="THIS_MONTH">This month</option>
                    <option value="LAST_30_DAYS">Last 30 days</option>
                    <option value="LAST_MONTH">Last month</option>
                    <option value="LAST_3_MONTHS">Last 3 months</option>
                    <option value="ALL_TIME">All time</option>
                  </select>
                </div>

                <p className="muted tiny">
                  Calculations use the transaction history currently available to this account.
                </p>
              </div>

              <div className="stats-grid analytics-stats-grid">
                <StatCard
                  label="INCOME"
                  value={money(analytics.income)}
                  note="Incoming transfers & initial deposit"
                  icon={ArrowDownLeft}
                />

                <StatCard
                  label="SPENDING"
                  value={money(analytics.spending)}
                  note="Recorded purchases"
                  icon={ArrowUpRight}
                />

                <StatCard
                  label="NET SAVINGS"
                  value={money(analytics.netSavings)}
                  note="Income minus purchase spending"
                  icon={IndianRupee}
                />

                <StatCard
                  label="SPENDING RATE"
                  value={`${analytics.spendingRate.toFixed(1)}%`}
                  note="Spending as a share of income"
                  icon={BarChart3}
                />
              </div>
              <div className="surface">
                <div className="section-head">
                  <div>
                    <h3>Monthly income vs spending</h3>
                    <p>Purchase spending compared with incoming transfers.</p>
                  </div>
                </div>
                <div className="chart-legend">
                  <span><i className="income-dot" /> Income</span>
                  <span><i className="spending-dot" /> Spending</span>
                </div>
                <div className="monthly-chart">


                  {monthlyTrend.map(month => {
                    const maxValue = Math.max(
                      ...monthlyTrend.flatMap(m => [m.income, m.spending]),
                      1
                    )

                    return (
                      <div className="month-column" key={month.key}>
                        <div className="month-bars">
                          <div
                            className="month-bar income-bar"
                            style={{ height: `${month.income / maxValue * 100}%` }}
                            title={`Income: ${money(month.income)}`}
                          />
                          <div
                            className="month-bar spending-bar"
                            style={{ height: `${month.spending / maxValue * 100}%` }}
                            title={`Spending: ${money(month.spending)}`}
                          />
                        </div>

                        <span className="month-label">{month.label}</span>
                        <small>{money(month.income + month.spending)}</small>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="surface">
                <div className="section-head">
                  <div>
                    <h3>Spending by category</h3>
                    <p>Distribution of your recorded purchases.</p>
                  </div>
                </div>

                {analytics.categoryTotals.map(item => (
                  <div className="security-row" key={item.category}>
                    <div>
                      <b>{item.category}</b>
                      <small>{item.percentage.toFixed(1)}% of total spending</small>
                    </div>

                    <div>
                      <b>{money(item.amount)}</b>
                      <div className="bar-track">
                        <i style={{ width: `${item.percentage}%` }} />
                      </div>
                    </div>
                  </div>
                ))}

                {!analytics.spending && (
                  <p className="muted">
                    No purchase spending recorded for this period.
                  </p>
                )}
              </div>

              <div className="surface">
                <div className="section-head">
                  <div>
                    <h3>Monthly budget</h3>
                    <p>Your current month's spending against your configured budget.</p>
                  </div>
                </div>

                {(() => {
                  const budgetLimit = Number(account?.monthlyBudget || 25000)
                  const currentMonthSpend = monthlyTrend[monthlyTrend.length - 1]?.spending || 0
                  const usedPct = budgetLimit > 0 ? Math.min((currentMonthSpend / budgetLimit) * 100, 100) : 0
                  const overBudget = currentMonthSpend > budgetLimit

                  return (
                    <div>
                      <div className="budget-summary">
                        <strong>
                          {money(currentMonthSpend)} <span>of {money(budgetLimit)}</span>
                        </strong>
                        <span>
                          {overBudget
                            ? `Over budget by ${money(currentMonthSpend - budgetLimit)}`
                            : `${money(budgetLimit - currentMonthSpend)} remaining`}
                        </span>
                      </div>

                      <div className="budget-bar-track">
                        <div
                          className={`budget-bar-fill ${overBudget ? 'over' : ''}`}
                          style={{ width: `${usedPct}%` }}
                        />
                      </div>

                      <p className="muted tiny">
                        {((currentMonthSpend / (budgetLimit || 1)) * 100).toFixed(1)}% of monthly budget used across Shopping, Food, Travel, Bills, and Subscriptions.
                      </p>
                    </div>
                  )
                })()}
              </div>
            </>
          )}

          {active === 'Card & Limits + Security' && (() => {
            const acctDigits = (account?.accountNumber || '0000').replace(/\D/g, '')
            const last4 = acctDigits.slice(-4).padStart(4, '0')
            const fullCardNo = `4532 8910 2468 ${last4}`
            const maskedCardNo = `4532 •••• •••• ${last4}`
            const cardCvv = `${((Number(last4) % 899) + 100)}`
            const todayStr = new Date().toDateString()
            const todaySpent = transactions
              .filter(t => t.fromAccount === account?.accountNumber && t.createdAt && new Date(t.createdAt).toDateString() === todayStr)
              .reduce((s, t) => s + Number(t.amount || 0), 0)
            const dailyCap = Number(account?.dailyTransferLimit || 200000)
            const dailyUsedPct = dailyCap > 0 ? Math.min((todaySpent / dailyCap) * 100, 100) : 0

            return (
              <div className="cards-security-layout">
                {/* 1. Virtual Debit Card + Channel Controls */}
                <div className="grid-two align-start">
                  <div className="surface">
                    <div className="section-head">
                      <div>
                        <h3>Virtual Debit Card</h3>
                        <p>Linked to {account?.accountNumber || 'Savings Account'}</p>
                      </div>
                      <span className={`status ${account?.cardFrozen ? 'status-failed' : ''}`}>
                        {account?.cardFrozen ? 'CARD FROZEN' : 'ACTIVE'}
                      </span>
                    </div>

                    <div className={`virtual-card ${account?.cardFrozen ? 'frozen' : ''}`}>
                      <div className="vc-top">
                        <span className="vc-bank">finstream<span className="brand-dot">.</span> PLATINUM</span>
                        <span className="vc-chip" />
                      </div>

                      <div className="vc-number">
                        {cardRevealed ? fullCardNo : maskedCardNo}
                      </div>

                      <div className="vc-meta">
                        <div>
                          <small>CARDHOLDER</small>
                          <b>{(user?.fullName || 'FINSTREAM CUSTOMER').toUpperCase()}</b>
                        </div>
                        <div>
                          <small>EXPIRES</small>
                          <b>09/29</b>
                        </div>
                        <div>
                          <small>CVV</small>
                          <b>{cardRevealed ? cardCvv : '•••'}</b>
                        </div>
                      </div>
                    </div>

                    <div className="vc-actions">
                      {!cardRevealed ? (
                        <button
                          type="button"
                          className="export-btn"
                          disabled={!account}
                          onClick={() => {
                            setRevealError('')
                            setRevealMpin('')
                            setRevealModalOpen(true)
                          }}
                        >
                          <Eye size={14} /> Show Card & CVV
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="export-btn"
                            onClick={() => {
                              navigator.clipboard?.writeText(fullCardNo.replace(/\s+/g, ''))
                              setNotice('Card number copied to clipboard.')
                            }}
                          >
                            <Copy size={14} /> Copy Number
                          </button>
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() => setCardRevealed(false)}
                          >
                            <EyeOff size={14} /> Hide Details
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        className={account?.cardFrozen ? 'primary-btn' : 'secondary-btn'}
                        disabled={!account}
                        onClick={() => updateCardControl('cardFrozen', !account?.cardFrozen)}
                      >
                        <Snowflake size={14} />
                        {account?.cardFrozen ? 'Unfreeze Card' : 'Freeze Card'}
                      </button>
                    </div>
                  </div>

                  {/* 2. Channel Controls */}
                  <div className="surface">
                    <div className="section-head">
                      <div>
                        <h3>Card Channel Controls</h3>
                        <p>Enable or block specific payment channels instantly</p>
                      </div>
                    </div>

                    <div className="channel-list">
                      {[
                        ['onlineTxnEnabled', 'Online & E-Commerce', 'Websites, apps & UPI-linked card payments', ShoppingBag],
                        ['atmEnabled', 'ATM Cash Withdrawal', 'Domestic ATM cash & balance inquiries', Landmark],
                        ['posEnabled', 'POS & Contactless Tap', 'In-store merchant terminals & NFC tap', CreditCard],
                        ['intlEnabled', 'International Usage', 'Foreign currency & overseas merchants', Globe]
                      ].map(([field, title, desc, Icon]) => {
                        const enabled = Boolean(account?.[field])
                        return (
                          <div className="channel-row" key={field}>
                            <div className="channel-info">
                              <span className="channel-icon"><Icon size={16} /></span>
                              <div>
                                <b>{title}</b>
                                <small>{desc}</small>
                              </div>
                            </div>

                            <button
                              type="button"
                              role="switch"
                              aria-checked={enabled}
                              className={`toggle-switch ${enabled ? 'on' : ''}`}
                              disabled={!account}
                              onClick={() => updateCardControl(field, !enabled)}
                            >
                              <span className="toggle-knob" />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* 3. Transaction & Daily Limits */}
                <div className="grid-two align-start">
                  <div className="surface form-surface">
                    <div className="section-head">
                      <div>
                        <h3>Transaction & Daily Limits</h3>
                        <p>Adjust your transfer caps in real time</p>
                      </div>
                      <SlidersHorizontal size={18} className="stat-icon" />
                    </div>

                    <div className="budget-summary">
                      <strong>{money(todaySpent)} <span>used today</span></strong>
                      <span>Daily cap: {money(dailyCap)}</span>
                    </div>
                    <div className="budget-bar-track">
                      <div className="budget-bar-fill" style={{ width: `${dailyUsedPct}%` }} />
                    </div>

                    <form onSubmit={saveLimits} className="limits-form">
                      <label className="span-two">
                        Per-Transaction Limit: {money(limitForm.perTxnLimit)}
                        <input
                          type="range"
                          min="1000"
                          max="500000"
                          step="1000"
                          value={limitForm.perTxnLimit}
                          onChange={e => {
                            const val = Number(e.target.value)
                            setLimitForm(prev => ({
                              perTxnLimit: val,
                              dailyTransferLimit: Math.max(prev.dailyTransferLimit, val)
                            }))
                          }}
                        />
                      </label>

                      <label className="span-two">
                        Daily Transfer Limit: {money(limitForm.dailyTransferLimit)}
                        <input
                          type="range"
                          min={limitForm.perTxnLimit || 1000}
                          max="1000000"
                          step="5000"
                          value={limitForm.dailyTransferLimit}
                          onChange={e => setLimitForm(prev => ({ ...prev, dailyTransferLimit: Number(e.target.value) }))}
                        />
                      </label>

                      <button className="primary-btn span-two" disabled={busy || !account}>
                        Save Limit Changes
                      </button>
                    </form>
                  </div>

                  {/* 4 & 5. Credentials, KYC & Account Danger Zone */}
                  <div className="surface">
                    <div className="section-head">
                      <div>
                        <h3>Credentials & Account Security</h3>
                        <p>Manage authentication, KYC, and account freeze</p>
                      </div>
                    </div>

                    <div className="security-row">
                      <KeyRound />
                      <div>
                        <b>4-Digit Transaction MPIN</b>
                        <small>Required to authorize transfers & card reveal</small>
                      </div>
                      <button
                        type="button"
                        className="export-btn"
                        onClick={() => {
                          setCredError('')
                          setCredModal('mpin')
                        }}
                      >
                        Change MPIN
                      </button>
                    </div>

                    <div className="security-row">
                      <Lock />
                      <div>
                        <b>Login Password</b>
                        <small>BCrypt-encrypted; JWT stateless session active</small>
                      </div>
                      <button
                        type="button"
                        className="export-btn"
                        onClick={() => {
                          setCredError('')
                          setCredModal('password')
                        }}
                      >
                        Update Password
                      </button>
                    </div>

                    <div className="security-row">
                      <ShieldCheck />
                      <div>
                        <b>KYC Verification</b>
                        <small>Regulatory identity status</small>
                      </div>
                      <span className="status">{account?.kycStatus || 'PENDING'}</span>
                    </div>

                    <div className="security-row danger-zone-row">
                      <Snowflake />
                      <div>
                        <b>Account Freeze (Danger Zone)</b>
                        <small>
                          Status: {account?.status || '—'} · Freezing blocks all outgoing & incoming transfers
                        </small>
                      </div>

                      <button
                        type="button"
                        className="secondary-btn"
                        disabled={!account}
                        onClick={toggleFreeze}
                      >
                        {account?.status === 'FROZEN' ? 'Unfreeze Account' : 'Freeze Account'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })()}
        </section>
      </main>

      <button
        type="button"
        className="ai-fab"
        onClick={() => setAiOpen(true)}
        title="Ask FinStream AI"
      >
        <Sparkles size={17} />
        <span>Ask FinStream AI</span>
      </button>

      {aiOpen && (
        <div className="drawer-backdrop" onClick={() => !aiBusy && setAiOpen(false)}>
          <aside className="sandbox-drawer ai-drawer" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">GEMINI BYOK ASSISTANT</span>
                <h3>Ask FinStream AI</h3>
              </div>
              <div className="panel-head-actions">
                {geminiKey && (
                  <button
                    type="button"
                    className="balance-icon-btn"
                    onClick={clearGeminiKey}
                    title="Clear or change Gemini key"
                  >
                    <Trash2 size={12} /> Change Key
                  </button>
                )}
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => !aiBusy && setAiOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {!geminiKey ? (
              <form onSubmit={saveGeminiKey} className="ai-key-gate">
                <div className="channel-icon">
                  <KeyRound size={18} />
                </div>
                <h4>Enter your Gemini API Key</h4>
                <p className="muted tiny">
                  FinStream uses your own Google Gemini API key for this session only (never stored on the server).
                </p>

                {aiError && <div className="error-banner">{aiError}</div>}

                <label>
                  Gemini API Key
                  <input
                    type="password"
                    placeholder="AIza..."
                    value={keyInput}
                    onChange={e => setKeyInput(e.target.value)}
                    required
                    autoFocus
                  />
                </label>

                <button type="submit" className="primary-btn">
                  Unlock FinStream AI <Sparkles size={15} />
                </button>
              </form>
            ) : (
              <div className="ai-chat-body">
                <div className="ai-chips">
                  {[
                    'Summarize my spending this month',
                    'Where am I spending the most?',
                    'Am I within my monthly budget?'
                  ].map(chip => (
                    <button
                      key={chip}
                      type="button"
                      className="ai-chip"
                      disabled={aiBusy}
                      onClick={() => askAi(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <div className="ai-messages">
                  {aiMessages.map((m, idx) => (
                    <div key={idx} className={`ai-bubble ${m.role}`}>
                      {m.text}
                    </div>
                  ))}
                  {aiBusy && (
                    <div className="ai-bubble assistant muted">
                      Analyzing your account activity...
                    </div>
                  )}
                </div>

                {aiError && <div className="error-banner">{aiError}</div>}

                <form
                  className="ai-input-row"
                  onSubmit={e => {
                    e.preventDefault()
                    askAi()
                  }}
                >
                  <input
                    placeholder="Ask about your balance, spending, or budget..."
                    value={aiQuestion}
                    onChange={e => setAiQuestion(e.target.value)}
                    disabled={aiBusy}
                  />
                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={aiBusy || !aiQuestion.trim()}
                  >
                    <Send size={15} />
                  </button>
                </form>
              </div>
            )}
          </aside>
        </div>
      )}

      {simOpen && (
        <div className="drawer-backdrop" onClick={() => !simBusy && setSimOpen(false)}>
          <aside className="sandbox-drawer" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">CONCURRENCY LAB · EXECUTORSERVICE</span>
                <h3>Batch Purchase Simulator</h3>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => !simBusy && setSimOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <p className="muted tiny">
              Submits concurrent purchase tasks to a backend Java <code>ExecutorService</code> so you can observe worker threads, wall time vs. task time, and DB row locking.
            </p>

            <form
              className="modal-form"
              onSubmit={e => {
                e.preventDefault()
                runSimulator()
              }}
            >
              <div className="telemetry-form-grid">
                <label>
                  Category
                  <select
                    className="filter-select"
                    value={simCategory}
                    onChange={e => setSimCategory(e.target.value)}
                  >
                    <option value="Shopping">Shopping</option>
                    <option value="Food">Food</option>
                    <option value="Travel">Travel</option>
                    <option value="Bills">Bills</option>
                    <option value="Subscriptions">Subscriptions</option>
                  </select>
                </label>

                <label>
                  Tasks (N)
                  <select
                    className="filter-select"
                    value={simCount}
                    onChange={e => setSimCount(Number(e.target.value))}
                  >
                    <option value={2}>2 tasks</option>
                    <option value={5}>5 tasks</option>
                    <option value={10}>10 tasks</option>
                    <option value={15}>15 tasks</option>
                    <option value={20}>20 tasks</option>
                  </select>
                </label>

                <label>
                  Executor Pool Type
                  <select
                    className="filter-select"
                    value={poolType}
                    onChange={e => setPoolType(e.target.value)}
                  >
                    <option value="FIXED">FixedThreadPool</option>
                    <option value="SINGLE">SingleThreadExecutor</option>
                    <option value="CACHED">CachedThreadPool</option>
                  </select>
                </label>

                <label>
                  Pool Size {poolType !== 'FIXED' ? '(Auto)' : `(${threadPoolSize})`}
                  <select
                    className="filter-select"
                    value={threadPoolSize}
                    disabled={poolType !== 'FIXED'}
                    onChange={e => setThreadPoolSize(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 6, 8].map(n => (
                      <option key={n} value={n}>{n} threads</option>
                    ))}
                  </select>
                </label>
              </div>

              <button
                type="submit"
                className="primary-btn"
                disabled={simBusy || !account}
              >
                {simBusy ? 'Executing batch on thread pool...' : 'Run ExecutorService Batch'}
                <Activity size={16} />
              </button>
            </form>

            {batchResult && (
              <div className="telemetry-box">
                <div className="telemetry-stats">
                  <div>
                    <small>WALL TIME</small>
                    <b>{batchResult.totalWallTimeMs} ms</b>
                  </div>
                  <div>
                    <small>SUM TASK TIME</small>
                    <b>{batchResult.sumTaskTimeMs} ms</b>
                  </div>
                  <div>
                    <small>THREADS USED</small>
                    <b>{batchResult.distinctThreadsUsed}</b>
                  </div>
                  <div>
                    <small>SETTLED / FAILED</small>
                    <b>{batchResult.succeeded} / {batchResult.failed}</b>
                  </div>
                </div>

                <div className="telemetry-list">
                  {batchResult.tasks.map(t => (
                    <div className="telemetry-row" key={t.taskIndex}>
                      <span className="task-idx">#{t.taskIndex}</span>
                      <span className="thread-pill">{t.threadName}</span>
                      <span className="task-ms">+{t.startOffsetMs}ms · {t.durationMs}ms</span>
                      <span className={`task-amt ${t.status === 'FAILED' ? 'fail' : ''}`}>
                        {t.status === 'FAILED' ? (t.error || 'FAILED') : money(t.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {revealModalOpen && (
        <div className="modal-backdrop" onClick={() => !busy && setRevealModalOpen(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Verify MPIN to Reveal Card</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => !busy && setRevealModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={verifyMpinForCard} className="modal-form">
              {revealError && <div className="error-banner">{revealError}</div>}
              <label>
                Enter 4-digit MPIN
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  minLength={4}
                  value={revealMpin}
                  onChange={e => setRevealMpin(e.target.value)}
                  required
                  autoFocus
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={busy}
                  onClick={() => setRevealModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-btn" disabled={busy}>
                  {busy ? 'Verifying...' : 'Reveal Card'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {credModal && (
        <div className="modal-backdrop" onClick={() => !busy && setCredModal(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{credModal === 'mpin' ? 'Change 4-Digit MPIN' : 'Update Login Password'}</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => !busy && setCredModal(null)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={submitCredentialChange} className="modal-form">
              {credError && <div className="error-banner">{credError}</div>}

              {credModal === 'mpin' ? (
                <>
                  <label>
                    Current 4-digit MPIN
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      minLength={4}
                      value={mpinForm.currentMpin}
                      onChange={e => setMpinForm({ ...mpinForm, currentMpin: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    New 4-digit MPIN
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      minLength={4}
                      value={mpinForm.newMpin}
                      onChange={e => setMpinForm({ ...mpinForm, newMpin: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Confirm New MPIN
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      minLength={4}
                      value={mpinForm.confirmMpin}
                      onChange={e => setMpinForm({ ...mpinForm, confirmMpin: e.target.value })}
                      required
                    />
                  </label>
                </>
              ) : (
                <>
                  <label>
                    Current Password
                    <input
                      type="password"
                      value={pwdForm.currentPassword}
                      onChange={e => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    New Password (min 8 chars)
                    <input
                      type="password"
                      minLength={8}
                      value={pwdForm.newPassword}
                      onChange={e => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Confirm New Password
                    <input
                      type="password"
                      minLength={8}
                      value={pwdForm.confirmPassword}
                      onChange={e => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                      required
                    />
                  </label>
                </>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={busy}
                  onClick={() => setCredModal(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-btn" disabled={busy}>
                  {busy ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reviewOpen && (
        <div className="modal-backdrop" onClick={() => !busy && setReviewOpen(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Confirm {transferRail} Transfer</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => !busy && setReviewOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="receipt-amount">{money(transfer.amount)}</div>

            <div className="receipt-grid">
              <div className="receipt-row">
                <span>From Account</span>
                <b>{account?.accountNumber}</b>
              </div>
              <div className="receipt-row">
                <span>To Account</span>
                <b>{transfer.toAccount}</b>
              </div>
              <div className="receipt-row">
                <span>Transfer Mode</span>
                <b>{transferRail}</b>
              </div>
              <div className="receipt-row">
                <span>Remarks</span>
                <b>{transfer.description || `${transferRail} transfer`}</b>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                disabled={busy}
                onClick={() => setReviewOpen(false)}
              >
                Edit
              </button>
              <button
                type="button"
                className="primary-btn"
                disabled={busy}
                onClick={() => sendTransfer()}
              >
                {busy ? 'Processing...' : 'Confirm & Send'}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedTxn && (
        <div className="modal-backdrop" onClick={() => setSelectedTxn(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Transaction Receipt</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedTxn(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="receipt-amount">
              {selectedTxn.toAccount === account?.accountNumber ? '+' : '-'}
              {money(selectedTxn.amount)}
            </div>

            <div className="receipt-grid">
              <div className="receipt-row">
                <span>Reference ID</span>
                <b>{selectedTxn.transactionId || '—'}</b>
              </div>
              <div className="receipt-row">
                <span>Status</span>
                <b>{selectedTxn.status || 'COMPLETED'}</b>
              </div>
              <div className="receipt-row">
                <span>Type</span>
                <b>
                  {selectedTxn.toAccount === account?.accountNumber
                    ? 'Credit (Incoming)'
                    : 'Debit (Outgoing)'}
                </b>
              </div>
              <div className="receipt-row">
                <span>Category</span>
                <b>{selectedTxn.category || 'TRANSFER'}</b>
              </div>
              <div className="receipt-row">
                <span>From Account</span>
                <b>{selectedTxn.fromAccount || '—'}</b>
              </div>
              <div className="receipt-row">
                <span>To Account</span>
                <b>{selectedTxn.toAccount || 'Merchant'}</b>
              </div>
              <div className="receipt-row">
                <span>Date & Time</span>
                <b>
                  {selectedTxn.createdAt
                    ? new Date(selectedTxn.createdAt).toLocaleString('en-IN')
                    : '—'}
                </b>
              </div>
              <div className="receipt-row">
                <span>Description</span>
                <b>{selectedTxn.description || '—'}</b>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => window.print()}
              >
                <Printer size={14} /> Print
              </button>
              <button
                type="button"
                className="primary-btn"
                onClick={() => setSelectedTxn(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
