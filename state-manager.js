// Check visit count
stateManager.getState('visitCount')

// See all saved data
stateManager.state

// Clear all data
stateManager.clearAllData()

// =====================================================
// WEBSITE STATE MANAGER - COMPLETE MEMORY PERSISTENCE
// =====================================================

class WebsiteStateManager {
  constructor () {
    this.storageKey = 'akbarputramusic_state'
    this.state = this.loadState()
  }

  // Load saved state from browser
  loadState () {
    try {
      const saved = localStorage.getItem(this.storageKey)
      if (saved) {
        return JSON.parse(saved)
      }
    } catch (error) {
      console.error('Error loading state:', error)
    }

    // Default state
    return {
      lastPage: null,
      lastAudio: {
        url: null,
        currentTime: 0,
        volume: 1,
        muted: false,
        playing: false
      },
      lastRadio: null,
      scrollPosition: 0,
      visitCount: 0,
      lastVisit: null,
      preferences: {
        theme: 'dark',
        autoplay: true
      }
    }
  }

  // Save state to browser
  saveState () {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.state))
      return true
    } catch (error) {
      console.error('Error saving state:', error)
      return false
    }
  }

  // Update and save specific state
  updateState (key, value) {
    this.state[key] = value
    this.saveState()
  }

  // Get state value
  getState (key) {
    return this.state[key]
  }

  // Track page visit
  trackVisit (pageName) {
    this.state.lastPage = pageName
    this.state.visitCount++
    this.state.lastVisit = new Date().toISOString()
    this.saveState()
  }

  // Save audio state
  saveAudioState (audioElement, sourceUrl) {
    this.state.lastAudio = {
      url: sourceUrl,
      currentTime: audioElement.currentTime,
      volume: audioElement.volume,
      muted: audioElement.muted,
      playing: !audioElement.paused
    }
    this.saveState()
  }

  // Restore audio state
  restoreAudioState (audioElement) {
    const audioState = this.state.lastAudio

    if (audioState.url && audioElement.src === audioState.url) {
      audioElement.currentTime = audioState.currentTime || 0
      audioElement.volume = audioState.volume || 1
      audioElement.muted = audioState.muted || false

      if (audioState.playing && this.state.preferences.autoplay) {
        audioElement.play().catch(e => console.log('Autoplay prevented'))
      }
    }
  }

  // Save scroll position
  saveScrollPosition () {
    this.state.scrollPosition = window.scrollY
    this.saveState()
  }

  // Restore scroll position
  restoreScrollPosition () {
    if (this.state.scrollPosition) {
      window.scrollTo(0, this.state.scrollPosition)
    }
  }

  // Clear all saved data
  clearAllData () {
    localStorage.removeItem(this.storageKey)
    this.state = this.loadState()
  }
}

// =====================================================
// INITIALIZE STATE MANAGER
// =====================================================

const stateManager = new WebsiteStateManager()

// =====================================================
// AUTO-SAVE AUDIO PLAYER STATE
// =====================================================

function initAudioStateTracking () {
  const audio = document.getElementById('audioElement')

  if (!audio) return

  const audioSource = audio.querySelector('source')
  const audioUrl = audioSource ? audioSource.src : ''

  // Restore previous state on load
  stateManager.restoreAudioState(audio)

  // Save state periodically while playing
  let saveInterval

  audio.addEventListener('play', () => {
    saveInterval = setInterval(() => {
      stateManager.saveAudioState(audio, audioUrl)
    }, 2000) // Save every 2 seconds
  })

  audio.addEventListener('pause', () => {
    clearInterval(saveInterval)
    stateManager.saveAudioState(audio, audioUrl)
  })

  audio.addEventListener('timeupdate', () => {
    // Save every 5 seconds during playback
    if (Math.floor(audio.currentTime) % 5 === 0) {
      stateManager.saveAudioState(audio, audioUrl)
    }
  })

  audio.addEventListener('volumechange', () => {
    stateManager.saveAudioState(audio, audioUrl)
  })

  // Save before page unload
  window.addEventListener('beforeunload', () => {
    stateManager.saveAudioState(audio, audioUrl)
  })
}

// =====================================================
// TRACK PAGE NAVIGATION
// =====================================================

function initPageTracking () {
  // Track current page
  const currentPage = window.location.pathname
  stateManager.trackVisit(currentPage)

  // Track navigation buttons
  const navButtons = document.querySelectorAll('.nav-btn')

  navButtons.forEach(button => {
    button.addEventListener('click', e => {
      const buttonText = button.textContent.trim()
      stateManager.updateState('lastPage', buttonText)
    })
  })
}

// =====================================================
// TRACK SCROLL POSITION
// =====================================================

function initScrollTracking () {
  let scrollTimeout

  window.addEventListener('scroll', () => {
    clearTimeout(scrollTimeout)
    scrollTimeout = setTimeout(() => {
      stateManager.saveScrollPosition()
    }, 150)
  })

  // Restore scroll position after page load
  window.addEventListener('load', () => {
    setTimeout(() => {
      stateManager.restoreScrollPosition()
    }, 100)
  })
}

// =====================================================
// WELCOME BACK MESSAGE
// =====================================================

