export default async function handler(req, res) {
  try {
    const query = req.query.q;

    if (!query) {
      return res.status(400).json({
        error: "Missing search query"
      });
    }

    const apiKey = process.env.CHANNEL3_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "CHANNEL3_API_KEY is missing"
      });
    }

    const response = await fetch(
      "https://api.trychannel3.com/v1/search",
      {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          query: query,
          limit: 10
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data
      });
    }

    // TEMPORARY DEBUG MODE
    // This lets us see exactly what Channel3 is returning.
    return res.status(200).json({
      channel3Response: data
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
