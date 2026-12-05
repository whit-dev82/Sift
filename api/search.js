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
      "CHANNEL3 RESPONSE:",
      JSON.stringify(data)
    );

    /*
      Channel3 returns product results with
      retailer offers.

      We deliberately support several possible
      field names so SIFT doesn't break if the
      response contains slightly different
      structures.
    */

    const products =
      data.products ||
      data.items ||
      data.results ||
      data.data?.products ||
      data.data?.items ||
      data.data?.results ||
      [];

    const results = [];

    for (const product of products) {

      const offers =
        product.offers ||
        product.retailerOffers ||
        product.retailer_offers ||
        product.merchantOffers ||
        [];

      /*
        If the product has offers, create one
        SIFT result for each retailer.
      */

      if (Array.isArray(offers)) {

        for (const offer of offers) {

          const price =
            getPrice(offer);

          if (price === null) {
            continue;
          }

          results.push({
            itemId:
              offer.id ||
              offer.offerId ||
              product.id ||
              null,

            name:
              product.title ||
              product.name ||
              product.product_title ||
              "Unknown product",

            store:
              offer.retailer?.name ||
              offer.retailerName ||
              offer.merchant?.name ||
              offer.merchantName ||
              offer.store ||
              offer.store_name ||
              "Online retailer",

            price: price,

            image:
              product.image ||
              product.image_url ||
              product.imageUrl ||
              product.images?.[0]?.url ||
              product.images?.[0] ||
              null,

            url:
              offer.url ||
              offer.purchase_url ||
              offer.purchaseUrl ||
              offer.link ||
              offer.product_url ||
              null
          });
        }
      }

      /*
        Some responses may expose price directly
        on the product.
      */

      if (!offers.length) {

        const price =
          getPrice(product);

        if (price !== null) {

          results.push({
            itemId:
              product.id ||
              null,

            name:
              product.title ||
              product.name ||
              product.product_title ||
              "Unknown product",

            store:
              product.retailer?.name ||
              product.retailerName ||
              product.merchant?.name ||
              "Online retailer",

            price: price,

            image:
              product.image ||
              product.image_url ||
              product.imageUrl ||
              product.images?.[0]?.url ||
              product.images?.[0] ||
              null,

            url:
              product.url ||
              product.purchase_url ||
              product.purchaseUrl ||
              product.link ||
              null
          });
        }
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
      error:
        error.message ||
        "Something went wrong while searching."
    });
  }
}


/* =========================
   PRICE HELPER
========================= */

function getPrice(item) {

  if (!item) {
    return null;
  }

  const possibleValues = [

    item.price?.amount,

    item.price?.value,

    item.price?.amountValue,

    item.price,

    item.currentPrice?.amount,

    item.currentPrice?.value,

    item.current_price,

    item.salePrice?.amount,

    item.salePrice?.value,

    item.sale_price

  ];

  for (const value of possibleValues) {

    const number =
      Number(value);

    if (
      Number.isFinite(number) &&
      number > 0
    ) {
      return number;
    }
  }

  return null;
}
