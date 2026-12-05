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

    const products = Array.isArray(data.products)
      ? data.products
      : [];

    const results = [];

    for (const product of products) {
      const offers = Array.isArray(product.offers)
        ? product.offers
        : [];

      for (const offer of offers) {
        // Channel3's actual structure:
        // offer.price.price
        const price =
          offer.price &&
          typeof offer.price.price === "number"
            ? offer.price.price
            : null;

        if (price === null) {
          continue;
        }

        // Use cleaned image when available
        const image =
          product.images?.find(
            img => img.is_main_image
          )?.cleaned_url ||
          product.images?.find(
            img => img.is_main_image
          )?.url ||
          product.images?.[0]?.cleaned_url ||
          product.images?.[0]?.url ||
          null;

        results.push({
          itemId: `${product.id}-${offer.domain}`,

          productId: product.id,

          name: product.title || "Unknown product",

          store: formatStoreName(
            offer.domain
          ),

          price: price,

          currency:
            offer.price.currency || "USD",

          compareAtPrice:
            typeof offer.price.compare_at_price === "number"
              ? offer.price.compare_at_price
              : null,

          image: image,

          url: offer.url,

          availability:
            offer.availability || "Unknown",

          condition:
            offer.condition || "new"
        });
      }
    }

    // Cheapest first
    results.sort(
      (a, b) => a.price - b.price
    );

    return res.status(200).json({
      results: results.slice(0, 30)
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


// Turns domains like:
// kickscrew.com
// shopwss.com
// dickssportinggoods.com
// into nicer names
function formatStoreName(domain) {
  if (!domain) {
    return "Online retailer";
  }

  return domain
    .replace(/^www\./, "")
    .replace(".com", "")
    .split(".")[0]
    .split("-")
    .map(word =>
      word.charAt(0).toUpperCase() +
      word.slice(1)
    )
    .join(" ");
}
