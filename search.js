export default async function handler(req, res) {
  try {
    const query = req.query.q;

    if (!query) {
      return res.status(400).json({
        error: "Missing search query."
      });
    }

    const apiKey = process.env.CHANNEL3_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "Channel3 API key has not been configured."
      });
    }

    const response = await fetch(
      "https://api.trychannel3.com/v1/search",
      {
        method: "POST",

        headers: {
          "x-api-key": apiKey,
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          query: query,
          limit: 20
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      console.error(
        "Channel3 error:",
        errorText
      );

      return res.status(response.status).json({
        error: "Channel3 search failed."
      });
    }

    const data = await response.json();

    /*
      Channel3 returns products with retailer offers.
      Convert them into the format SIFT already understands.
    */

    const results = [];

    for (const product of data.products || []) {
      const offers = product.offers || [];

      for (const offer of offers) {
        const price =
          Number(
            offer.price?.amount ??
            offer.price?.value ??
            offer.price ??
            0
          );

        if (!price) {
          continue;
        }

        results.push({
          itemId:
            offer.id ||
            product.id ||
            null,

          name:
            product.title ||
            product.name ||
            "Unknown product",

          store:
            offer.retailer?.name ||
            offer.merchant?.name ||
            "Online retailer",

          price: price,

          image:
            product.image_url ||
            product.image ||
            product.images?.[0]?.url ||
            null,

          url:
            offer.url ||
            offer.purchase_url ||
            offer.link ||
            null
        });
      }
    }

    /*
      Cheapest first
    */

    results.sort(
      (a, b) => a.price - b.price
    );

    return res.status(200).json({
      results: results.slice(0, 20)
    });

  } catch (error) {

    console.error(
      "SIFT backend error:",
      error
    );

    return res.status(500).json({
      error: "Something went wrong while searching."
    });
  }
}