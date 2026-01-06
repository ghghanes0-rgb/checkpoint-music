// =======================
// Deezer Music App JS
// =======================

// State
let currentSearchType = "track"
const favorites = JSON.parse(localStorage.getItem("favorites")) || []
let showingFavorites = false

// DOM Elements
const searchInput = document.getElementById("searchInput")
const searchTabs = document.querySelectorAll(".search-tab")
const resultsSection = document.getElementById("resultsSection")
const resultsGrid = document.getElementById("resultsGrid")
const resultsTitle = document.getElementById("resultsTitle")
const resultsCount = document.getElementById("resultsCount")
const loading = document.getElementById("loading")
const errorMessage = document.getElementById("errorMessage")
const errorDismiss = document.getElementById("errorDismiss")
const errorDescription = document.getElementById("errorDescription")
const themeToggle = document.getElementById("themeToggle")
const favoritesBtn = document.getElementById("favoritesBtn")
const favoritesSection = document.getElementById("favoritesSection")
const favoritesGrid = document.getElementById("favoritesGrid")
const closeFavorites = document.getElementById("closeFavorites")
const favoritesCount = document.querySelector(".favorites-count")
const audioPlayer = document.getElementById("audioPlayer")
const audioElement = document.getElementById("audioElement")
const playPauseBtn = document.getElementById("playPauseBtn")
const closePlayer = document.getElementById("closePlayer")
const playerCover = document.getElementById("playerCover")
const playerTitle = document.getElementById("playerTitle")
const playerArtist = document.getElementById("playerArtist")
const currentTime = document.getElementById("currentTime")
const duration = document.getElementById("duration")
const progressFill = document.getElementById("progressFill")
const progressBar = document.querySelector(".progress-bar")

// =======================
// Initialize App
// =======================
initializeApp()

function initializeApp() {
    loadTheme()
    updateFavoritesCount()
    attachEventListeners()
}

// =======================
// Event Listeners
// =======================
function attachEventListeners() {
    searchInput.addEventListener("input", debounce(handleSearch, 500))

    searchTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            searchTabs.forEach((t) => t.classList.remove("active"))
            tab.classList.add("active")
            currentSearchType = tab.dataset.type
            searchInput.placeholder = `Search for ${currentSearchType}s...`
            if (searchInput.value.trim()) handleSearch()
        })
    })

    themeToggle.addEventListener("click", toggleTheme)
    favoritesBtn.addEventListener("click", showFavorites)
    closeFavorites.addEventListener("click", hideFavorites)

    playPauseBtn.addEventListener("click", togglePlayPause)
    closePlayer.addEventListener("click", closeAudioPlayer)
    audioElement.addEventListener("timeupdate", updateProgress)
    audioElement.addEventListener("ended", handleAudioEnded)
    progressBar.addEventListener("click", seekAudio)

    errorDismiss.addEventListener("click", hideError)
}

// =======================
// Theme
// =======================
function loadTheme() {
    const theme = localStorage.getItem("theme") || "dark"
    document.documentElement.setAttribute("data-theme", theme)
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute("data-theme")
    const newTheme = currentTheme === "dark" ? "light" : "dark"
    document.documentElement.setAttribute("data-theme", newTheme)
    localStorage.setItem("theme", newTheme)
}

// =======================
// Search
// =======================
function handleSearch() {
    const query = searchInput.value.trim()
    if (!query) {
        hideResults()
        return
    }

    showLoading()
    hideError()

    searchDeezerJSONP(query, currentSearchType, (data) => {
        hideLoading()
        displayResults(data)
    })
}

// JSONP Deezer Search
function searchDeezerJSONP(query, type, callback) {
    const script = document.createElement("script")
    const callbackName = "deezerCallback_" + Math.floor(Math.random() * 100000)

    window[callbackName] = function (data) {
        callback(data.data || [])
        delete window[callbackName]
        script.remove()
    }

    script.src = `https://api.deezer.com/search/${type}?q=${encodeURIComponent(query)}&limit=24&output=jsonp&callback=${callbackName}`
    document.body.appendChild(script)
}

// =======================
// Display Results
// =======================
function displayResults(data) {
    resultsGrid.innerHTML = ""

    if (!data || data.length === 0) {
        const messages = {
            track: "No results found. Try searching for another track.",
            artist: "No results found. Try searching for another artist.",
            album: "No results found. Try searching for another album.",
        }
        showError(messages[currentSearchType] || "No results found.")
        hideResults()
        return
    }

    resultsTitle.textContent = `${currentSearchType.charAt(0).toUpperCase() + currentSearchType.slice(1)} Results`
    resultsCount.textContent = `${data.length} results`

    data.forEach((item) => {
        const card = createCard(item)
        resultsGrid.appendChild(card)
    })

    showResults()
}

