import { ArrowDownLeft, ArrowUpRight, Receipt } from 'lucide-react'

const formatMoney = n =>
  Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })

export default function TransactionTable({ rows = [], accountNumber, onSelect }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>TRANSACTION</th>
            <th>DATE & TIME</th>
            <th>TYPE / STATUS</th>
            <th className="right">AMOUNT</th>
          </tr>
        </thead>

        <tbody>
          {rows.length ? (
            rows.map((t, i) => {
              const isCredit = accountNumber && t.toAccount === accountNumber
              const isDebit = accountNumber && t.fromAccount === accountNumber
              const statusKey = (t.status || 'COMPLETED').toUpperCase()
              const refId = t.transactionId ? String(t.transactionId).slice(0, 8).toUpperCase() : null

              return (
                <tr
                  key={t.transactionId || i}
                  className={onSelect ? 'clickable-row' : ''}
                  onClick={() => onSelect && onSelect(t)}
                  title={onSelect ? 'Click to view receipt' : undefined}
                >
                  <td>
                    <div className="txn-cell">
                      <span className={`txn-icon ${isCredit ? 'credit' : 'debit'}`}>
                        {isCredit ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                      </span>
                      <div>
                        <b>{t.description || t.category || 'Bank transfer'}</b>
                        <small>
                          {t.fromAccount || '—'}
                          {t.toAccount ? ` → ${t.toAccount}` : ' → Merchant'}
                          {refId ? ` · Ref #${refId}` : ''}
                        </small>
                      </div>
                    </div>
                  </td>

                  <td>
                    {t.createdAt ? (
                      <>
                        <span>
                          {new Date(t.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                        <small>
                          {new Date(t.createdAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </small>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>

                  <td>
                    <div className="status-group">
                      {accountNumber && (isCredit || isDebit) && (
                        <span className={`txn-badge ${isCredit ? 'cr' : 'dr'}`}>
                          {isCredit ? 'CR' : 'DR'}
                        </span>
                      )}
                      <span className={`status status-${statusKey.toLowerCase()}`}>
                        {statusKey}
                      </span>
                      {t.category && (
                        <span className="cat-pill">{t.category}</span>
                      )}
                    </div>
                  </td>

                  <td className={`right amount ${isCredit ? 'amount-credit' : isDebit ? 'amount-debit' : ''}`}>
                    {isCredit ? '+' : isDebit ? '-' : ''}₹{formatMoney(t.amount)}
                    {onSelect && (
                      <small className="receipt-hint">
                        <Receipt size={11} /> Receipt
                      </small>
                    )}
                  </td>
                </tr>
              )
            })
          ) : (
            <tr>
              <td colSpan="4" className="empty">
                No transactions found. Your activity will appear here.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
