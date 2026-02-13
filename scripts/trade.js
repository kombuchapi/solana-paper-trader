const fs = require('fs');
const https = require('https');

const STATE_FILE = 'projects/solana-paper-trader/data/trades.json';
const HISTORY_FILE = 'projects/solana-paper-trader/data/history.json';

// --- CONFIG ---
const FEE_PER_TRADE = 0.005; // 0.005 SOL
const SLIPPAGE = 0.01; // 1%

// --- STATE MANAGEMENT ---
function loadState() {
  if (!fs.existsSync(STATE_FILE)) return { balance: { sol: 1.0, usdc: 0.0 }, positions: [] };
  return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
}

function saveState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function logTrade(trade) {
  let history = [];
  if (fs.existsSync(HISTORY_FILE)) history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
  history.push(trade);
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
}

// --- CORE TRADING LOGIC ---

async function fetchPrice(tokenAddress) {
  return new Promise((resolve, reject) => {
    const url = `https://api.dexscreener.com/latest/dex/tokens/${tokenAddress}`;
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          // Find best pair (SOL quote preferred, else USDC/USDT)
          const pair = json.pairs?.find(p => p.quoteToken.address === 'So11111111111111111111111111111111111111112'); 
          // If no direct SOL pair, fallback to USD price (approximate)
          if (pair) resolve({ priceNative: parseFloat(pair.priceNative), symbol: pair.baseToken.symbol, name: pair.baseToken.name });
          else if (json.pairs?.[0]) resolve({ priceUsd: parseFloat(json.pairs[0].priceUsd), symbol: json.pairs[0].baseToken.symbol, name: json.pairs[0].baseToken.name }); 
          else reject(new Error('No price data found'));
        } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}


async function buy(tokenAddress, amountSol) {
  console.log(`🚀 SIMULATING BUY: ${amountSol} SOL -> ${tokenAddress}`);
  
  const state = loadState();
  if (state.balance.sol < amountSol) {
    console.error(`❌ INSUFFICIENT FUNDS. Balance: ${state.balance.sol} SOL`);
    return;
  }

  try {
    const priceData = await fetchPrice(tokenAddress);
    // Determine price in SOL terms (if USD, need SOL price - assuming 1 SOL = $145 for simplicity or fetching SOL price separately. FOR V1, assume Native Price available or fetch SOL price)
    // SIMPLIFICATION V1: Assume we get priceNative (SOL) from DexScreener if available.
    
    let priceInSol = priceData.priceNative;
    if (!priceInSol) {
        // Fallback: Fetch SOL price to convert USD -> SOL
        const solData = await fetchPrice('So11111111111111111111111111111111111111112'); // Self-referential? DexScreener handles this?
        // Actually, DexScreener for SOL usually returns USDC pair.
        // Let's hardcode a fetch for SOL/USDC to convert if needed.
        // For MVP: Let's stick to pairs that have SOL liquidity on DexScreener or fail.
        console.error("❌ PRICE FEED ERROR: Pair must have SOL liquidity for accurate V1 simulation."); 
        return;
    }

    // Apply Slippage & Fees
    const effectivePrice = priceInSol * (1 + SLIPPAGE); 
    const cost = amountSol;
    const tokensReceived = (cost - FEE_PER_TRADE) / effectivePrice;

    // Update State
    state.balance.sol -= cost;
    state.positions.push({
      token: tokenAddress,
      symbol: priceData.symbol,
      amount: tokensReceived,
      entryPrice: effectivePrice,
      timestamp: Date.now()
    });

    saveState(state);
    logTrade({ type: 'BUY', token: priceData.symbol, amount: tokensReceived, price: effectivePrice, cost: cost, time: new Date().toISOString() });
    
    console.log(`✅ BOUGHT ${tokensReceived.toFixed(4)} ${priceData.symbol} @ ${effectivePrice.toFixed(6)} SOL/token`);
    console.log(`💰 New Balance: ${state.balance.sol.toFixed(4)} SOL`);

  } catch (e) {
    console.error("❌ TRADE FAILED:", e.message);
  }
}

// --- CLI ENTRY ---
const args = process.argv.slice(2);
const command = args[0];

if (command === 'buy') {
  const token = args[1];
  const amount = parseFloat(args[2]);
  if (!token || !amount) console.log("Usage: node trade.js buy <token_addr> <amount_sol>");
  else buy(token, amount);
} else if (command === 'status') {
  const state = loadState();
  console.log("--- 🏦 PORTFOLIO ---");
  console.log(`SOL Balance: ${state.balance.sol.toFixed(4)}`);
  console.log("Positions:", state.positions.length > 0 ? state.positions : "None");
} else {
  console.log("Usage: node trade.js [buy|sell|status]");
}
