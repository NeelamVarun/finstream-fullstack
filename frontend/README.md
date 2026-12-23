# FinStream Frontend

React 18 + Vite banking dashboard.

## Run
1. Install Node.js 20+.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open `http://localhost:5173`.

The API defaults to `http://localhost:8080/api/v1`. To change it, create `.env`:
`VITE_API_URL=http://localhost:8080/api/v1`

## Included screens
Overview, searchable transaction history, transfer form, AutoPay instruction creation/cancellation, beneficiary management, cash-flow snapshot, account freeze/unfreeze and theme toggle.

AutoPay currently stores instructions only. It does not execute scheduled debits.
