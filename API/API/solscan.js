
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.SOLSCAN_API_KEY;
  const address = req.query.address;

  if (!apiKey) {
    return res.status(500).json({
      error: 'Solscan API key is not configured'
    });
  }

  if (
    typeof address !== 'string' ||
    address.length < 32 ||
    address.length > 50
  ) {
    return res.status(400).json({
      error: 'Please provide a valid Solana wallet address'
    });
  }

  const base = 'https://pro-api.solscan.io/v2.0';

  try {
    const [accountResponse, tokensResponse] = await Promise.all([
      fetch(
        `${base}/account/detail?address=${encodeURIComponent(address)}`,
        { headers: { token: apiKey } }
      ),
      fetch(
        `${base}/account/token-accounts?address=${encodeURIComponent(address)}&type=token&page=1&page_size=20&hide_zero=true`,
        { headers: { token: apiKey } }
      )
    ]);

    if (!accountResponse.ok || !tokensResponse.ok) {
      return res.status(502).json({
        error: 'Solscan API request failed',
        accountStatus: accountResponse.status,
        tokensStatus: tokensResponse.status
      });
    }

    const [account, tokens] = await Promise.all([
      accountResponse.json(),
      tokensResponse.json()
    ]);

    return res.status(200).json({
      account,
      tokens
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Unable to retrieve Solana wallet data'
    });
  }
}
