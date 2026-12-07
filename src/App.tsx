import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import {
  createClient,
  type RealtimeChannel,
  type SupabaseClient,
  type User,
} from '@supabase/supabase-js'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Crown,
  DoorOpen,
  Eye,
  EyeOff,
  LogOut,
  MessageCircle,
  Palette,
  Play,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Trophy,
  Users,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'

type GameId = 'truth' | 'questions' | 'draw' | 'rather' | 'identity'
type PromptKind = 'TRUTH' | 'DARE'

type Player = {
  id: string
  username: string
  rp: number
  isHost?: boolean
  online?: boolean
}

type Room = {
  id: string
  room_code: string
  game: GameId
  host_id: string
  status: string
}

type Message = {
  id: string
  user_id: string
  username: string
  message: string
  created_at: string
}

type GameInfo = {
  id: GameId
  name: string
  description: string
  category: string
  players: string
  icon: LucideIcon
}

type GameBroadcast = {
  gameStarted?: boolean
  gamePrompt?: string
  gameKind?: PromptKind
  gameChoice?: [string, string] | null
}

type PresencePayload = {
  username?: string
  rp?: number
  isHost?: boolean
}

type Segment = {
  px: number
  py: number
  x: number
  y: number
  color: string
  width: number
}

type DrawPayload = {
  uid: string
  segments: Segment[]
}

type SolvedPayload = {
  uid?: string
  username?: string
}

// What the database privately tells each player about the current game.
// Skribblo: { role: 'artist', word } or { role: 'guesser' }
// Secret Identity: { role: 'impostor' } or { role: 'civilian' }
type PrivateInfo = {
  role?: string
  word?: string
}

type RpcRoomResult = {
  room_id?: string
  id?: string
  roomId?: string
  room_code?: string
  [key: string]: unknown
}

const ROOM_COLUMNS = 'id, room_code, game, host_id, status'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined

const supabaseKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
) as string | undefined

const supabase: SupabaseClient | null =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
        realtime: {
          params: { eventsPerSecond: 30 },
        },
      })
    : null

// Shared promise so React StrictMode (or any double call) never signs in twice
// and ends up with a session that does not match the user id kept in state.
let authPromise: Promise<User | null> | null = null

function ensureUser(): Promise<User | null> {
  const client = supabase

  if (!client) return Promise.resolve(null)

  if (!authPromise) {
    authPromise = (async () => {
      const { data: sessionData, error: sessionError } =
        await client.auth.getSession()

      if (sessionError) throw sessionError

      if (sessionData.session?.user) return sessionData.session.user

      const { data, error } = await client.auth.signInAnonymously()

      if (error || !data.user) {
        throw error ?? new Error('Anonymous sign-in failed.')
      }

      return data.user
    })().catch((error: unknown) => {
      authPromise = null
      throw error
    })
  }

  return authPromise
}

const GAMES: GameInfo[] = [
  {
    id: 'truth',
    name: 'Truth or Dare',
    description: 'Expose secrets. Take risks. Make memories.',
    category: 'Social',
    players: '2–12 players',
    icon: Sparkles,
  },
  {
    id: 'questions',
    name: '20 Questions',
    description: 'Think of something. Let everyone figure it out.',
    category: 'Thinking',
    players: '2–10 players',
    icon: Eye,
  },
  {
    id: 'draw',
    name: 'Skribblo',
    description: 'Draw the word. Race against the guesses.',
    category: 'Creative',
    players: '2–12 players',
    icon: Palette,
  },
  {
    id: 'rather',
    name: 'Would You Rather?',
    description: 'Impossible choices. Unexpected opinions.',
    category: 'Conversation',
    players: '2–12 players',
    icon: Zap,
  },
  {
    id: 'identity',
    name: 'Secret Identity',
    description: 'Discover who you are before time runs out.',
    category: 'Mystery',
    players: '3–12 players',
    icon: Shield,
  },
]

const TRUTHS = [
  'What is the most embarrassing thing you have ever done?',
  'What is one secret you have never told this group?',
  'Who was your first crush?',
  'What is the biggest lie you have ever told?',
  'What is something you pretend to like?',
  'What is your most irrational fear?',
  'What is the weirdest dream you remember?',
  'Have you ever blamed someone for something you did?',
  'What is the most childish thing you still do?',
  'What is something you wish people knew about you?',
  'What is your biggest regret?',
  'What is the strangest thing in your search history?',
  'Have you ever had a crush on a friend?',
  'What is the worst excuse you have ever used?',
  'What is one thing you would change about yourself?',
  'What is the most awkward message you have sent?',
  'When did you last pretend to understand something?',
  'What is your biggest unpopular opinion?',
  'What is something you are secretly proud of?',
  'What is the funniest misunderstanding you have had?',
  'What is the most ridiculous thing you have argued about?',
  'What is one thing you would never admit in public?',
  'Who in this room knows you best?',
  'What is your most embarrassing school memory?',
  'What is something you have never tried but want to?',
  'What is the worst gift you have received?',
  'What is one habit you wish you could stop?',
  'Have you ever sent a message to the wrong person?',
  'What is the most spontaneous thing you have done?',
  'What is one thing you are afraid to fail at?',
  'What is the funniest thing you believed as a child?',
  'What is your most useless talent?',
  'What is something you would do if nobody judged you?',
  'What is the last thing you searched online?',
  'What is one thing you envy about someone else?',
]

const DARES = [
  'Speak in an accent for the next two rounds.',
  'Do your best impression of someone in the group.',
  'Sing the chorus of a song.',
  'Let the group choose your next profile status.',
  'Give everyone in the room a compliment.',
  'Tell a joke without laughing.',
  'Dance without music for twenty seconds.',
  'Describe your day using only three words.',
  'Act like a news presenter for one minute.',
  'Say the alphabet backwards as far as you can.',
  'Make up a short rap about the group.',
  'Talk like a robot for the next three minutes.',
  'Do your best celebrity impression.',
  'Tell a dramatic story about an ordinary object.',
  'Try to make everyone laugh in thirty seconds.',
  'Speak without using the letter E for one round.',
  'Describe your favourite movie badly.',
  'Make a funny face and hold it for ten seconds.',
  'Pretend to be a teacher taking attendance.',
  'Invent a new word and explain its meaning.',
  'Give yourself a ridiculous nickname.',
  'Narrate everything you do for one minute.',
  'Do an imaginary runway walk.',
  'Create a slogan for the person next to you.',
  'Explain how to make a sandwich like a scientist.',
  'Try to rhyme every sentence for one minute.',
  'Act out an animal without naming it.',
  'Give a motivational speech about a pencil.',
  'Describe your dream holiday dramatically.',
  'Pretend you are hosting a cooking show.',
  'Make a short advertisement for your shoes.',
  'Tell a story using five random words.',
  'Speak in questions for the next minute.',
  'Create a handshake with another player.',
  'Give the group your best evil laugh.',
]

