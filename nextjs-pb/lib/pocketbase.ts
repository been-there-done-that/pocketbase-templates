import PocketBase from 'pocketbase'

// Create a PocketBase client instance
// Use environment variable or fallback to default local URL
const pbUrl = process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090'
export const pb = new PocketBase(pbUrl)
// Real-time debugging is handled automatically by PocketBase
// No manual configuration needed

// Types for better type safety
export interface AuthResult {
  success: boolean
  data?: unknown
  error?: string
}

export interface WordEvent {
  id: string
  word: string
  user: string
  timestamp: string
  created: string
}

// Helper function to get the current user
export function getCurrentUser() {
  return pb.authStore.model
}

// Helper function to check if user is authenticated
export function isAuthenticated(): boolean {
  return pb.authStore.isValid
}

// Helper function to logout
export function logout(): void {
  pb.authStore.clear()
}

// Helper function to login
export async function login(email: string, password: string): Promise<AuthResult> {
  try {
    const authData = await pb.collection('users').authWithPassword(email, password)
    return { success: true, data: authData }
  } catch (error: unknown) {
    console.error('Login error:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Login failed' }
  }
}

// Helper function to register
export async function register(
  email: string,
  password: string,
  passwordConfirm: string
): Promise<AuthResult> {
  try {
    const data = await pb.collection('users').create({
      email,
      password,
      passwordConfirm,
    })
    return { success: true, data }
  } catch (error: unknown) {
    console.error('Registration error:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Registration failed' }
  }
}


// Helper function to load existing words
export async function loadExistingWords(): Promise<WordEvent[]> {
  try {
    const result = await pb.collection('word_generator').getList(1, 20, {
      sort: '-created',
    })
    return result.items.map((item: Record<string, unknown>) => ({
      id: item.id as string,
      word: item.word as string,
      user: item.user as string,
      timestamp: new Date(item.created as string).toLocaleTimeString(),
      created: item.created as string,
    }))
  } catch (error) {
    console.warn('Could not load existing words (collection may not exist):', error)
    return []
  }
}

// Helper function to generate and save a word
export async function generateRandomWord(userEmail: string): Promise<WordEvent | null> {
  console.log('🎲 generateRandomWord called with user:', userEmail)
  
  const words = [
    'Adventure',
    'Brilliant',
    'Crystal',
    'Dragon',
    'Echo',
    'Fantasy',
    'Galaxy',
    'Harmony',
    'Infinity',
    'Journey',
    'Knight',
    'Legend',
    'Mystic',
    'Nebula',
    'Ocean',
    'Phoenix',
    'Quest',
    'Rainbow',
    'Star',
    'Thunder',
    'Universe',
    'Vortex',
    'Wonder',
    'Xenon',
    'Yellow',
    'Zenith',
    'Amber',
    'Blaze',
    'Cosmic',
    'Dream',
    'Eternal',
    'Flame',
    'Golden',
    'Hero',
    'Ice',
    'Jade',
    'Light',
    'Magic',
    'Noble',
    'Opal',
    'Prism',
  ]

  const randomWord = words[Math.floor(Math.random() * words.length)]
  console.log('🎯 Selected random word:', randomWord)

  try {
    console.log('💾 Saving word to PocketBase...')
    const result = await pb.collection('word_generator').create({
      word: randomWord,
      user: userEmail || 'Anonymous',
    })
    console.log('✅ Word saved successfully:', result)
    
    const wordEvent = {
      id: result.id,
      word: result.word,
      user: result.user,
      timestamp: new Date().toLocaleTimeString(),
      created: result.created,
    }
    console.log('📝 Returning word event:', wordEvent)
    return wordEvent
  } catch (error) {
    console.error('❌ Failed to save word:', error)
    return null
  }
}
