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
        error: "CHANNEL3_API_KEY is missing."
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

    const data = await response.json();

    if (!response.ok) {
      console.error("Channel3 error:", data);

      return res.status(response.status).json({
        error:
          data.message ||
          data.error ||
          "Channel3 search failed."
      });
    }

    console.log(
      "Channel3 response:",
      JSON.stringify(data)
    );

    const products =
      data.products ||
      data.results ||
      [];

    const results = [];

    for (const product of products) {

      const offers =
        product.offers ||
        product.retailer_offers ||
        [];

      /*
       * Channel3 products can contain
       * multiple retailer offers.
       */

      for (const offer of offers) {

        const price =
          Number(
            offer.price?.amount ??
            offer.price?.value ??
            offer.price ??
            0
          );

        if (!price) continue;

        results.push({
          itemId:
            offer.id ||
            product.id ||
            `${product.title}-${price}`,

          name:
            product.title ||
            product.name ||
            "Product",

          store:
            offer.retailer?.name ||
            offer.merchant?.name ||
            offer.store_name ||
            "Retailer",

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
     * Cheapest products first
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
      error:
        error.message ||
        "Something went wrong while searching."
    });
  }
}