const WOULD_YOU_RATHER: [string, string][] = [
  ['Read minds', 'Become invisible'],
  ['Travel to the past', 'Travel to the future'],
  ['Never use social media again', 'Never watch movies again'],
  ['Be extremely intelligent', 'Be extremely lucky'],
  ['Live without music', 'Live without movies'],
  ['Always tell the truth', 'Always know when someone lies'],
  ['Explore space', 'Explore the deepest ocean'],
  ['Have unlimited money', 'Have unlimited time'],
  ['Be famous worldwide', 'Be respected by everyone you know'],
  ['Never sleep', 'Never get tired'],
  ['Speak every language', 'Play every instrument'],
  ['Be able to fly', 'Breathe underwater'],
  ['Win every argument', 'Never have an argument'],
  ['Live in a mansion', 'Travel the world forever'],
  ['Know your future', 'Change your past'],
  ['Have perfect memory', 'Learn anything instantly'],
  ['Be the funniest person alive', 'Be the smartest person alive'],
  ['Lose your phone for a month', 'Lose your internet for a month'],
  ['Always be early', 'Never wait in a queue'],
  ['Have one close friend', 'Have a hundred casual friends'],
  ['Be a famous musician', 'Be a famous athlete'],
  ['Never lie again', 'Never hear another lie'],
  ['Control the weather', 'Control gravity'],
  ['Have unlimited books', 'Have unlimited games'],
  ['Be able to teleport', 'Be able to pause time'],
  ['Have a private island', 'Own a luxury spaceship'],
  ['Always win games', 'Always understand people'],
  ['Never feel embarrassment', 'Never feel fear'],
  ['Live near the ocean', 'Live in the mountains'],
  ['Be remembered forever', 'Live peacefully without fame'],
]

const DRAW_WORDS = [
  'Airplane', 'Volcano', 'Castle', 'Astronaut', 'Waterfall',
  'Dragon', 'Football', 'Ice cream', 'Helicopter', 'Elephant',
  'Rainbow', 'Spaceship', 'Crown', 'Pizza', 'Robot',
  'Guitar', 'Mountain', 'Telescope', 'Dinosaur', 'Submarine',
  'Treasure', 'Lighthouse', 'Rocket', 'Penguin', 'Bridge',
  'Fireworks', 'Sandcastle', 'Jellyfish', 'Skateboard', 'Compass',
  'Crocodile', 'Roller coaster', 'Camera', 'Parachute', 'Tornado',
  'Pyramid', 'Octopus', 'Microscope', 'Train', 'Snowman',
  'Satellite', 'Backpack', 'Mermaid', 'Sword', 'Umbrella',
  'Kangaroo', 'Bicycle', 'Sunflower', 'Clock', 'Diamond',
  'Cactus', 'Spacesuit', 'Canoe', 'Caterpillar', 'Windmill',
  'Ferris wheel', 'Dragonfly', 'Binoculars', 'Hammock', 'Saxophone',
]

const RANKS = [
  { name: 'Rookie', min: 0 },
  { name: 'Contender', min: 100 },
  { name: 'Challenger', min: 250 },
  { name: 'Elite', min: 500 },
  { name: 'Master', min: 900 },
  { name: 'Grandmaster', min: 1400 },
  { name: 'Legend', min: 2200 },
  { name: 'Mythic', min: 3500 },
  { name: 'Unemployed', min: 5000 },
]

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function getRank(rp: number) {
  return [...RANKS].reverse().find((rank) => rp >= rank.min) ?? RANKS[0]
}

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

function randomKind(): PromptKind {
  return Math.random() < 0.5 ? 'TRUTH' : 'DARE'
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function makeRoomCode(length = 6) {
  let code = ''

  for (let i = 0; i < length; i += 1) {
    code += ROOM_CODE_ALPHABET[
      Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)
    ]
  }

  return code
}

// Supabase errors are often plain objects, not Error instances, so
// `error instanceof Error` alone hides the real reason.
function errorMessage(error: unknown, fallback = 'Unknown error') {
  if (error instanceof Error && error.message) return error.message

  if (typeof error === 'string' && error) return error

  if (error && typeof error === 'object') {
    const candidate = error as { message?: unknown; details?: unknown }

    if (typeof candidate.message === 'string' && candidate.message) {
      return candidate.message
    }

    if (typeof candidate.details === 'string' && candidate.details) {
      return candidate.details
    }
  }

  return fallback
}

function extractRoomId(data: unknown): string | null {
  if (typeof data === 'string' && data.length > 0) return data

  if (Array.isArray(data)) {
    for (const item of data) {
      const id = extractRoomId(item)
      if (id) return id
    }
  }

  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const result = data as RpcRoomResult

    const candidates = [result.room_id, result.id, result.roomId]

    for (const candidate of candidates) {
      if (typeof candidate === 'string' && candidate.length > 0) {
        return candidate
      }
    }
  }

  return null
}

async function fetchRoomById(roomId: string): Promise<Room | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('rooms')
    .select(ROOM_COLUMNS)
    .eq('id', roomId)
    .maybeSingle()

  if (error) throw error

  return (data as Room | null) ?? null
}

async function fetchRoomByCode(roomCode: string): Promise<Room | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('rooms')
    .select(ROOM_COLUMNS)
    .eq('room_code', roomCode)
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error

  return (data as Room | null) ?? null
}

// Works whether the RPC returns an id, a row, a list of rows, a room code or
// nothing at all.
async function resolveRoom(
  rpcData: unknown,
  roomCode: string
): Promise<Room | null> {
  const rpcId = extractRoomId(rpcData)

  if (rpcId) {
    try {
      const byId = await fetchRoomById(rpcId)
      if (byId) return byId
    } catch {
      // fall through to the room code lookup
    }
  }

  return fetchRoomByCode(roomCode)
}

// Asks the database for this player's private role/word. The database only
// ever returns the caller's own row.
async function fetchPrivateInfo(roomId: string): Promise<PrivateInfo> {
  if (!supabase) return {}

  const { data, error } = await supabase.rpc('spriggo_get_my_game_secret', {
    p_room_id: roomId,
  })

  if (error || !data || typeof data !== 'object') return {}

  const value = (Array.isArray(data) ? data[0] : data) as
    | Record<string, unknown>
    | null
    | undefined

  if (!value) return {}

  const wordCandidate = value.word ?? value.secret_answer ?? value.secret

  return {
    role: typeof value.role === 'string' ? value.role : undefined,
    word: typeof wordCandidate === 'string' ? wordCandidate : undefined,
  }
}

