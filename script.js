/* Get references to DOM elements */
const categoryFilter = document.getElementById("categoryFilter");
const productsContainer = document.getElementById("productsContainer");
const chatForm = document.getElementById("chatForm");
const chatWindow = document.getElementById("chatWindow");
const generateRoutineButton = document.getElementById("generateRoutine");
const selectedProductsList = document.getElementById("selectedProductsList");
const selectedProducts = new Map();
let displayedProducts = new Map();

/* Put selected products into a simple routine order without using an API */
const routineSteps = {
  cleanser: { order: 1, label: "Cleanse" },
  skincare: { order: 2, label: "Apply skincare treatment" },
  moisturizer: { order: 3, label: "Moisturize" },
  suncare: { order: 4, label: "Apply sun protection" },
  haircare: { order: 5, label: "Care for your hair" },
  "hair color": { order: 6, label: "Color your hair" },
  "hair styling": { order: 7, label: "Style your hair" },
  makeup: { order: 8, label: "Apply makeup" },
  "men's grooming": { order: 9, label: "Groom" },
  fragrance: { order: 10, label: "Finish with fragrance" },
};

/* Show initial placeholder until user selects a category */
productsContainer.innerHTML = `
  <div class="placeholder-message">
    Select a category to view products
  </div>
`;

/* Load product data from JSON file */
async function loadProducts() {
  const response = await fetch("products.json");
  const data = await response.json();
  return data.products;
}

/* Create HTML for displaying product cards */
function displayProducts(products) {
  displayedProducts = new Map(products.map((product) => [product.id, product]));
  productsContainer.innerHTML = products
    .map(
      (product) => {
        const isSelected = selectedProducts.has(product.id);
        return `
    <div class="product-item">
      <button type="button" class="product-card" data-product-id="${product.id}" aria-pressed="${isSelected}">
        <img src="${product.image}" alt="${product.name}">
        <span class="product-info">
          <span class="product-name">${product.name}</span>
          <span class="product-brand">${product.brand}</span>
        </span>
      </button>
      <p class="product-description">${product.description}</p>
    </div>
  `;
      }
    )
    .join("");
}

/* Show the products the user has selected */
function displaySelectedProducts() {
  selectedProductsList.innerHTML = "";

  if (selectedProducts.size === 0) {
    selectedProductsList.textContent = "No products selected yet.";
    return;
  }

  selectedProducts.forEach((product) => {
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "selected-product";
    removeButton.dataset.productId = product.id;
    removeButton.setAttribute("aria-label", `Remove ${product.name}`);

    const productName = document.createElement("span");
    productName.textContent = product.name;
    removeButton.appendChild(productName);

    const removeIcon = document.createElement("span");
    removeIcon.className = "remove-icon";
    removeIcon.setAttribute("aria-hidden", "true");
    removeIcon.textContent = "×";
    removeButton.appendChild(removeIcon);

    selectedProductsList.appendChild(removeButton);
  });
}

displaySelectedProducts();

/* Keep the selected list and product card in sync */
function setProductSelected(product, isSelected) {
  if (isSelected) {
    selectedProducts.set(product.id, product);
  } else {
    selectedProducts.delete(product.id);
  }

  const productCard = productsContainer.querySelector(
    `[data-product-id="${product.id}"]`
  );
  if (productCard) {
    productCard.setAttribute("aria-pressed", isSelected);
  }

  displaySelectedProducts();
}

/* Toggle a product when its card is clicked */
productsContainer.addEventListener("click", (e) => {
  const productCard = e.target.closest(".product-card");
  if (!productCard) return;

  const product = displayedProducts.get(Number(productCard.dataset.productId));
  if (!product) return;

  setProductSelected(product, !selectedProducts.has(product.id));
});

/* Remove a product when its selected-item button is clicked */
selectedProductsList.addEventListener("click", (e) => {
  const removeButton = e.target.closest(".selected-product");
  if (!removeButton) return;

  const product = selectedProducts.get(Number(removeButton.dataset.productId));
  if (!product) return;

  setProductSelected(product, false);
});

/* Build and display a routine using only the selected product data */
generateRoutineButton.addEventListener("click", () => {
  chatWindow.replaceChildren();

  const products = Array.from(selectedProducts.values()).sort((first, second) => {
    const firstOrder = routineSteps[first.category]?.order ?? 11;
    const secondOrder = routineSteps[second.category]?.order ?? 11;
    return firstOrder - secondOrder;
  });

  if (products.length === 0) {
    chatWindow.textContent = "Select at least one product to generate a routine.";
    return;
  }

  const heading = document.createElement("h3");
  heading.textContent = "Your product routine";
  chatWindow.appendChild(heading);

  const productsByCategory = new Map();
  products.forEach((product) => {
    if (!productsByCategory.has(product.category)) {
      productsByCategory.set(product.category, []);
    }
    productsByCategory.get(product.category).push(product);
  });

  const categories = Array.from(productsByCategory.keys()).sort((first, second) => {
    const firstOrder = routineSteps[first]?.order ?? 11;
    const secondOrder = routineSteps[second]?.order ?? 11;
    return firstOrder - secondOrder;
  });
  const routineList = document.createElement("ol");

  categories.forEach((category) => {
    const step = routineSteps[category] || {
      label: `Use these ${category} products`,
    };
    const listItem = document.createElement("li");
    const stepLabel = document.createElement("strong");
    stepLabel.textContent = `${step.label}: `;
    listItem.appendChild(stepLabel);

    const productList = document.createElement("ul");
    productsByCategory.get(category).forEach((product) => {
      const productItem = document.createElement("li");
      productItem.textContent =
        `${product.name} by ${product.brand}. ${product.description}`;
      productList.appendChild(productItem);
    });
    listItem.appendChild(productList);
    routineList.appendChild(listItem);
  });

  chatWindow.appendChild(routineList);
});

/* Filter and display products when category changes */
categoryFilter.addEventListener("change", async (e) => {
  const products = await loadProducts();
  const selectedCategory = e.target.value;

  /* filter() creates a new array containing only products 
     where the category matches what the user selected */
  const filteredProducts = products.filter(
    (product) => product.category === selectedCategory
  );

  displayProducts(filteredProducts);
});

/* Chat form submission handler - placeholder for OpenAI integration */
chatForm.addEventListener("submit", (e) => {
  e.preventDefault();

  chatWindow.innerHTML = "Connect to the OpenAI API for a response!";
});
