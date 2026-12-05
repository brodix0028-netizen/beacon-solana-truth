
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.SOLSCAN_API_KEY;
  const address = req.query.address;

  if (!apiKey) {
    return res.status(500).json({
      error: 'SOLSCAN_API_KEY is not configured'
    });
  }

  if (typeof address !== 'string' || address.length < 32 || address.length > 50) {
    return res.status(400).json({
      error: 'Please provide a valid Solana token address'
    });
  }

  try {
    const response = await fetch(
      `https://pro-api.solscan.io/v2.0/token/meta?address=${encodeURIComponent(address)}`,
      {
        headers: {
          token: apiKey
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: 'Solscan request failed',
        status: response.status
      });
    }

    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({
      error: 'Unable to retrieve token information'
    });
  }
}
