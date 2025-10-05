'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  pb,
  getCurrentUser,
  isAuthenticated,
  login,
  register,
  logout,
  loadExistingWords,
  generateRandomWord,
  type WordEvent,
} from '@/lib/pocketbase'

// Client-side only component to avoid hydration issues
const ClientOnly = ({ children }: { children: React.ReactNode }) => {
  const [hasMounted, setHasMounted] = useState(false)

  useEffect(() => {
    setHasMounted(true)
  }, [])

  if (!hasMounted) {
    return null
  }

  return <>{children}</>
}

function HomeContent() {
  // Authentication state
  const [user, setUser] = useState(getCurrentUser())
  const [isLoggedIn, setIsLoggedIn] = useState(isAuthenticated())
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Word generation state
  const [generatedWords, setGeneratedWords] = useState<WordEvent[]>([])
  const [currentWord, setCurrentWord] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isLoadingWords, setIsLoadingWords] = useState(true)
  

  // Connection status - client-side only
  const [isConnected, setIsConnected] = useState(false)

  // Check connection status on mount
  useEffect(() => {
    const checkConnection = async () => {
      try {
        // Try to ping the PocketBase server
        await pb.health.check()
        setIsConnected(true)
        console.log('✅ PocketBase connection successful')
      } catch (error) {
        setIsConnected(false)
        console.log('❌ PocketBase connection failed:', error)
      }
    }
    
    checkConnection()
  }, [])

  // Update auth state when PocketBase auth changes
  useEffect(() => {
    console.log('🔐 Setting up auth state listener...')
    const unsubscribe = pb.authStore.onChange(() => {
      const currentUser = getCurrentUser()
      const authenticated = isAuthenticated()
      console.log('🔐 Auth state changed:', { currentUser, authenticated })
      setUser(currentUser)
      setIsLoggedIn(authenticated)
    })

    return () => {
      console.log('🔐 Cleaning up auth state listener')
      unsubscribe()
    }
  }, [])

  // Handle auth changes and subscriptions
  useEffect(() => {
      // Subscribe to real-time events
        try {
          (async () => {
            await loadExistingWordsData()
            setIsLoadingWords(false)
            await pb.collection('word_generator').subscribe('*', function (e) {
            
            if (e.action === 'create' && e.record) {
              const wordEvent: WordEvent = {
                id: e.record.id,
                word: e.record.word,
                user: e.record.user,
                timestamp: new Date().toLocaleTimeString(),
                created: e.record.created,
              }
              console.log('📝 Adding new word to list:', wordEvent)
              setGeneratedWords((prev) => [wordEvent, ...prev.slice(0, 19)])
            }
        }, { /* other options like: filter, expand, custom headers, etc. */ })
      })()
        console.log('✅ Subscription established:');

          // console.log('✅ Subscription established:', subscription)
          // setWordSubscription(subscription)
        } catch (error) {
          console.error('❌ Subscription failed:', error)
        }
      
    // Cleanup on unmount
    return () => {
      console.log('🧹 Component unmounting, cleaning up subscriptions...');

      (async () => {
        await pb.collection('word_generator').unsubscribe('*'); // remove all '*' topic subscriptions
      })();
    }
  }, [isLoggedIn])


  const loadExistingWordsData = async () => {
    setIsLoadingWords(true)
    try {
      const words = await loadExistingWords()
      setGeneratedWords(words)
    } catch (error) {
      console.warn('Could not load existing words (collection may not exist):', error)
      setGeneratedWords([])
    } finally {
      setIsLoadingWords(false)
    }
  }

  const handleLogin = async () => {
    if (!email || !password) {
      setMessage('Please fill in all fields')
      return
    }

    setIsLoading(true)
    setMessage('')

    const result = await login(email, password)

    if (result.success) {
      setMessage('Login successful!')
      setEmail('')
      setPassword('')
      setIsLoadingWords(true)
    } else {
      setMessage(`Login failed: ${result.error}`)
    }

    setIsLoading(false)
  }

  const handleRegister = async () => {
    if (!email || !password || !passwordConfirm) {
      setMessage('Please fill in all fields')
      return
    }

    if (password !== passwordConfirm) {
      setMessage('Passwords do not match')
      return
    }

    setIsLoading(true)
    setMessage('')

    const result = await register(email, password, passwordConfirm)

    if (result.success) {
      setMessage('Registration successful! Please login.')
      setIsRegistering(false)
      setEmail('')
      setPassword('')
      setPasswordConfirm('')
    } else {
      setMessage(`Registration failed: ${result.error}`)
    }

    setIsLoading(false)
  }

  const handleLogout = async() => {
    await pb.collection('word_generator').unsubscribe('*'); // remove all '*' topic subscriptions
    logout()
    setMessage('Logged out successfully')
    setGeneratedWords([])
  }

  const handleGenerateWord = async () => {
    console.log('🎲 handleGenerateWord called', { isLoggedIn, isGenerating, user: user?.email })
    
    if (!isLoggedIn || isGenerating) {
      console.log('❌ Word generation skipped - not logged in or already generating')
      return
    }

    setIsGenerating(true)
    console.log('🔄 Starting word generation...')

    const randomWord = await generateRandomWord(user?.email || 'Anonymous')
    console.log('📝 Generated word result:', randomWord)
    
    if (randomWord) {
      setCurrentWord(randomWord.word)
      console.log('✅ Current word set to:', randomWord.word)
      
      // The word will be added via real-time subscription
      console.log('✅ Word generated, will be added via real-time subscription')
    } else {
      console.log('❌ No word was generated')
    }

    setIsGenerating(false)
    console.log('✅ Word generation completed')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      {/* Header */}
      <div className="text-center mb-8 col-span-full">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Next.js + PocketBase Demo
        </h1>
        <p className="text-lg text-gray-600">
          Showcasing PocketBase integration with Next.js and Tailwind CSS
        </p>
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Connection Status */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Connection Status</h2>
              <div className="flex items-center gap-3">
                <div
                  className={`w-3 h-3 rounded-full ${
                    isConnected ? 'bg-green-500' : 'bg-red-500'
                  }`}
                ></div>
                <span className="text-gray-700">
                  {isConnected ? 'Connected to PocketBase' : 'Not connected to PocketBase'}
                </span>
              </div>
              {isLoggedIn && user && (
                <div className="mt-3 p-3 bg-green-50 rounded-md">
                  <p className="text-sm text-green-800">
                    <strong>Logged in as:</strong> {user.email}
                  </p>
                  <p className="text-xs text-green-600">
                    <strong>User ID:</strong> {user.id}
                  </p>
                </div>
              )}
            </div>

            {/* Authentication Section */}
            {!isLoggedIn && (
              <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">
                  {isRegistering ? 'Register' : 'Login'}
                </h2>

                  <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (isRegistering) {
                      handleRegister()
                    } else {
                      handleLogin()
                    }
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      id="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter your email"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter your password"
                      required
                    />
                  </div>

                  {isRegistering && (
                    <div>
                      <label
                        htmlFor="passwordConfirm"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        id="passwordConfirm"
                        value={passwordConfirm}
                        onChange={(e) => setPasswordConfirm(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Confirm your password"
                        required
                      />
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? 'Loading...' : isRegistering ? 'Register' : 'Login'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsRegistering(!isRegistering)
                        setMessage('')
                      }}
                      className="px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                      {isRegistering ? 'Switch to Login' : 'Switch to Register'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* User Section (when logged in) */}
            {isLoggedIn && (
              <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">User Dashboard</h2>

                {/* User Info */}
                <div className="bg-green-50 rounded-lg p-4 mb-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white font-bold">
                      {user?.email?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">{user?.email}</h3>
                      <p className="text-sm text-gray-600">User ID: {user?.id}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-green-700">Connected to PocketBase</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <button
                    onClick={handleLogout}
                    className="bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                  >
                    Logout
                  </button>
                </div>
              </div>
            )}

            {/* Message Display */}
            {message && (
              <div className="bg-white rounded-lg shadow-md p-4 mb-8">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <p className="text-gray-700">{message}</p>
                </div>
              </div>
            )}

        </div>

          {/* Right Sidebar - Real-time Events & Word Generator */}
          <div className="lg:col-span-1">
            {isLoggedIn && (
              <div className="space-y-6 sticky top-8">
                {/* Word Generator Section */}
                <div className="bg-white rounded-lg shadow-md p-6 flex flex-col h-full">
                  <h2 className="text-xl font-semibold text-gray-800 mb-4">Word Generator</h2>
                  <p className="text-sm text-gray-600 mb-4">
                    Generate words that appear in real-time for all users!
                  </p>

                  <button
                    onClick={handleGenerateWord}
                    disabled={isGenerating}
                    className="w-full bg-purple-600 text-white py-3 px-4 rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed font-medium mb-4"
                  >
                    {isGenerating ? 'Generating...' : '🎲 Generate Word'}
                  </button>
                  
                  {/* Debug button to test subscription */}
                  <button
                    onClick={() => {
                      console.log('🧪 Testing subscription status:', { isLoggedIn })
                      console.log('🧪 Current words:', generatedWords)
                      console.log('🧪 PocketBase connection:', pb.baseUrl)
                      console.log('🧪 Auth state:', pb.authStore.isValid, pb.authStore.model)
                      console.log('🧪 Auth token:', pb.authStore.token)
                      console.log('🧪 Auth record:', pb.authStore.record)
                    }}
                    className="w-full bg-gray-500 text-white py-2 px-4 rounded-md hover:bg-gray-600 transition-colors mb-4"
                  >
                    🧪 Debug Subscription
                  </button>

                  {currentWord && (
                    <div className="bg-purple-100 text-purple-800 px-4 py-3 rounded-md font-medium text-center">
                      Current: {currentWord}
                    </div>
                  )}

                  {/* Recent Words */}
                  <div className="mt-6 flex-1 flex flex-col">
                    <h3 className="font-semibold text-gray-800 mb-4 text-base border-b border-gray-200 pb-2">
                      Recent Words
                    </h3>
                    <div className="flex-1 bg-gray-50 rounded-lg p-4 border border-gray-200">
                      {isLoadingWords ? (
                        <div className="flex items-center justify-center h-[45vh] text-center">
                          <div className="text-gray-500">
                            <div className="animate-spin w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full mx-auto mb-4"></div>
                            <p className="text-sm">Loading words...</p>
                          </div>
                        </div>
                      ) : generatedWords.length > 0 ? (
                        <div className="space-y-3 h-[45vh] overflow-y-auto pr-2">
                          {generatedWords.slice(0, 10).map((word) => (
                            <div
                              key={word.id}
                              className="flex items-center justify-between bg-white p-3 rounded-md border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                                  <span className="text-purple-600 font-bold text-sm">🎲</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-gray-900 text-sm">{word.word}</span>
                                  <div className="text-xs text-gray-500">by {word.user}</div>
                                </div>
                              </div>
                              <span className="text-xs text-gray-400 font-medium">{word.timestamp}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-[45vh] text-center">
                          <div className="text-gray-500">
                            <div className="text-4xl mb-2">🎲</div>
                            <p className="text-sm">No words generated yet</p>
                            <p className="text-xs text-gray-400 mt-1">
                              Click the button above to generate your first word!
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  return (
    <ClientOnly>
      <HomeContent />
    </ClientOnly>
  )
}