// =======================
// Create Card
// =======================
function createCard(item) {
    const card = document.createElement("div")
    card.className = "card"

    const imageUrl = item.album?.cover_medium || item.picture_medium || "/diverse-group-making-music.png"
    const title = item.title || item.name || "Unknown"
    const subtitle = currentSearchType === "artist" ? `${item.nb_album || 0} albums` : item.artist?.name || "Unknown Artist"
    const isFavorite = favorites.some(fav => fav.id === item.id && fav.type === currentSearchType)

    card.innerHTML = `
      <div class="card-image-wrapper">
        <img class="card-image" src="${imageUrl}" alt="${title}" loading="lazy">
        <button class="favorite-btn ${isFavorite ? "active" : ""}" aria-label="Add to favorites">❤️</button>
        ${item.preview ? `<div class="play-overlay"><button class="play-btn" aria-label="Play preview">▶️</button></div>` : ""}
      </div>
      <div class="card-content">
        <h4 class="card-title">${title}</h4>
        <p class="card-subtitle">${subtitle}</p>
      </div>
    `

    // Favorite toggle
    const favoriteBtn = card.querySelector(".favorite-btn")
    favoriteBtn.addEventListener("click", e => {
        e.stopPropagation()
        toggleFavorite(item, favoriteBtn)
    })

    // Play preview
    if (item.preview) {
        const playBtn = card.querySelector(".play-btn")
        playBtn.addEventListener("click", e => {
            e.stopPropagation()
            playAudio(item)
        })
    }

    return card
}

// =======================
// Favorites
// =======================
function toggleFavorite(item, button) {
    const index = favorites.findIndex(fav => fav.id === item.id && fav.type === currentSearchType)
    if (index > -1) {
        favorites.splice(index, 1)
        button.classList.remove("active")
    } else {
        favorites.push({ ...item, type: currentSearchType })
        button.classList.add("active")
    }
    saveFavorites()
    updateFavoritesCount()
    if (showingFavorites) displayFavorites()
}

function saveFavorites() {
    localStorage.setItem("favorites", JSON.stringify(favorites))
}

function updateFavoritesCount() {
    favoritesCount.textContent = favorites.length
}

function showFavorites() {
    showingFavorites = true
    resultsSection.classList.add("hidden")
    favoritesSection.classList.remove("hidden")
    displayFavorites()
}

function hideFavorites() {
    showingFavorites = false
    favoritesSection.classList.add("hidden")
    if (resultsGrid.children.length > 0) resultsSection.classList.remove("hidden")
}

function displayFavorites() {
    favoritesGrid.innerHTML = ""
    if (favorites.length === 0) {
        favoritesGrid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:3rem 0;color:var(--secondary);"><p>No favorites yet</p></div>`
        return
    }

    favorites.forEach(item => {
        const originalType = currentSearchType
        currentSearchType = item.type
        const card = createCard(item)
        favoritesGrid.appendChild(card)
        currentSearchType = originalType
    })
}

// =======================
// Audio Player
// =======================
function playAudio(item) {
    if (!item.preview) return
    playerTitle.textContent = item.title || item.name || "Unknown"
    playerArtist.textContent = item.artist?.name || "Unknown Artist"
    playerCover.src = item.album?.cover_medium || item.picture_medium || "/diverse-group-making-music.png"

    audioElement.src = item.preview
    audioElement.play()
    audioPlayer.classList.remove("hidden")
    audioPlayer.classList.add("playing")
}

function togglePlayPause() {
    if (audioElement.paused) {
        audioElement.play()
        audioPlayer.classList.add("playing")
    } else {
        audioElement.pause()
        audioPlayer.classList.remove("playing")
    }
}

function closeAudioPlayer() {
    audioElement.pause()
    audioElement.currentTime = 0
    audioPlayer.classList.add("hidden")
    audioPlayer.classList.remove("playing")
}

function updateProgress() {
    const percent = (audioElement.currentTime / audioElement.duration) * 100
    progressFill.style.width = `${percent}%`
    currentTime.textContent = formatTime(audioElement.currentTime)
    duration.textContent = formatTime(audioElement.duration || 30)
}

function seekAudio(e) {
    const rect = progressBar.getBoundingClientRect()
    const percent = (e.clientX - rect.left) / rect.width
    audioElement.currentTime = percent * audioElement.duration
}

function handleAudioEnded() {
    audioPlayer.classList.remove("playing")
    progressFill.style.width = "0%"
    currentTime.textContent = "0:00"
}

function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00"
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, "0")}`
}

// =======================
// UI Helpers
// =======================
function showLoading() { loading.classList.remove("hidden") }
function hideLoading() { loading.classList.add("hidden") }
function showResults() { resultsSection.classList.remove("hidden"); favoritesSection.classList.add("hidden"); showingFavorites=false }
function hideResults() { resultsSection.classList.add("hidden") }
function showError(message) { errorDescription.textContent = message; errorMessage.classList.remove("hidden"); errorMessage.classList.add("show") }
function hideError() { errorMessage.classList.remove("show"); setTimeout(()=>{errorMessage.classList.add("hidden")},300) }

// =======================
// Utility
// =======================
function debounce(func, wait) {
    let timeout
    return function(...args) {
        clearTimeout(timeout)
        timeout = setTimeout(()=>func.apply(this,args), wait)
    }
}
