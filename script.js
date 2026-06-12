document.addEventListener("DOMContentLoaded", initializeApp);

async function initializeApp() {
  const quoteTextElement = document.getElementById("quoteText");
  const quoteAuthorElement = document.getElementById("quoteAuthor");
  const quoteCategoryElement = document.getElementById("quoteCategory");
  const notificationElement = document.getElementById("notification");
  const newQuoteButton = document.getElementById("newQuoteBtn");
  const copyQuoteButton = document.getElementById("copyQuoteBtn");
  const shareQuoteButton = document.getElementById("shareQuoteBtn");
  const favoriteButton = document.getElementById("favoriteBtn");
  const themeToggleButton = document.getElementById("themeToggle");
  const categoryFilter = document.getElementById("categoryFilter");
  const startAutoButton = document.getElementById("startAutoBtn");
  const stopAutoButton = document.getElementById("stopAutoBtn");
  const viewFavoritesButton = document.getElementById("viewFavoritesBtn");
  const favoritesListElement = document.getElementById("favoritesList");

  let quotes = [];
  const favorites = loadFavorites();
  let currentQuote = null;
  let autoQuoteInterval = null;
  let notificationTimer = null;

  const savedTheme = localStorage.getItem("quote-theme") || "dark";
  applyTheme(savedTheme);

  categoryFilter.value = localStorage.getItem("quote-category") || "all";
  renderFavorites();
  quotes = await loadQuotes();
  displayRandomQuote();

  // Event handlers demonstrate how the UI stays reactive to user actions.
  newQuoteButton.addEventListener("click", displayRandomQuote);
  copyQuoteButton.addEventListener("click", copyQuote);
  shareQuoteButton.addEventListener("click", shareQuote);
  favoriteButton.addEventListener("click", toggleFavorite);
  themeToggleButton.addEventListener("click", toggleTheme);
  categoryFilter.addEventListener("change", handleCategoryChange);
  startAutoButton.addEventListener("click", startAutoQuotes);
  stopAutoButton.addEventListener("click", stopAutoQuotes);
  viewFavoritesButton.addEventListener("click", renderFavorites);

  function getFilteredQuotes() {
    const selectedCategory = categoryFilter.value;
    if (selectedCategory === "all") {
      return quotes;
    }
    return quotes.filter((item) => item.category === selectedCategory);
  }

  function getRandomQuote() {
    const pool = getFilteredQuotes();
    const safePool = pool.length > 0 ? pool : quotes;
    if (safePool.length === 0) {
      return null;
    }
    const randomIndex = Math.floor(Math.random() * safePool.length);
    return safePool[randomIndex];
  }

  function updateQuoteDisplay(quoteObject) {
    if (!quoteObject) {
      quoteTextElement.textContent = "No quotes available.";
      quoteAuthorElement.textContent = "";
      quoteCategoryElement.textContent = "";
      currentQuote = null;
      updateFavoriteButtonState();
      return;
    }

    // innerHTML is used here because the quote display is rendered as a small card-like block.
    quoteTextElement.innerHTML = `"${quoteObject.quote}"`;
    quoteAuthorElement.textContent = `— ${quoteObject.author}`;
    quoteCategoryElement.textContent = quoteObject.category;
    currentQuote = quoteObject;
    updateFavoriteButtonState();
  }

  function animateQuoteChange(nextQuote) {
    const quoteDisplay = document.querySelector(".quote-display");
    quoteDisplay.classList.add("is-fading");

    window.setTimeout(() => {
      updateQuoteDisplay(nextQuote);
      quoteDisplay.classList.remove("is-fading");
    }, 360);
  }

  function displayRandomQuote() {
    const nextQuote = getRandomQuote();
    animateQuoteChange(nextQuote);
  }



  async function loadQuotes() {
    try {
      const quotesUrl = new URL("./quotes.json", window.location.href);
      const response = await fetch(quotesUrl.toString(), { cache: "no-store" });

      if (!response.ok) {
        throw new Error(`Failed to load quotes: ${response.status}`);
      }

      const data = await response.json();
      return Array.isArray(data) ? data : [];
    } catch (error) {
      showNotification("Quotes could not be loaded.");
      return [];
    }
  }

  async function copyQuote() {
    if (!currentQuote) {
      return;
    }

    const textToCopy = `"${currentQuote.quote}" — ${currentQuote.author}`;

    try {
      await navigator.clipboard.writeText(textToCopy);
      showNotification("Quote copied successfully!");
    } catch (error) {
      showNotification("Copy failed. Please try again.");
    }
  }

  function shareQuote() {
    if (!currentQuote) {
      return;
    }

    const tweetText = `"${currentQuote.quote}" — ${currentQuote.author}`;
    const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    window.open(tweetUrl, "_blank", "noopener,noreferrer");
  }

  function showNotification(message) {
    notificationElement.textContent = message;

    if (notificationTimer) {
      window.clearTimeout(notificationTimer);
    }

    notificationTimer = window.setTimeout(() => {
      notificationElement.textContent = "";
    }, 2000);
  }

  function handleCategoryChange() {
    localStorage.setItem("quote-category", categoryFilter.value);
    displayRandomQuote();
  }

  function toggleTheme() {
    const nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(nextTheme);
  }

  function applyTheme(themeName) {
    document.documentElement.dataset.theme = themeName;
    localStorage.setItem("quote-theme", themeName);
    themeToggleButton.textContent = themeName === "light" ? "Dark Theme" : "Light Theme";
  }

  function loadFavorites() {
    try {
      return JSON.parse(localStorage.getItem("quote-favorites")) || [];
    } catch (error) {
      return [];
    }
  }

  function saveFavorites() {
    localStorage.setItem("quote-favorites", JSON.stringify(favorites));
  }

  function isCurrentQuoteFavorite() {
    return favorites.some((item) => item.quote === currentQuote?.quote && item.author === currentQuote?.author);
  }

  function toggleFavorite() {
    if (!currentQuote) {
      return;
    }

    const favoriteIndex = favorites.findIndex((item) => item.quote === currentQuote.quote && item.author === currentQuote.author);

    if (favoriteIndex >= 0) {
      favorites.splice(favoriteIndex, 1);
      showNotification("Favorite removed.");
    } else {
      favorites.unshift(currentQuote);
      showNotification("Saved to favorites!");
    }

    saveFavorites();
    updateFavoriteButtonState();
    renderFavorites();
  }

  function updateFavoriteButtonState() {
    const isFavorite = isCurrentQuoteFavorite();
    favoriteButton.textContent = isFavorite ? "Remove Favorite" : "Save Favorite";
    favoriteButton.setAttribute("aria-pressed", String(isFavorite));
  }

  function renderFavorites() {
    if (favorites.length === 0) {
      favoritesListElement.innerHTML = '<p class="empty-state">No favorites saved yet. Save a quote to build your collection.</p>';
      return;
    }

    favoritesListElement.innerHTML = favorites
      .map((item) => {
        return `
          <article class="favorite-item">
            <strong>${item.quote}</strong>
            <span>— ${item.author}</span>
            <span>${item.category}</span>
          </article>
        `;
      })
      .join("");
  }

  function startAutoQuotes() {
    if (autoQuoteInterval) {
      return;
    }

    autoQuoteInterval = window.setInterval(displayRandomQuote, 5000);
    startAutoButton.disabled = true;
    stopAutoButton.disabled = false;
    showNotification("Auto quotes started.");
  }

  function stopAutoQuotes() {
    if (!autoQuoteInterval) {
      return;
    }

    window.clearInterval(autoQuoteInterval);
    autoQuoteInterval = null;
    startAutoButton.disabled = false;
    stopAutoButton.disabled = true;
    showNotification("Auto quotes stopped.");
  }
}
