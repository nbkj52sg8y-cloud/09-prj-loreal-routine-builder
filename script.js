/* Get references to DOM elements */
const categoryFilter = document.getElementById("categoryFilter");
const productsContainer = document.getElementById("productsContainer");
const chatForm = document.getElementById("chatForm");
const chatWindow = document.getElementById("chatWindow");
const userInput = document.getElementById("userInput");
const generateRoutineButton = document.getElementById("generateRoutine");
const selectedProductsList = document.getElementById("selectedProductsList");
const clearSelectedProductsButton = document.getElementById("clearSelectedProducts");
const selectionStorageStatus = document.getElementById("selectionStorageStatus");
const selectedProducts = new Map();
const chatMessages = [];
let displayedProducts = new Map();
let generatedRoutineProducts = [];
let allProducts;
let selectionStorageReady = false;
const selectedProductsStorageKey = "loreal-routine-selected-products";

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
  if (allProducts) return allProducts;

  const response = await fetch("products.json");
  if (!response.ok) {
    throw new Error(`Could not load products (${response.status}).`);
  }

  const data = await response.json();
  allProducts = data.products;
  return allProducts;
}

/* Restore saved product IDs using the current product data */
async function restoreSelectedProducts() {
  try {
    const savedProductIds = localStorage.getItem(selectedProductsStorageKey);
    if (savedProductIds) {
      const productIds = JSON.parse(savedProductIds);
      if (!Array.isArray(productIds) || !productIds.every(Number.isInteger)) {
        throw new Error("Saved product selections are not a list of IDs.");
      }

      if (productIds.length > 0) {
        const products = await loadProducts();
        productIds.forEach((productId) => {
          const product = products.find((item) => item.id === productId);
          if (product) selectedProducts.set(product.id, product);
        });
      }
    }
  } catch (error) {
    console.error("Could not restore saved product selections:", error);
    selectionStorageStatus.textContent =
      "Saved selections could not be restored. Your browser may not allow local storage.";
  } finally {
    selectionStorageReady = true;
    displaySelectedProducts();
  }
}