export default function App() {
  const [userId, setUserId] = useState('')
  const [username, setUsername] = useState('')
  const [usernameInput, setUsernameInput] = useState('')
  const [rankXp, setRankXp] = useState(0)
  const [leaderboard, setLeaderboard] = useState<Player[]>([])
  const [activeGame, setActiveGame] = useState<GameId>('truth')
  const [room, setRoom] = useState<Room | null>(null)
  const [roomInput, setRoomInput] = useState('')
  const [showJoin, setShowJoin] = useState(false)
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [chatDraft, setChatDraft] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [players, setPlayers] = useState<Player[]>([])
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [roomLoading, setRoomLoading] = useState(false)
  const [gamePrompt, setGamePrompt] = useState('')
  const [promptKind, setPromptKind] = useState<PromptKind>('TRUTH')
  const [gameInput, setGameInput] = useState('')
  const [gameStarted, setGameStarted] = useState(false)
  const [gameChoice, setGameChoice] = useState<[string, string] | null>(null)
  const [selectedChoice, setSelectedChoice] = useState('')
  const [privateSecret, setPrivateSecret] = useState('')
  const [myRole, setMyRole] = useState('')
  const [roleVisible, setRoleVisible] = useState(false)
  const [solvedBy, setSolvedBy] = useState('')
  const [isDrawing, setIsDrawing] = useState(false)
  const [canvasColor, setCanvasColor] = useState('#111111')
  const [brush, setBrush] = useState(5)
  const [rankCelebration, setRankCelebration] = useState(false)
  const [savingUsername, setSavingUsername] = useState(false)

  const channelRef = useRef<RealtimeChannel | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const noticeTimerRef = useRef<number | null>(null)
  const drawTimerRef = useRef<number | null>(null)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const pendingSegmentsRef = useRef<Segment[]>([])
  const gameStateRef = useRef<GameBroadcast>({})
  const startedRef = useRef(false)

  const notify = useCallback((message: string) => {
    setNotice(message)

    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current)
    }

    noticeTimerRef.current = window.setTimeout(() => {
      setNotice('')
      noticeTimerRef.current = null
    }, 5000)
  }, [])

  const loadProfile = useCallback(
    async (id: string) => {
      if (!supabase) return

      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, rp')
        .eq('id', id)
        .maybeSingle()

      if (error) {
        notify('Could not load your player profile.')
        return
      }

      if (data) {
        setUsername(data.username ?? '')
        setUsernameInput(data.username ?? '')
        setRankXp(data.rp ?? 0)
      }
    },
    [notify]
  )

  const loadLeaderboard = useCallback(async () => {
    if (!supabase) return

    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, rp')
      .order('rp', { ascending: false })
      .limit(10)

    if (error || !data) return

    setLeaderboard(
      data.map((item) => ({
        id: item.id,
        username: item.username ?? 'Player',
        rp: item.rp ?? 0,
      }))
    )
  }, [])

  useEffect(() => {
    let cancelled = false

    async function initialise() {
      if (!supabase) {
        notify(
          'Supabase configuration is missing. Check your Cloudflare environment variables.'
        )
        setLoading(false)
        return
      }

      try {
        const user = await ensureUser()

        if (cancelled || !user) return

        setUserId(user.id)
        await loadProfile(user.id)
        await loadLeaderboard()
      } catch (error) {
        notify(`Could not connect to Spriggo: ${errorMessage(error)}`)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void initialise()

    return () => {
      cancelled = true

      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current)
      }

      if (drawTimerRef.current !== null) {
        window.clearTimeout(drawTimerRef.current)
      }

      if (channelRef.current) {
        void channelRef.current.unsubscribe()
        channelRef.current = null
      }
    }
  }, [loadProfile, loadLeaderboard, notify])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const isHost = Boolean(room && room.host_id === userId)

  // In Skribblo the database picks a random artist (not always the host) and
  // privately tells that player their role.
  const isArtist = Boolean(room && room.game === 'draw' && myRole === 'artist')

  const currentRank = getRank(rankXp)
  const nextRank = RANKS.find((rank) => rank.min > rankXp)

  const rankProgress = nextRank
    ? Math.min(
        100,
        ((rankXp - currentRank.min) / (nextRank.min - currentRank.min)) * 100
      )
    : 100

  const filteredGames = useMemo(() => {
    return GAMES.filter((game) => {
      const matchesCategory = category === 'All' || game.category === category

      const query = search.trim().toLowerCase()

      const matchesSearch =
        !query ||
        game.name.toLowerCase().includes(query) ||
        game.description.toLowerCase().includes(query)

      return matchesCategory && matchesSearch
    })
  }, [category, search])

  function requireUsername(action: string) {
    if (username) return true

    notify(`Choose and save a username before you ${action}.`)

    document
      .getElementById('profile')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })

    return false
  }

  async function saveUsername() {
    if (!supabase || !userId || savingUsername) return

    const clean = usernameInput.trim().replace(/\s+/g, ' ').slice(0, 18)

    if (clean.length < 3) {
      notify('Your username must have at least 3 characters.')
      return
    }

    setSavingUsername(true)

    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({ id: userId, username: clean }, { onConflict: 'id' })

      if (error) {
        if (error.code === '23505') {
          notify('That username is already taken.')
        } else {
          notify(`Could not save username: ${error.message}`)
        }
        return
      }

      setUsername(clean)
      setUsernameInput(clean)

      if (channelRef.current) {
        await channelRef.current.track({
          username: clean,
          rp: rankXp,
          isHost,
        })
      }

      void loadLeaderboard()
      notify('Username saved.')
    } catch (error) {
      notify(errorMessage(error, 'Could not save your username.'))
    } finally {
      setSavingUsername(false)
    }
  }

  function wipeCanvas() {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')

    if (canvas && context) {
      context.clearRect(0, 0, canvas.width, canvas.height)
    }
  }

  function resetGameState() {
    setGameStarted(false)
    setGamePrompt('')
    setPromptKind('TRUTH')
    setGameInput('')
    setPrivateSecret('')
    setMyRole('')
    setRoleVisible(false)
    setSolvedBy('')
    setGameChoice(null)
    setSelectedChoice('')
    setIsDrawing(false)

    gameStateRef.current = {}
    startedRef.current = false
    pendingSegmentsRef.current = []
    lastPointRef.current = null

    if (drawTimerRef.current !== null) {
      window.clearTimeout(drawTimerRef.current)
      drawTimerRef.current = null
    }

    wipeCanvas()
  }

  function disconnectRoom() {
    if (channelRef.current) {
      void channelRef.current.unsubscribe()
      channelRef.current = null
    }

    setRoom(null)
    setPlayers([])
    setMessages([])
    setChatDraft('')
    resetGameState()
  }

  async function loadPrivateInfo(roomId: string): Promise<PrivateInfo> {
    const info = await fetchPrivateInfo(roomId)

    setMyRole(info.role ?? '')

    if (info.word) setPrivateSecret(info.word)

    return info
  }

  async function connectRoom(nextRoom: Room) {
    if (!supabase) return

    if (channelRef.current) {
      await channelRef.current.unsubscribe()
      channelRef.current = null
    }

    setRoom(nextRoom)
    setActiveGame(nextRoom.game)
    setMessages([])
    setPlayers([])
    resetGameState()

    const channel = supabase.channel(`spriggo-room-${nextRoom.id}`, {
      config: {
        presence: { key: userId },
        broadcast: { self: true },
      },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresencePayload>()
        const onlinePlayers: Player[] = []

        Object.entries(state).forEach(([id, entries]) => {
          const entry = entries[0]

          if (!entry) return

          onlinePlayers.push({
            id,
            username: entry.username ?? 'Player',
            rp: entry.rp ?? 0,
            isHost: entry.isHost ?? id === nextRoom.host_id,
            online: true,
          })
        })

        setPlayers(onlinePlayers)
      })
      .on('presence', { event: 'join' }, () => {
        // Let late joiners catch up with the current game.
        if (nextRoom.host_id !== userId) return

        const state = gameStateRef.current

        if (!state.gameStarted) return

        void channel.send({
          type: 'broadcast',
          event: 'game-state',
          payload: state,
        })
      })
      .on('broadcast', { event: 'chat' }, ({ payload }) => {
        const message = payload as Message

        if (!message?.id || !message.message) return

        setMessages((current) => {
          if (current.some((item) => item.id === message.id)) {
            return current
          }

          return [...current, message].slice(-100)
        })
      })
      .on('broadcast', { event: 'game-state' }, ({ payload }) => {
        const state = payload as GameBroadcast

        if (!state) return

        if (typeof state.gameStarted === 'boolean') {
          setGameStarted(state.gameStarted)
        }

        // First time this player hears the game has started: ask the database
        // for their private role/word.
        if (state.gameStarted === true && !startedRef.current) {
          startedRef.current = true
          void loadPrivateInfo(nextRoom.id)
        }

        if (typeof state.gamePrompt === 'string') {
          setGamePrompt(state.gamePrompt)
        }

        if (state.gameKind === 'TRUTH' || state.gameKind === 'DARE') {
          setPromptKind(state.gameKind)
        }

        if (state.gameChoice !== undefined) {
          setGameChoice(state.gameChoice)
          setSelectedChoice('')
        }
      })
      .on('broadcast', { event: 'draw' }, ({ payload }) => {
        const data = payload as DrawPayload

        // The artist already painted these strokes locally.
        if (!data || data.uid === userId || !Array.isArray(data.segments)) {
          return
        }

        for (const segment of data.segments) {
          if (
            typeof segment.x === 'number' &&
            typeof segment.y === 'number' &&
            typeof segment.px === 'number' &&
            typeof segment.py === 'number'
          ) {
            drawLine(
              segment.px,
              segment.py,
              segment.x,
              segment.y,
              segment.color,
              segment.width
            )
          }
        }
      })
      .on('broadcast', { event: 'clear-drawing' }, () => {
        wipeCanvas()
      })
      .on('broadcast', { event: 'solved' }, ({ payload }) => {
        const data = payload as SolvedPayload

        setSolvedBy(
          typeof data?.username === 'string' && data.username
            ? data.username
            : 'Someone'
        )
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            username: username || 'Player',
            rp: rankXp,
            isHost: nextRoom.host_id === userId,
          })
        }

        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          notify('Room connection interrupted. Check your connection.')
        }
      })

    channelRef.current = channel
  }

  async function createRoom(game: GameId) {
    if (!supabase || !userId || roomLoading) return

    if (!requireUsername('create a room')) return

    setRoomLoading(true)

    try {
      const roomCode = makeRoomCode()

      const { data: rpcData, error } = await supabase.rpc(
        'spriggo_create_room',
        {
          p_room_code: roomCode,
          p_game: game,
        }
      )

      if (error) throw error

      const roomData = await resolveRoom(rpcData, roomCode)

      if (!roomData) {
        throw new Error(
          'The room was created but could not be read back. Check the select policy on the rooms table.'
        )
      }

      await connectRoom(roomData)

      notify('Room created. Share your code with your friends.')
    } catch (error) {
      notify(`Could not create room: ${errorMessage(error)}`)
    } finally {
      setRoomLoading(false)
    }
  }

  async function joinRoom() {
    if (!supabase || !userId || roomLoading) return

    if (!requireUsername('join a room')) {
      setShowJoin(false)
      return
    }

    const code = roomInput.trim().toUpperCase()

    if (!code) {
      notify('Enter a room code.')
      return
    }

    setRoomLoading(true)

    try {
      const { data, error } = await supabase.rpc('spriggo_join_room', {
        p_room_code: code,
      })

      if (error) throw error

      const roomData = await resolveRoom(data, code)

      if (!roomData) {
        throw new Error(
          `Could not load that room (the join function returned: ${JSON.stringify(data)}).`
        )
      }

      await connectRoom(roomData)
      setShowJoin(false)
      setRoomInput('')
      notify('You joined the room.')
    } catch (error) {
      notify(`Could not join room: ${errorMessage(error)}`)
    } finally {
      setRoomLoading(false)
    }
  }

  async function sendMessage() {
    const cleanMessage = chatDraft.trim()
    const channel = channelRef.current

    if (!cleanMessage || !channel || !userId) return

    const message: Message = {
      id: makeId(),
      user_id: userId,
      username: username || 'Player',
      message: cleanMessage.slice(0, 300),
      created_at: new Date().toISOString(),
    }

    setMessages((current) => [...current, message].slice(-100))
    setChatDraft('')

    // channel.send() resolves to 'ok' | 'timed out' | 'error'; it does not
    // return an { error } object.
    const result = await channel.send({
      type: 'broadcast',
      event: 'chat',
      payload: message,
    })

    if (result !== 'ok') {
      notify('Your message could not be sent.')
    }
  }

  async function broadcastGameState(state: GameBroadcast) {
    const channel = channelRef.current

    if (!channel) return

    gameStateRef.current = { ...gameStateRef.current, ...state }

    const result = await channel.send({
      type: 'broadcast',
      event: 'game-state',
      payload: state,
    })

    if (result !== 'ok') {
      notify('Could not synchronize the game with other players.')
    }
  }

  async function startGame() {
    if (!supabase || !room || !isHost || roomLoading) return

    if (players.length < 2) {
      notify('At least two players must be online.')
      return
    }

    if (room.game === 'identity' && players.length < 3) {
      notify('Secret Identity needs at least three players.')
      return
    }

    let secret = ''

    if (room.game === 'questions') {
      secret = gameInput.trim()

      if (secret.length < 2) {
        notify('Enter a secret answer of at least 2 characters.')
        return
      }
    }

    if (room.game === 'draw') {
      secret = randomItem(DRAW_WORDS)
    }

    try {
      // The database function names this argument p_secret.
      const { error } = await supabase.rpc('spriggo_start_game', {
        p_room_id: room.id,
        p_secret: secret || null,
      })

      if (error) throw error

      // From here on this player already knows the game started.
      startedRef.current = true

      // Skribblo and Secret Identity roles are dealt by the database, so ask
      // it what this player received.
      await loadPrivateInfo(room.id)

      // 20 Questions keeps its answer on the server; the host typed it, so
      // the host can see it.
      if (room.game === 'questions') {
        setPrivateSecret(secret)
      }

      let prompt = ''
      let kind: PromptKind = 'TRUTH'
      let selectedPair: [string, string] | null = null

      if (room.game === 'truth') {
        kind = randomKind()
        prompt = kind === 'TRUTH' ? randomItem(TRUTHS) : randomItem(DARES)
      } else if (room.game === 'draw') {
        prompt = 'One player was chosen to draw. Everyone else guesses.'
      } else if (room.game === 'rather') {
        selectedPair = randomItem(WOULD_YOU_RATHER)
      } else if (room.game === 'identity') {
        prompt = 'Your secret role has been dealt. Keep it hidden.'
      } else {
        prompt = 'Ask yes-or-no questions to discover the answer.'
      }

      // The secret answer now lives on the server. Stop showing it in the
      // input box.
      setGameInput('')
      setGameStarted(true)
      setGamePrompt(prompt)
      setPromptKind(kind)
      setGameChoice(selectedPair)
      setSelectedChoice('')

      await broadcastGameState({
        gameStarted: true,
        gamePrompt: prompt,
        gameKind: kind,
        gameChoice: selectedPair,
      })
    } catch (error) {
      notify(`Could not start game: ${errorMessage(error)}`)
    }
  }

  async function nextPrompt(kind?: PromptKind) {
    if (!room || !isHost) return

    if (room.game === 'truth') {
      const chosen = kind ?? randomKind()
      const prompt =
        chosen === 'TRUTH' ? randomItem(TRUTHS) : randomItem(DARES)

      setGamePrompt(prompt)
      setPromptKind(chosen)

      await broadcastGameState({
        gameStarted: true,
        gamePrompt: prompt,
        gameKind: chosen,
      })
      return
    }

    if (room.game === 'rather') {
      const pair = randomItem(WOULD_YOU_RATHER)
      setGameChoice(pair)
      setSelectedChoice('')

      await broadcastGameState({
        gameStarted: true,
        gameChoice: pair,
      })
      return
    }

    if (room.game === 'draw') {
      notify('A new drawing round needs a new secret word.')
    }
  }

  async function checkGuess() {
    if (!supabase || !room || !gameInput.trim()) return

    try {
      // spriggo_check_guess returns true or false.
      const { data, error } = await supabase.rpc('spriggo_check_guess', {
        p_room_id: room.id,
        p_guess: gameInput.trim(),
      })

      if (error) throw error

      if (data === true) {
        notify('Correct guess!')

        void channelRef.current?.send({
          type: 'broadcast',
          event: 'solved',
          payload: { uid: userId, username: username || 'Player' },
        })
      } else {
        notify('Not quite. Try again.')
      }

      setGameInput('')
    } catch (error) {
      notify(`Could not check guess: ${errorMessage(error)}`)
    }
  }

  async function revealMyRole() {
    if (!room) return

    const info = await loadPrivateInfo(room.id)

    if (!info.role && !myRole) {
      notify('Your secret role is not available yet.')
      return
    }

    setRoleVisible(true)
  }

  function drawLine(
    px: number,
    py: number,
    x: number,
    y: number,
    color: string,
    width: number
  ) {
    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d')
    if (!context) return

    context.beginPath()
    context.strokeStyle = color
    context.lineWidth = width
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.moveTo(px, py)
    context.lineTo(x, y)
    context.stroke()
  }

  function pointerPosition(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget
    const rect = canvas.getBoundingClientRect()

    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    }
  }

  function flushSegments() {
    if (drawTimerRef.current !== null) {
      window.clearTimeout(drawTimerRef.current)
      drawTimerRef.current = null
    }

    const channel = channelRef.current
    const segments = pendingSegmentsRef.current

    if (!channel || segments.length === 0) return

    pendingSegmentsRef.current = []

    const payload: DrawPayload = { uid: userId, segments }

    void channel.send({
      type: 'broadcast',
      event: 'draw',
      payload,
    })
  }

  function beginDrawing(event: PointerEvent<HTMLCanvasElement>) {
    if (!room || room.game !== 'draw' || !isArtist || solvedBy) return

    const canvas = canvasRef.current
    if (!canvas) return

    canvas.setPointerCapture(event.pointerId)

    const position = pointerPosition(event)

    lastPointRef.current = position

    // A single tap should leave a dot.
    drawLine(
      position.x,
      position.y,
      position.x,
      position.y,
      canvasColor,
      brush
    )

    pendingSegmentsRef.current.push({
      px: position.x,
      py: position.y,
      x: position.x,
      y: position.y,
      color: canvasColor,
      width: brush,
    })

    if (drawTimerRef.current === null) {
      drawTimerRef.current = window.setTimeout(flushSegments, 50)
    }

    setIsDrawing(true)
  }

  function continueDrawing(event: PointerEvent<HTMLCanvasElement>) {
    if (!isDrawing || !room || !isArtist) return

    const position = pointerPosition(event)
    const previous = lastPointRef.current ?? position

    drawLine(
      previous.x,
      previous.y,
      position.x,
      position.y,
      canvasColor,
      brush
    )

    lastPointRef.current = position

    pendingSegmentsRef.current.push({
      px: previous.x,
      py: previous.y,
      x: position.x,
      y: position.y,
      color: canvasColor,
      width: brush,
    })

    if (drawTimerRef.current === null) {
      drawTimerRef.current = window.setTimeout(flushSegments, 50)
    }
  }

  function stopDrawing() {
    setIsDrawing(false)
    lastPointRef.current = null
    flushSegments()
  }

  function clearCanvas() {
    if (!isArtist) return

    wipeCanvas()

    void channelRef.current?.send({
      type: 'broadcast',
      event: 'clear-drawing',
      payload: {},
    })
  }

  async function copyRoomCode() {
    if (!room) return

    try {
      await navigator.clipboard.writeText(room.room_code)
      notify('Room code copied.')
    } catch {
      notify(`Room code: ${room.room_code}`)
    }
  }

  function leaveRoom() {
    disconnectRoom()
    notify('You left the room.')
  }

  const gameName = GAMES.find((game) => game.id === activeGame)?.name ?? 'Game'

  if (loading) {
    return (
      <main className="app-loading">
        <div className="loading-mark">S</div>
        <p>INITIALISING SPRIGGO</p>
        <div className="loading-line" />
      </main>
    )
  }

  return (
    <div className="spriggo-app">
      <header className="topbar">
        <button
          className="brand"
          onClick={() => {
            if (room) leaveRoom()
          }}
          aria-label="Spriggo home"
        >
          <span className="brand-mark">S</span>
          <span>
            SPRIGGO<span className="brand-period">.</span>
          </span>
        </button>

        <nav className="top-navigation">
          <a href="#games">GAMES</a>
          <a href="#leaderboard">LEADERBOARD</a>
          <a href="#profile">PROFILE</a>
        </nav>

        <div className="topbar-right">
          <span className="online-indicator" />
          <span className="connection-label">ONLINE</span>
          <span className="topbar-username">{username || 'NEW PLAYER'}</span>
          <button
            className="icon-button"
            title="Leave room"
            onClick={leaveRoom}
            disabled={!room}
          >
            <LogOut size={17} />
          </button>
        </div>
      </header>

      {notice && (
        <div className="notice">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} aria-label="Close notice">
            <X size={16} />
          </button>
        </div>
      )}

      {!room ? (
        <main className="home-page">
          <section className="hero-section">
            <div className="hero-copy">
              <div className="eyebrow">
                <span className="eyebrow-line" />
                THE SOCIAL PLAYGROUND
              </div>

              <h1>
                GOOD TIMES.
                <br />
                <span>NO LIMITS.</span>
              </h1>

              <p className="hero-description">
                Five ways to challenge your friends, reveal the unexpected
                and turn an ordinary hangout into something unforgettable.
              </p>

              <div className="hero-actions">
                <a href="#games" className="primary-button">
                  EXPLORE GAMES <ArrowRight size={17} />
                </a>
                <button
                  className="secondary-button"
                  onClick={() => setShowJoin(true)}
                >
                  <DoorOpen size={17} /> JOIN A ROOM
                </button>
              </div>

              <div className="hero-stats">
                <div>
                  <strong>05</strong>
                  <span>GAMES</span>
                </div>
                <div>
                  <strong>∞</strong>
                  <span>POSSIBILITIES</span>
                </div>
                <div>
                  <strong>01</strong>
                  <span>COMMUNITY</span>
                </div>
              </div>
            </div>

            <div className="hero-art">
              <div className="hero-art-grid" />
              <div className="hero-orbit orbit-one" />
              <div className="hero-orbit orbit-two" />

              <div className="hero-center-card">
                <div className="hero-center-top">
                  <span>SPRIGGO / PLAY</span>
                  <span className="hero-live">
                    <span /> LIVE
                  </span>
                </div>
                <div className="hero-symbol">
                  S<span>.</span>
                </div>
                <div className="hero-center-bottom">
                  <span>YOUR PEOPLE.</span>
                  <span>YOUR GAME.</span>
                </div>
              </div>

              <div className="floating-tag tag-one">
                <Sparkles size={15} /> UNPREDICTABLE
              </div>
              <div className="floating-tag tag-two">
                <Users size={15} /> PLAY TOGETHER
              </div>
              <div className="hero-number">001 / 005</div>
            </div>
          </section>

          <section className="games-section" id="games">
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-line" />
                  PICK YOUR EXPERIENCE
                </div>
                <h2>
                  THE PLAYLIST<span>.</span>
                </h2>
              </div>
              <div className="game-count">05 EXPERIENCES / ONE PLATFORM</div>
            </div>

            <div className="game-toolbar">
              <div className="game-categories">
                {[
                  'All',
                  'Social',
                  'Thinking',
                  'Creative',
                  'Conversation',
                  'Mystery',
                ].map((item) => (
                  <button
                    key={item}
                    className={category === item ? 'category-active' : ''}
                    onClick={() => setCategory(item)}
                  >
                    {item.toUpperCase()}
                  </button>
                ))}
              </div>

              <input
                className="game-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="SEARCH GAMES..."
              />
            </div>

            <div className="games-grid">
              {filteredGames.map((game, index) => {
                const Icon = game.icon

                return (
                  <article className="game-card" key={game.id}>
                    <div className="game-card-top">
                      <span>
                        {String(index + 1).padStart(2, '0')} / EXPERIENCE
                      </span>
                      <span className="game-card-category">
                        {game.category}
                      </span>
                    </div>

                    <div className="game-icon">
                      <Icon size={31} strokeWidth={1.6} />
                    </div>

                    <h3>{game.name}</h3>
                    <p>{game.description}</p>

                    <div className="game-card-bottom">
                      <span>{game.players}</span>
                      <button
                        onClick={() => void createRoom(game.id)}
                        disabled={roomLoading}
                        aria-label={`Create ${game.name} room`}
                      >
                        <ArrowRight size={19} />
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>

            {filteredGames.length === 0 && (
              <div className="empty-state">NO GAMES MATCH YOUR SEARCH.</div>
            )}
          </section>

          <section className="lower-dashboard">
            <div className="profile-panel" id="profile">
              <div className="panel-heading">
                <span>PLAYER PROFILE</span>
                <span className="panel-number">01</span>
              </div>

              <div className="profile-identity">
                <div className="profile-avatar">
                  {(username || 'S').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3>{username || 'Create your identity'}</h3>
                  <span>{currentRank.name.toUpperCase()} RANK</span>
                </div>
              </div>

              <label className="field-label" htmlFor="username">
                PLAYER NAME
              </label>

              <div className="username-row">
                <input
                  id="username"
                  value={usernameInput}
                  onChange={(event) => setUsernameInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void saveUsername()
                  }}
                  placeholder="Choose a username"
                  maxLength={18}
                />
                <button
                  onClick={() => void saveUsername()}
                  disabled={savingUsername}
                >
                  {savingUsername ? 'SAVING...' : 'SAVE'}
                  {!savingUsername && <Check size={15} />}
                </button>
              </div>

              <div className="rp-row">
                <span>RANK POINTS</span>
                <strong>{rankXp.toLocaleString()} RP</strong>
              </div>

              <div className="rank-progress">
                <div style={{ width: `${rankProgress}%` }} />
              </div>

              <div className="rank-next">
                <span>{currentRank.name}</span>
                <span>
                  {nextRank
                    ? `${nextRank.min - rankXp} RP TO ${nextRank.name}`
                    : 'MAXIMUM RANK'}
                </span>
              </div>
            </div>

            <div className="leaderboard-panel" id="leaderboard">
              <div className="panel-heading">
                <span>GLOBAL LEADERBOARD</span>
                <span className="panel-number">02</span>
              </div>

              <div className="leaderboard-title">
                <Trophy size={21} />
                <div>
                  <h3>THE TOP PLAYERS</h3>
                  <p>THE COMPETITION NEVER STOPS.</p>
                </div>
                <button
                  onClick={() => void loadLeaderboard()}
                  title="Refresh leaderboard"
                >
                  <RotateCcw size={16} />
                </button>
              </div>

              <div className="leaderboard-list">
                {leaderboard.length === 0 ? (
                  <div className="empty-leaderboard">
                    No ranked players yet.
                  </div>
                ) : (
                  leaderboard.map((player, index) => (
                    <div className="leaderboard-row" key={player.id}>
                      <span className="leaderboard-position">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="leaderboard-player">
                        {player.username}
                        {player.id === userId && <small>YOU</small>}
                      </span>
                      <span className="leaderboard-rank">
                        {getRank(player.rp).name}
                      </span>
                      <strong>{player.rp.toLocaleString()} RP</strong>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>

          <footer className="site-footer">
            <div className="footer-brand">
              SPRIGGO<span>.</span>
            </div>
            <p>THE SOCIAL PLAYGROUND.</p>
            <span>DESIGNED AND BUILT BY SPRIGGAUN86</span>
          </footer>
        </main>
      ) : (
        <main className="room-page">
          <div className="room-topline">
            <button className="back-button" onClick={leaveRoom}>
              <ArrowLeft size={17} /> LEAVE ROOM
            </button>
            <span>SPRIGGO / MULTIPLAYER / {room.room_code}</span>
          </div>

          <section className="room-header">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                MULTIPLAYER SESSION
              </div>
              <h1>
                {gameName}
                <span>.</span>
              </h1>
              <p>YOUR ROOM. YOUR PEOPLE. YOUR RULES.</p>
            </div>

            <div className="room-code-box">
              <span>ROOM CODE</span>
              <strong>{room.room_code}</strong>
              <button onClick={() => void copyRoomCode()}>
                <Copy size={15} /> COPY
              </button>
            </div>
          </section>

          <div className="room-layout">
            <section className="game-stage">
              {!gameStarted ? (
                <div className="lobby-stage">
                  <div className="stage-label">
                    <span className="online-indicator" />
                    WAITING ROOM
                  </div>

                  <div className="lobby-symbol">
                    <Users size={43} strokeWidth={1.2} />
                  </div>

                  <h2>THE CREW IS HERE?</h2>
                  <p>
                    Wait for your friends to join. The host can start the
                    experience when everyone is ready.
                  </p>

                  {isHost && room.game === 'questions' && (
                    <div className="game-setup">
                      <label className="field-label" htmlFor="secret-answer">
                        SECRET ANSWER
                      </label>
                      <input
                        id="secret-answer"
                        value={gameInput}
                        onChange={(event) => setGameInput(event.target.value)}
                        placeholder="Enter the secret object or person..."
                        maxLength={100}
                      />
                      <small>
                        Keep this answer hidden from the other players.
                      </small>
                    </div>
                  )}

                  {isHost ? (
                    <button
                      className="primary-button start-button"
                      onClick={() => void startGame()}
                    >
                      <Play size={17} /> START GAME
                    </button>
                  ) : (
                    <div className="waiting-message">
                      <span className="pulse-dot" />
                      WAITING FOR THE HOST
                    </div>
                  )}
                </div>
              ) : (
                <div className="active-game-stage">
                  <div className="stage-label">
                    <span className="online-indicator" />
                    GAME IN PROGRESS
                  </div>

                  {room.game === 'truth' && (
                    <div className="prompt-game">
                      <div className="prompt-label">{promptKind}</div>
                      <h2>{gamePrompt}</h2>
                      <p>
                        {promptKind === 'TRUTH'
                          ? 'Answer honestly. No dodging.'
                          : 'No backing out. Just do it.'}
                      </p>

                      {isHost && (
                        <div className="hero-actions">
                          <button
                            className="primary-button"
                            onClick={() => void nextPrompt('TRUTH')}
                          >
                            TRUTH <ArrowRight size={17} />
                          </button>
                          <button
                            className="secondary-button"
                            onClick={() => void nextPrompt('DARE')}
                          >
                            DARE <ArrowRight size={17} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {room.game === 'questions' && (
                    <div className="prompt-game">
                      <div className="prompt-label">TWENTY QUESTIONS</div>
                      <h2>
                        {isHost
                          ? `YOUR SECRET: ${privateSecret || '...'}`
                          : 'What is the secret answer?'}
                      </h2>
                      <p>
                        {isHost
                          ? 'Answer the yes-or-no questions in the room chat.'
                          : 'Ask the host yes-or-no questions and narrow it down.'}
                      </p>

                      {solvedBy && (
                        <div className="private-secret">
                          <span>ROUND SOLVED</span>
                          <strong>{solvedBy} got it!</strong>
                        </div>
                      )}

                      <div className="game-answer-row">
                        <input
                          value={chatDraft}
                          onChange={(event) => setChatDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              void sendMessage()
                            }
                          }}
                          placeholder="Ask your question in the room chat..."
                          maxLength={300}
                        />
                        <button
                          onClick={() => void sendMessage()}
                          aria-label="Send question"
                        >
                          <Send size={17} />
                        </button>
                      </div>

                      {!isHost && !solvedBy && (
                        <div className="game-answer-row">
                          <input
                            value={gameInput}
                            onChange={(event) =>
                              setGameInput(event.target.value)
                            }
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') {
                                void checkGuess()
                              }
                            }}
                            placeholder="Think you know it? Make a guess..."
                            maxLength={100}
                          />
                          <button
                            onClick={() => void checkGuess()}
                            aria-label="Submit guess"
                          >
                            <Check size={17} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {room.game === 'draw' && (
                    <div className="drawing-game">
                      <div className="drawing-heading">
                        <div>
                          <div className="prompt-label">
                            SKRIBBLO / DRAWING BOARD
                          </div>
                          <h2>
                            {isArtist
                              ? `YOUR WORD: ${privateSecret || 'Loading...'}`
                              : 'GUESS THE DRAWING'}
                          </h2>
                        </div>

                        {isArtist && (
                          <button
                            className="clear-button"
                            onClick={clearCanvas}
                          >
                            CLEAR CANVAS
                          </button>
                        )}
                      </div>

                      <canvas
                        ref={canvasRef}
                        width={800}
                        height={450}
                        className="drawing-canvas"
                        onPointerDown={beginDrawing}
                        onPointerMove={continueDrawing}
                        onPointerUp={stopDrawing}
                        onPointerCancel={stopDrawing}
                        onPointerLeave={stopDrawing}
                      />

                      {solvedBy && (
                        <div className="private-secret">
                          <span>ROUND SOLVED</span>
                          <strong>{solvedBy} got it!</strong>
                        </div>
                      )}

                      {isArtist ? (
                        <div className="drawing-tools">
                          {[
                            '#ffffff',
                            '#111111',
                            '#f04444',
                            '#e5c84b',
                            '#45b879',
                            '#4388e8',
                            '#ad70dc',
                          ].map((color) => (
                            <button
                              key={color}
                              className={
                                canvasColor === color ? 'color-selected' : ''
                              }
                              style={{ background: color }}
                              onClick={() => setCanvasColor(color)}
                              aria-label={`Select ${color}`}
                            />
                          ))}
                          <input
                            type="range"
                            min="2"
                            max="24"
                            value={brush}
                            onChange={(event) =>
                              setBrush(Number(event.target.value))
                            }
                          />
                        </div>
                      ) : (
                        !solvedBy && (
                          <div className="game-answer-row">
                            <input
                              value={gameInput}
                              onChange={(event) =>
                                setGameInput(event.target.value)
                              }
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                  void checkGuess()
                                }
                              }}
                              placeholder="Guess the word..."
                              maxLength={100}
                            />
                            <button
                              onClick={() => void checkGuess()}
                              aria-label="Submit guess"
                            >
                              <Send size={17} />
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {room.game === 'rather' && (
                    <div className="prompt-game">
                      <div className="prompt-label">WOULD YOU RATHER?</div>

                      {gameChoice ? (
                        <div className="rather-options">
                          {gameChoice.map((choice) => (
                            <button
                              key={choice}
                              className={
                                selectedChoice === choice
                                  ? 'choice-selected'
                                  : ''
                              }
                              onClick={() => setSelectedChoice(choice)}
                            >
                              {choice}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <h2>Waiting for the next question...</h2>
                      )}

                      {selectedChoice && (
                        <p className="choice-feedback">
                          YOU CHOSE: {selectedChoice}
                        </p>
                      )}

                      {isHost && (
                        <button
                          className="primary-button"
                          onClick={() => void nextPrompt()}
                        >
                          NEXT CHOICE <ArrowRight size={17} />
                        </button>
                      )}
                    </div>
                  )}

                  {room.game === 'identity' && (
                    <div className="prompt-game identity-game">
                      <div className="prompt-label">SECRET IDENTITY</div>
                      <div className="identity-symbol">
                        <EyeOff size={37} />
                      </div>
                      <h2>WHO ARE YOU?</h2>
                      <p>
                        Your role is private. Ask questions, watch the room
                        and do not give yourself away.
                      </p>
                      <button
                        className="secondary-button"
                        onClick={() => void revealMyRole()}
                      >
                        REVEAL MY ROLE <Eye size={16} />
                      </button>

                      {roleVisible && (
                        <div className="private-secret">
                          <span>YOUR PRIVATE ROLE</span>
                          <strong>
                            {myRole ? myRole.toUpperCase() : '...'}
                          </strong>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>

            <aside className="room-sidebar">
              <section className="players-panel">
                <div className="panel-heading">
                  <span>PLAYERS</span>
                  <span>{players.length} ONLINE</span>
                </div>

                {players.map((player) => (
                  <div className="room-player" key={player.id}>
                    <div className="player-avatar">
                      {player.username.charAt(0).toUpperCase()}
                    </div>
                    <div className="room-player-name">
                      <strong>{player.username}</strong>
                      <span>
                        {player.id === userId
                          ? 'YOU'
                          : player.isHost
                            ? 'HOST'
                            : 'PLAYER'}
                      </span>
                    </div>
                    {player.isHost && <Crown size={16} />}
                    <span className="online-indicator" />
                  </div>
                ))}

                {players.length === 0 && (
                  <p className="empty-players">Waiting for players...</p>
                )}
              </section>

              <section className="room-chat">
                <div className="panel-heading">
                  <span>
                    <MessageCircle size={15} /> ROOM CHAT
                  </span>
                  <span>LIVE</span>
                </div>

                <div className="chat-messages">
                  {messages.map((message) => (
                    <div
                      className={`chat-message ${
                        message.user_id === userId ? 'own-message' : ''
                      }`}
                      key={message.id}
                    >
                      <strong>{message.username}</strong>
                      <p>{message.message}</p>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                <form
                  className="chat-input-row"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void sendMessage()
                  }}
                >
                  <input
                    value={chatDraft}
                    onChange={(event) => setChatDraft(event.target.value)}
                    placeholder="Say something..."
                    maxLength={300}
                  />
                  <button type="submit" disabled={!chatDraft.trim()}>
                    <Send size={17} />
                  </button>
                </form>
              </section>
            </aside>
          </div>
        </main>
      )}

      {showJoin && (
        <div className="modal-backdrop" onClick={() => setShowJoin(false)}>
          <div
            className="join-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setShowJoin(false)}
              aria-label="Close"
            >
              <X size={20} />
            </button>

            <div className="eyebrow">
              <span className="eyebrow-line" />
              FIND YOUR PEOPLE
            </div>

            <h2>
              JOIN A ROOM<span>.</span>
            </h2>
            <p>Enter the room code shared by your friend.</p>

            <label className="field-label" htmlFor="room-code">
              ROOM CODE
            </label>
            <input
              id="room-code"
              className="room-code-input"
              value={roomInput}
              onChange={(event) =>
                setRoomInput(event.target.value.toUpperCase())
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter') void joinRoom()
              }}
              placeholder="ENTER CODE"
              maxLength={12}
            />

            <button
              className="primary-button modal-join-button"
              onClick={() => void joinRoom()}
              disabled={roomLoading}
            >
              {roomLoading ? 'JOINING...' : 'JOIN ROOM'}
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      )}

      {rankCelebration && (
        <div className="rank-celebration">
          <button onClick={() => setRankCelebration(false)}>
            <X size={20} />
          </button>
          <Trophy size={40} />
          <h2>RANK UP!</h2>
          <p>Congratulations. Go touch grass.</p>
        </div>
      )}
    </div>
  )
}
