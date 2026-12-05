/* =========================
   SIFT
   FRONTEND JAVASCRIPT
========================= */

let savedProducts =
  JSON.parse(localStorage.getItem("siftSavedProducts")) || [];

let currentResults = [];
let lowestFirst = true;

updateSavedCount();


/* =========================
   SEARCH
========================= */

async function searchProducts() {

  const input =
    document.getElementById("searchInput");

  const query =
    input.value.trim();

  if (!query) {
    input.focus();
    return;
  }

  const resultsSection =
    document.getElementById("results");

  const resultList =
    document.getElementById("resultList");

  const resultTitle =
    document.getElementById("resultTitle");

  const resultLabel =
    document.getElementById("resultLabel");

  resultsSection.classList.add("visible");

  resultTitle.textContent = query;

  resultLabel.textContent =
    "Searching real products...";

  resultList.innerHTML = `
    <div class="loading">
      <h3>Finding products...</h3>
      <p>
        SIFT is searching real retailers.
      </p>
    </div>
  `;

  resultsSection.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

  try {

    const response = await fetch(
      `/api/search?q=${encodeURIComponent(query)}`
    );

    const data = await response.json();

    console.log("SIFT API response:", data);

    if (!response.ok) {

      throw new Error(
        data.error ||
        `Search failed (${response.status})`
      );

    }

    currentResults =
      Array.isArray(data.results)
        ? data.results
        : [];

    if (!currentResults.length) {

      resultLabel.textContent =
        "No products found.";

      resultList.innerHTML = `
        <div class="empty">

          <h3>
            No results found
          </h3>

          <p>
            Try searching for another product.
          </p>

        </div>
      `;

      return;
    }

    currentResults.sort(
      (a, b) =>
        Number(a.price || 0) -
        Number(b.price || 0)
    );

    lowestFirst = true;

    const sortButton =
      document.querySelector(".sort-button");

    if (sortButton) {
      sortButton.textContent =
        "Lowest price ↑";
    }

    resultLabel.textContent =
      `${currentResults.length} listings found`;

    showResults();

  } catch (error) {

    console.error(
      "SIFT search error:",
      error
    );

    resultLabel.textContent =
      "Search unavailable";

    resultList.innerHTML = `
      <div class="empty">

        <h3>
          Couldn't search right now.
        </h3>

        <p>
          ${escapeHTML(
            error.message ||
            "Something went wrong."
          )}
        </p>

      </div>
    `;
  }
}


/* =========================
   DISPLAY RESULTS
========================= */

function showResults() {

  const resultList =
    document.getElementById("resultList");

  resultList.innerHTML = "";

  if (!currentResults.length) {

    resultList.innerHTML = `
      <div class="empty">

        <h3>
          No products found
        </h3>

        <p>
          Try another search.
        </p>

      </div>
    `;

    return;
  }

  currentResults.forEach(product => {

    const result =
      document.createElement("div");

    result.className = "result";

    const price =
      Number(product.price || 0)
        .toFixed(2);

    let imageHTML = "🛍️";

    if (product.image) {

      imageHTML = `
        <img
          src="${escapeHTML(product.image)}"
          alt="${escapeHTML(
            product.name || "Product"
          )}"
          onerror="this.parentElement.innerHTML='🛍️'"
        >
      `;
    }

    let dealHTML = "";

    if (product.url) {

      dealHTML = `
        <a
          class="view-deal"
          href="${escapeHTML(product.url)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          View listing →
        </a>
      `;
    }

    const saved =
      isProductSaved(product);

    result.innerHTML = `

      <div class="result-image">
        ${imageHTML}
      </div>

      <div class="result-info">

        <h3>
          ${escapeHTML(
            product.name ||
            "Unknown product"
          )}
        </h3>

        <p>
          ${escapeHTML(
            product.store ||
            "Online retailer"
          )}
        </p>

        ${dealHTML}

      </div>

      <div class="result-price">

        <strong>
          $${price}
        </strong>

      </div>

      <button
        class="save-result"
        onclick='saveProduct(${safeJSONString(product)})'
      >
        ${saved ? "♥ Saved" : "♡ Save"}
      </button>

    `;

    resultList.appendChild(result);

  });
}


/* =========================
   SORT
========================= */

function sortResults() {

  if (!currentResults.length) {
    return;
  }

  lowestFirst =
    !lowestFirst;

  currentResults.sort(
    (a, b) => {

      const priceA =
        Number(a.price || 0);

      const priceB =
        Number(b.price || 0);

      return lowestFirst
        ? priceA - priceB
        : priceB - priceA;
    }
  );

  const button =
    document.querySelector(".sort-button");

  if (button) {

    button.textContent =
      lowestFirst
        ? "Lowest price ↑"
        : "Highest price ↓";
  }

  showResults();
}


/* =========================
   SAVE PRODUCTS
========================= */

function saveProduct(product) {

  const id =
    product.itemId ||
    product.url ||
    `${product.name}-${product.price}`;

  const alreadySaved =
    savedProducts.some(
      item => item.id === id
    );

  if (alreadySaved) {

    openModal(`

      <h2>
        Already saved ♡
      </h2>

      <p>
        You've already saved this product.
      </p>

      <div class="modal-buttons">

        <button
          class="primary"
          onclick="closeModal()"
        >
          Done
        </button>

      </div>

    `);

    return;
  }

  savedProducts.push({
    id: id,
    product: product
  });

  localStorage.setItem(
    "siftSavedProducts",
    JSON.stringify(savedProducts)
  );

  updateSavedCount();

  openModal(`

    <h2>
      Saved ♡
    </h2>

    <p>
      ${escapeHTML(
        product.name ||
        "Product"
      )}
      has been saved to SIFT.
    </p>

    <div class="modal-buttons">

      <button
        onclick="closeModal()"
      >
        Keep shopping
      </button>

      <button
        class="primary"
        onclick="
          closeModal();
          toggleSaved();
        "
      >
        View saved
      </button>

    </div>

  `);

}


