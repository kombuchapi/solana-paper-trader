# 🧪 Solana Paper Trader (Ghost Trader)

**Status:** Active | **Risk:** Zero (Simulation) | **Initial Capital:** 1.0 SOL

This project simulates real-world Solana trading using the **Misha Decision Filter** for automated entry/exit.

## 📂 Project Structure
- `data/trades.json`: The source of truth for all positions, balance, and history.
- `scripts/`: Node.js scripts for fetching prices, executing simulated trades, and generating reports.
- `logs/`: Verbose logs for debugging trade logic.

## ⚙️ Simulation Rules
1.  **Fees:** Every trade incurs a simulate fee (gas + priority) of **0.005 SOL**.
2.  **Slippage:** We assume **1% slippage** on market orders unless specified.
3.  **Data Source:** Uses public APIs (Jupiter, DexScreener) for real-time pricing.
4.  **Goal:** Turn 1 SOL -> >1 SOL using automated logic.

## 🚀 Usage
To check status: `node scripts/status.js` (TBD)
To buy: `node scripts/buy.js <token_address> <amount_sol>` (TBD)
