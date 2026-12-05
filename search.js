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
        error: "CHANNEL3_API_KEY is missing from Vercel."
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
          query: query
        })
      }
    );

    const responseText = await response.text();

    if (!response.ok) {
      console.error("Channel3 status:", response.status);
      console.error("Channel3 response:", responseText);

      return res.status(500).json({
        error: `Channel3 returned ${response.status}: ${responseText}`
      });
    }

    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      return res.status(500).json({
        error: "Channel3 returned invalid JSON."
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

      /*
       * Some Channel3 responses may contain
       * offers inside each product.
       */

      const offers =
        product.offers ||
        product.retailer_offers ||
        [];

      if (offers.length) {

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
              null,

            name:
              product.title ||
              product.name ||
              "Unknown product",

            store:
              offer.retailer?.name ||
              offer.merchant?.name ||
              offer.store ||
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

      } else {

        /*
         * If Channel3 returns the offer directly
         * on the product.
         */

        const price =
          Number(
            product.price?.amount ??
            product.price?.value ??
            product.price ??
            0
          );

        if (price) {

          results.push({
            itemId:
              product.id ||
              null,

            name:
              product.title ||
              product.name ||
              "Unknown product",

            store:
              product.retailer?.name ||
              product.merchant?.name ||
              "Online retailer",

            price: price,

            image:
              product.image_url ||
              product.image ||
              product.images?.[0]?.url ||
              null,

            url:
              product.url ||
              product.purchase_url ||
              product.link ||
              null
          });

        }
      }
    }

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