function isProductSaved(product) {

  const id =
    product.itemId ||
    product.url ||
    `${product.name}-${product.price}`;

  return savedProducts.some(
    item => item.id === id
  );
}


/* =========================
   SAVED COUNT
========================= */

function updateSavedCount() {

  const count =
    document.getElementById("savedCount");

  if (count) {

    count.textContent =
      savedProducts.length;
  }
}


/* =========================
   SAVED PRODUCTS
========================= */

function toggleSaved() {

  const section =
    document.getElementById("savedSection");

  section.classList.toggle(
    "visible"
  );

  if (
    section.classList.contains("visible")
  ) {

    renderSaved();

    section.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }
}


function renderSaved() {

  const list =
    document.getElementById("savedList");

  const total =
    document.getElementById("savedTotal");

  list.innerHTML = "";

  if (!savedProducts.length) {

    list.innerHTML = `

      <div class="empty">

        <div
          style="
            font-size:40px;
            margin-bottom:10px;
          "
        >
          ♡
        </div>

        <h3>
          Nothing saved yet
        </h3>

        <p>
          Search for a product and save it here.
        </p>

      </div>

    `;

    total.textContent =
      "0.00";

    return;
  }

  let totalPrice = 0;

  savedProducts.forEach(
    (item, index) => {

      const product =
        item.product;

      totalPrice +=
        Number(product.price || 0);

      const card =
        document.createElement("div");

      card.className =
        "result";

      const imageHTML =
        product.image
          ? `
            <img
              src="${escapeHTML(product.image)}"
              alt="${escapeHTML(
                product.name || "Product"
              )}"
              onerror="this.parentElement.innerHTML='🛍️'"
            >
          `
          : "🛍️";

      card.innerHTML = `

        <div class="result-image">
          ${imageHTML}
        </div>

        <div class="result-info">

          <h3>
            ${escapeHTML(
              product.name ||
              "Product"
            )}
          </h3>

          <p>
            ${escapeHTML(
              product.store ||
              "Online retailer"
            )}
          </p>

        </div>

        <div class="result-price">

          <strong>
            $${Number(
              product.price || 0
            ).toFixed(2)}
          </strong>

        </div>

        <button
          class="save-result"
          onclick="removeSaved(${index})"
        >
          Remove
        </button>

      `;

      list.appendChild(card);
    }
  );

  total.textContent =
    totalPrice.toFixed(2);
}


function removeSaved(index) {

  savedProducts.splice(
    index,
    1
  );

  localStorage.setItem(
    "siftSavedProducts",
    JSON.stringify(savedProducts)
  );

  updateSavedCount();

  renderSaved();
}


/* =========================
   IMAGE SEARCH
========================= */

function imageSearch() {

  openModal(`

    <h2>
      Search by image 📷
    </h2>

    <p>
      Image search is coming next.
      You'll be able to upload a product
      photo and SIFT will look for matching
      products.
    </p>

    <div class="modal-buttons">

      <button
        class="primary"
        onclick="closeModal()"
      >
        Got it
      </button>

    </div>

  `);
}


/* =========================
   PRODUCT LINK
========================= */

function pasteLink() {

  openModal(`

    <h2>
      Paste a product link
    </h2>

    <p>
      Paste a product URL below.
    </p>

    <input
      id="productLink"
      type="url"
      placeholder="https://..."
    >

    <div class="modal-buttons">

      <button
        onclick="closeModal()"
      >
        Cancel
      </button>

      <button
        class="primary"
        onclick="useLink()"
      >
        Continue
      </button>

    </div>

  `);
}


function useLink() {

  const input =
    document.getElementById("productLink");

  if (!input) {
    return;
  }

  const link =
    input.value.trim();

  if (!link) {

    input.focus();

    return;
  }

  closeModal();

  openModal(`

    <h2>
      Link received 🔗
    </h2>

    <p>
      Product-link comparison will be connected
      in the next SIFT update.
    </p>

    <div class="modal-buttons">

      <button
        class="primary"
        onclick="closeModal()"
      >
        Done
      </button>

    </div>

  `);
}


/* =========================
   MODAL
========================= */

function openModal(content) {

  const modal =
    document.getElementById("modal");

  const modalContent =
    document.getElementById("modalContent");

  modalContent.innerHTML =
    content;

  modal.classList.add("visible");
}


function closeModal() {

  document
    .getElementById("modal")
    .classList.remove("visible");
}


function closeOutside(event) {

  const modal =
    document.getElementById("modal");

  if (event.target === modal) {

    closeModal();
  }
}


/* =========================
   NAVIGATION
========================= */

function goHome() {

  document
    .getElementById("hero")
    .scrollIntoView({
      behavior: "smooth"
    });
}


function focusSearch() {

  goHome();

  setTimeout(() => {

    document
      .getElementById("searchInput")
      .focus();

  }, 400);
}


function handleEnter(event) {

  if (event.key === "Enter") {

    searchProducts();
  }
}


/* =========================
   SECURITY / HELPERS
========================= */

function escapeHTML(value) {

  if (
    value === null ||
    value === undefined
  ) {

    return "";
  }

  return String(value)

    .replace(/&/g, "&amp;")

    .replace(/</g, "&lt;")

    .replace(/>/g, "&gt;")

    .replace(/"/g, "&quot;")

    .replace(/'/g, "&#039;");
}


function safeJSONString(value) {

  return JSON.stringify(value)
    .replace(/'/g, "&#39;");
}