function showWelcomeMessage () {
  const visitCount = stateManager.getState('visitCount')
  const lastVisit = stateManager.getState('lastVisit')
  const lastAudio = stateManager.getState('lastAudio')

  if (visitCount > 1 && lastVisit) {
    console.log(`Welcome back! Visit #${visitCount}`)
    console.log(`Last visit: ${new Date(lastVisit).toLocaleString()}`)

    if (lastAudio.url) {
      console.log(`Resuming from: ${Math.floor(lastAudio.currentTime)}s`)
    }
  }
}

// =====================================================
// CACHE MANAGEMENT
// =====================================================

function setupCaching () {
  // Service Worker for offline caching (optional)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(err => {
      console.log('Service Worker registration failed:', err)
    })
  }

  // Preload audio for faster playback
  const audio = document.getElementById('audioElement')
  if (audio) {
    audio.preload = 'metadata'
  }
}

// =====================================================
// INITIALIZE EVERYTHING
// =====================================================

document.addEventListener('DOMContentLoaded', () => {
  console.log('🎵 Initializing Website State Manager...')

  initAudioStateTracking()
  initPageTracking()
  initScrollTracking()
  showWelcomeMessage()
  setupCaching()

  console.log('✅ State Manager Ready')
})

// =====================================================
// EXPORT FOR GLOBAL ACCESS (Optional)
// =====================================================

window.stateManager = stateManager

// Example usage in console:
// stateManager.getState('visitCount')
// stateManager.clearAllData()
// stateManager.state

/* ===============================
   GLOBAL PLAYER STATE MANAGER
   =============================== */

const APP_STATE_KEY = 'akbarputramusic_state_v1'

const defaultState = {
  lastUrl: null,
  currentTime: 0,
  volume: 1,
  isPlaying: false,
  lastVisited: window.location.pathname,
  updatedAt: Date.now()
}

function loadState () {
  try {
    return {
      ...defaultState,
      ...JSON.parse(localStorage.getItem(APP_STATE_KEY))
    }
  } catch {
    return defaultState
  }
}

function saveState (partial) {
  const state = {
    ...loadState(),
    ...partial,
    updatedAt: Date.now()
  }
  localStorage.setItem(APP_STATE_KEY, JSON.stringify(state))
}

function clearState () {
  localStorage.removeItem(APP_STATE_KEY)
}

// Expose functions globally
window.appStateManager = {
  loadState,
  saveState,
  clearState
}

// =====================================================

// END OF STATE MANAGER FILE
// =====================================================

// =====================================================
// USAGE EXAMPLES
// =====================================================
// Load current state
// const currentState = appStateManager.loadState();
// Save new state
// appStateManager.saveState({ lastUrl: 'https://example.com/song.mp3', isPlaying: true });
// Clear all saved state
// appStateManager.clearState();
// =====================================================
const audio = document.querySelector('audio')
const state = loadState()

/* --- RESTORE --- */
if (state.lastUrl && audio.src !== state.lastUrl) {
  audio.src = state.lastUrl
}

audio.volume = state.volume ?? 1

audio.addEventListener('loadedmetadata', () => {
  if (state.currentTime && state.currentTime < audio.duration) {
    audio.currentTime = state.currentTime
  }
})

/* --- SAVE STATE --- */
audio.addEventListener('timeupdate', () => {
  saveState({
    currentTime: audio.currentTime,
    isPlaying: !audio.paused
  })
})

audio.addEventListener('play', () => {
  saveState({
    lastUrl: audio.src,
    isPlaying: true
  })
})

audio.addEventListener('pause', () => {
  saveState({ isPlaying: false })
})

audio.addEventListener('volumechange', () => {
  saveState({ volume: audio.volume })
})

/* --- AUTOPLAY SAFE RESTORE --- */
window.addEventListener(
  'click',
  () => {
    const restored = loadState()
    if (restored.isPlaying && audio.paused) {
      audio.play().catch(() => {})
    }
  },
  { once: true }
)
// =====================================================
// END OF FILE
// =====================================================
let db

const request = indexedDB.open('AkbarPutraMusicDB', 1)

request.onupgradeneeded = e => {
  db = e.target.result
  db.createObjectStore('history', { keyPath: 'id', autoIncrement: true })
}

request.onsuccess = e => {
  db = e.target.result
}

function saveHistory (track) {
  const tx = db.transaction('history', 'readwrite')
  tx.objectStore('history').add({
    ...track,
    playedAt: Date.now()
  })
}
function getHistory (callback) {
  const tx = db.transaction('history', 'readonly')
  const store = tx.objectStore('history')
  const request = store.getAll()
  request.onsuccess = e => {
    callback(e.target.result)
  }
}
function clearHistory () {
  const tx = db.transaction('history', 'readwrite')
  tx.objectStore('history').clear()
}
// =====================================================
// END OF INDEXEDDB HISTORY MANAGEMENT
// =====================================================
const CACHE_NAME = 'akbarputramusic-v1'

self.addEventListener('install', e => {
  e.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(cache => cache.addAll(['/', '/style.css', '/radio1.html']))
  )
})

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request))
  )
})
self.addEventListener('activate', e => {
  const cacheWhitelist = [CACHE_NAME]
  e.waitUntil(
    caches.keys().then(cacheNames =>
      Promise.all(
        cacheNames.map(cacheName => {
          if (!cacheWhitelist.includes(cacheName)) {
            return caches.delete(cacheName)
          }
        })
      )
    )
  )
})
// =====================================================
// END OF SERVICE WORKER FILE
// =====================================================
