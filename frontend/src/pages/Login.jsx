import { useState } from 'react'
import { ArrowUpRight, LockKeyhole } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState('login')

  const [form, setForm] = useState({
    email: 'alice@finstream.local',
    password: 'password',
    fullName: '',
    mpin: '1234',
    initialDeposit: '1000'
  })

  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const change = e =>
    setForm({ ...form, [e.target.name]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError('')

    if (mode === 'register') {
      const amount = Number(form.initialDeposit)

      if (
        !Number.isInteger(amount) ||
        amount < 1000 ||
        amount > 100000
      ) {
        setError('Initial deposit must be between ₹1,000 and ₹1,00,000.')
        return
      }
    }

    setBusy(true)

    try {
      if (mode === 'login') {
        await login(form.email, form.password)
      } else {
        await register({
          ...form,
          initialDeposit: Number(form.initialDeposit)
        })
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Could not sign in. Check that the backend is running.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-art">
        <div className="brand">
          <span className="brand-mark">F</span>
          <span>finstream<span className="brand-dot">.</span></span>
        </div>

        <div className="art-copy">
          <span className="eyebrow">BANKING, REIMAGINED</span>
          <h1>Move money.<br /><em>Move forward.</em></h1>
          <p>A clearer view of your money, built around the way you live.</p>
        </div>

        <div className="art-footer">
          PRIVATE BY DESIGN <span>•</span> BUILT FOR TOMORROW
        </div>
      </div>

      <section className="login-panel">
        <div className="login-box">
          <div className="lock-icon">
            <LockKeyhole size={20} />
          </div>

          <span className="eyebrow">WELCOME TO FINSTREAM</span>

          <h2>
            {mode === 'login'
              ? 'Good to see you.'
              : 'Create your account.'}
          </h2>

          <p className="muted">
            Access your digital banking workspace.
          </p>

          <form onSubmit={submit}>
            {mode === 'register' && (
              <label>
                Full name
                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={change}
                  required
                  placeholder="Your name"
                />
              </label>
            )}

            <label>
              Email address
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={change}
                required
              />
            </label>

            <label>
              Password
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={change}
                required
                minLength="8"
              />
            </label>

            {mode === 'register' && (
              <>
                <label>
                  4-digit MPIN
                  <input
                    name="mpin"
                    type="password"
                    inputMode="numeric"
                    value={form.mpin}
                    onChange={change}
                    required
                    pattern="[0-9]{4}"
                    maxLength="4"
                    placeholder="Enter 4-digit MPIN"
                  />
                </label>

                <label>
                  Initial deposit amount (₹)
                  <input
                    name="initialDeposit"
                    type="number"
                    value={form.initialDeposit}
                    onChange={change}
                    required
                    min="1000"
                    max="100000"
                    step="1"
                    placeholder="Enter amount"
                  />
                </label>

                <div className="deposit-hint">
                  Minimum: ₹1,000 | Maximum: ₹1,00,000
                </div>

                <div className="deposit-options">
                  {[1000, 2000, 5000, 10000, 25000, 50000, 100000].map(amount => (
                    <button
                      key={amount}
                      type="button"
                      className={`deposit-option ${
                        Number(form.initialDeposit) === amount ? 'selected' : ''
                      }`}
                      onClick={() =>
                        setForm({
                          ...form,
                          initialDeposit: String(amount)
                        })
                      }
                    >
                      ₹{amount.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </>
            )}

            {error && <div className="error">{error}</div>}

            <button className="primary-btn" disabled={busy}>
              {busy
                ? 'Please wait…'
                : mode === 'login'
                  ? 'Sign in securely'
                  : 'Create account'}

              <ArrowUpRight size={17} />
            </button>
          </form>

          <button
            type="button"
            className="text-btn"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError('')
            }}
          >
            {mode === 'login'
              ? 'New to FinStream? Create an account'
              : 'Already registered? Sign in'}
          </button>

          <div className="demo-note">
            DEMO ACCESS <b>alice@finstream.local</b> / <b>password</b>
          </div>
        </div>
      </section>
    </main>
  )
}