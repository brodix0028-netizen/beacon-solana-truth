export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const key = process.env.COINGECKO_API_KEY;
  const ids = req.query.ids || 'bitcoin,ethereum,solana,pi-network';
  const url = `https://pro-api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;
  const r = await fetch(url, { headers: { 'x-cg-pro-api-key': key } });
  const data = await r.json();
  res.status(200).json(data);
}
