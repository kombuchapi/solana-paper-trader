const fs = require('fs');
const https = require('https');

const STRAT_A_FILE = 'projects/solana-paper-trader/data/strat_a/state.json';
const JUP_ADDRESS = 'JUPyiwrYJFskUPiHa7hkeR8VUtkPHWkSKm2JD1o1';

// --- HELPER: Fetch Price (Simplified) ---
function getPrice(token) {
  return new Promise((resolve) => {
    https.get(`https://api.dexscreener.com/latest/dex/tokens/${token}`, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          const pair = json.pairs?.[0]; // Best pair usually first
          if (pair) resolve({ priceNative: parseFloat(pair.priceNative), priceUsd: parseFloat(pair.priceUsd) });
          else resolve(null);
        } catch (e) { resolve(null); }
      });
    });
  });
}

// --- EXECUTE STRATEGY A ---
async function run() {
  console.log("⚡ Strategy A: Buying JUP...");
  const state = JSON.parse(fs.readFileSync(STRAT_A_FILE));
  
  if (state.positions.length > 0) {
    console.log("Already in a position. Holding.");
    return;
  }

  const priceData = await getPrice(JUP_ADDRESS);
  if (!priceData) { console.error("Price fetch failed"); return; }

  const amountSol = 0.5;
  const priceSol = priceData.priceNative; // Price of JUP in SOL terms
  const tokens = amountSol / priceSol;
  
  // Update state
  state.balance.sol -= amountSol;
  state.positions.push({ symbol: 'JUP', amount: tokens, entryPrice: priceSol, currentPrice: priceSol });
  
  fs.writeFileSync(STRAT_A_FILE, JSON.stringify(state, null, 2));
  console.log(`✅ BOUGHT ${tokens.toFixed(2)} JUP @ ${priceSol} SOL`);
}

run();