/* Save only product IDs so the saved list uses the latest product data */
function saveSelectedProducts() {
  try {
    localStorage.setItem(
      selectedProductsStorageKey,
      JSON.stringify(Array.from(selectedProducts.keys()))
    );
    selectionStorageStatus.textContent = "";
  } catch (error) {
    console.error("Could not save product selections:", error);
    selectionStorageStatus.textContent =
      "Your selections could not be saved and may not remain after a reload.";
  }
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
  clearSelectedProductsButton.disabled =
    !selectionStorageReady || selectedProducts.size === 0;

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

const selectionRestorePromise = restoreSelectedProducts();

/* Keep the selected list and product card in sync */
function setProductSelected(product, isSelected) {
  if (isSelected) {
    selectedProducts.set(product.id, product);
  } else {
    selectedProducts.delete(product.id);
  }

  saveSelectedProducts();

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

/* Remove all selections and save the empty list */
clearSelectedProductsButton.addEventListener("click", () => {
  selectedProducts.clear();
  displayedProducts.forEach((product) => {
    const productCard = productsContainer.querySelector(
      `[data-product-id="${product.id}"]`
    );
    if (productCard) productCard.setAttribute("aria-pressed", "false");
  });
  saveSelectedProducts();
  displaySelectedProducts();
});

/* Keep and display every chat turn for follow-up context */
function addChatMessage(role, content) {
  chatMessages.push({ role, content });

  const message = document.createElement("div");
  message.className = `chat-message chat-${role}`;

  const speaker = document.createElement("strong");
  speaker.className = "chat-speaker";
  speaker.textContent = role === "user" ? "You" : "Routine guide";

  const messageText = document.createElement("p");
  messageText.textContent = content;
  message.append(speaker, messageText);
  chatWindow.appendChild(message);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function getProductTopic(product) {
  if (["cleanser", "skincare", "moisturizer", "suncare"].includes(product.category)) {
    return "skincare";
  }
  if (["haircare", "hair color", "hair styling"].includes(product.category)) {
    return "haircare";
  }
  if (product.category === "makeup") return "makeup";
  if (product.category === "fragrance") return "fragrance";
  if (product.category === "men's grooming") return "grooming";
  return null;
}

function getChatTopic(text) {
  const question = text.toLowerCase();

  if (/\b(routine|selected products?)\b/.test(question)) return "routine";
  if (/\b(skin|skincare|face|cleanser|moisturizer|moisturiser|serum|sunscreen|suncare|spf|retinol|acne)\b/.test(question)) {
    return "skincare";
  }
  if (/\b(hair|scalp|shampoo|conditioner|hair color|haircare|styling)\b/.test(question)) {
    return "haircare";
  }
  if (/\b(makeup|foundation|concealer|mascara|lipstick|cosmetics)\b/.test(question)) {
    return "makeup";
  }
  if (/\b(fragrance|perfume|scent|cologne)\b/.test(question)) return "fragrance";
  if (/\b(grooming|shaving|beard)\b/.test(question)) return "grooming";

  const mentionedProduct = generatedRoutineProducts.find((product) =>
    question.includes(product.name.toLowerCase())
  );
  return mentionedProduct ? getProductTopic(mentionedProduct) : null;
}

function isContextualFollowUp(text) {
  return /^(why|how so|tell me more|can you explain that|what about (it|that|this|them|the first one|the second one)|when should i use (it|that|this)|how often should i use (it|that|this)|is it safe)\??$/i.test(
    text.trim()
  );
}

function getPreviousChatTopic() {
  for (let index = chatMessages.length - 2; index >= 0; index -= 1) {
    const message = chatMessages[index];
    if (message.role !== "user") continue;

    const topic = getChatTopic(message.content);
    if (topic) return topic;
    if (!isContextualFollowUp(message.content)) return null;
  }
  return null;
}

function getLocalChatReply(question) {
  if (/\b(what did i ask|what have we discussed|recap (the )?(chat|conversation))\b/i.test(question)) {
    const earlierQuestions = chatMessages
      .filter((message) => message.role === "user")
      .slice(0, -1)
      .map((message) => message.content);
    return earlierQuestions.length > 0
      ? `Earlier in this conversation, you asked: ${earlierQuestions.join("; ")}`
      : "This is the first question in our conversation.";
  }

  let topic = getChatTopic(question);
  if (!topic && isContextualFollowUp(question)) {
    topic = getPreviousChatTopic();
  }

  if (!topic) {
    return "I can help with your generated routine, skincare, haircare, makeup, fragrance, and grooming. Please ask about one of those topics.";
  }

  if (topic === "routine") {
    if (generatedRoutineProducts.length === 0) {
      return "Generate a routine first, and I can answer questions about its selected products.";
    }

    const productNames = generatedRoutineProducts
      .map((product) => `${product.name} by ${product.brand}`)
      .join(", ");
    return `Your current routine includes: ${productNames}. Ask about a product or a routine step for more details.`;
  }

  const product = generatedRoutineProducts.find(
    (item) => question.toLowerCase().includes(item.name.toLowerCase())
  );
  if (product) {
    return `${product.name} by ${product.brand} is in your generated routine. Product details: ${product.description}`;
  }

  const guidance = {
    skincare:
      "A simple daytime skincare order is cleanser, treatment, moisturizer, then sunscreen. Follow each product label, introduce active ingredients gradually, and stop using a product if it causes irritation.",
    haircare:
      "Follow the directions for each hair product. Use hair color and styling products as labeled, and follow any patch-test instructions before coloring.",
    makeup:
      "Apply makeup after skincare and sunscreen have settled. Remove makeup before bed and clean brushes and applicators regularly.",
    fragrance:
      "Use fragrance as directed on the label. Avoid spraying near your eyes or onto irritated skin, and stop if irritation occurs.",
    grooming:
      "Follow product directions and use clean grooming tools. Avoid applying products to irritated skin, and use sunscreen during the day.",
  }[topic];

  const relatedProducts = generatedRoutineProducts
    .filter((item) => getProductTopic(item) === topic)
    .map((item) => `${item.name} by ${item.brand}`);

  if (relatedProducts.length > 0) {
    return `${guidance} Your generated routine includes: ${relatedProducts.join(", ")}.`;
  }
  return guidance;
}

/* Build and display a routine using only the selected product data */
generateRoutineButton.addEventListener("click", () => {
  generatedRoutineProducts = Array.from(selectedProducts.values());

  if (generatedRoutineProducts.length === 0) {
    addChatMessage("assistant", "Select at least one product to generate a routine.");
    return;
  }

  const productsByCategory = new Map();
  generatedRoutineProducts.forEach((product) => {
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

  const routineMessage = document.createElement("div");
  routineMessage.className = "chat-message chat-assistant chat-routine";
  const speaker = document.createElement("strong");
  speaker.className = "chat-speaker";
  speaker.textContent = "Your product routine";
  routineMessage.appendChild(speaker);

  const routineList = document.createElement("ol");
  const historyLines = ["Your generated routine:"];
  categories.forEach((category) => {
    const step = routineSteps[category] || {
      label: `Use these ${category} products`,
    };
    const listItem = document.createElement("li");
    const stepLabel = document.createElement("strong");
    stepLabel.textContent = `${step.label}: `;
    listItem.appendChild(stepLabel);
    historyLines.push(step.label);

    const productList = document.createElement("ul");
    productsByCategory.get(category).forEach((product) => {
      const productItem = document.createElement("li");
      productItem.textContent =
        `${product.name} by ${product.brand}. ${product.description}`;
      productList.appendChild(productItem);
      historyLines.push(`${product.name} by ${product.brand}: ${product.description}`);
    });
    listItem.appendChild(productList);
    routineList.appendChild(listItem);
  });

  routineMessage.appendChild(routineList);
  chatWindow.appendChild(routineMessage);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  chatMessages.push({ role: "assistant", content: historyLines.join("\n") });
});

/* Filter and display products when category changes */
categoryFilter.addEventListener("change", async (e) => {
  await selectionRestorePromise;
  const products = await loadProducts();
  const selectedCategory = e.target.value;

  /* filter() creates a new array containing only products 
     where the category matches what the user selected */
  const filteredProducts = products.filter(
    (product) => product.category === selectedCategory
  );

  displayProducts(filteredProducts);
});

/* Answer in-scope questions locally and keep the full page-session history */
chatForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const question = userInput.value.trim();
  if (!question) return;

  addChatMessage("user", question);
  addChatMessage("assistant", getLocalChatReply(question));
  chatForm.reset();
});
