const https = require('https');

const SOL_MINT = 'So11111111111111111111111111111111111111112';
const API_URL = `https://api.dexscreener.com/latest/dex/tokens/${SOL_MINT}`;

https.get(API_URL, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      const pair = json.pairs && json.pairs.find(p => p.quoteToken.symbol === 'USDC' || p.quoteToken.symbol === 'USDT'); // Find a stable pair
      
      if (pair) {
        console.log(`✅ SOL Price (DexScreener): $${parseFloat(pair.priceUsd).toFixed(2)} USD`);
        console.log(`📊 24h Change: ${pair.priceChange.h24}%`);
      } else {
        console.error('❌ Could not find a suitable trading pair for SOL on DexScreener.');
      }
    } catch (e) {
      console.error('❌ JSON Parse Error:', e.message);
    }
  });
}).on('error', (e) => {
  console.error('❌ Request Error:', e.message);
});
