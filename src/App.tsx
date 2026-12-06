import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Crown,
  DoorOpen,
  Eye,
  EyeOff,
  Gamepad2,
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
} from 'lucide-react'

type GameId = 'truth' | 'questions' | 'draw' | 'rather' | 'identity'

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
  icon: typeof Gamepad2
}

type GameBroadcast = {
  gameStarted?: boolean
  gamePrompt?: string
  gameChoice?: [string, string] | null
}

type RpcRoomResult = {
  room_id?: string
  id?: string
  roomId?: string
  room_code?: string
  [key: string]: unknown
}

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
      })
    : null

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

const IDENTITIES = [
  'A famous detective',
  'A secret agent',
  'A time traveller',
  'A professional chef',
  'An astronaut',
  'A billionaire inventor',
  'A mysterious magician',
  'A world-famous athlete',
  'A movie director',
  'A wildlife explorer',
  'A master musician',
  'A royal bodyguard',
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

function getRank(rp: number) {
  return [...RANKS].reverse().find((rank) => rp >= rank.min) ?? RANKS[0]
}

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function extractRoomId(data: unknown): string | null {
  if (typeof data === 'string' && data.length > 0) return data

  if (Array.isArray(data)) {
    for (const item of data) {
      const id = extractRoomId(item)
      if (id) return id
    }
  }

  if (data && typeof data === 'object') {
    const result = data as RpcRoomResult

    const candidates = [
      result.room_id,
      result.id,
      result.roomId,
    ]

    for (const candidate of candidates) {
      if (typeof candidate === 'string' && candidate.length > 0) {
        return candidate
      }
    }
  }

  return null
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
  const [gameInput, setGameInput] = useState('')
  const [gameStarted, setGameStarted] = useState(false)
  const [gameChoice, setGameChoice] = useState<[string, string] | null>(null)
  const [selectedChoice, setSelectedChoice] = useState('')
  const [privateSecret, setPrivateSecret] = useState('')
  const [isDrawing, setIsDrawing] = useState(false)
  const [canvasColor, setCanvasColor] = useState('#111111')
  const [brush, setBrush] = useState(5)
  const [rankCelebration, setRankCelebration] = useState(false)
  const [savingUsername, setSavingUsername] = useState(false)

  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const noticeTimerRef = useRef<number | null>(null)
  const cancelledRef = useRef(false)

  const notify = useCallback((message: string) => {
    setNotice(message)

    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current)
    }

    noticeTimerRef.current = window.setTimeout(() => {
      setNotice('')
      noticeTimerRef.current = null
    }, 4000)
  }, [])

  const loadProfile = useCallback(async (id: string) => {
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
  }, [notify])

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
    cancelledRef.current = false

    async function initialise() {
      if (!supabase) {
        notify('Supabase configuration is missing. Check your Cloudflare environment variables.')
        setLoading(false)
        return
      }

      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()

      if (sessionError) {
        notify('Could not connect to Spriggo. Please refresh.')
        setLoading(false)
        return
      }

      let user = sessionData.session?.user ?? null

      if (!user) {
        const { data, error } = await supabase.auth.signInAnonymously()

        if (error || !data.user) {
          notify('Could not connect to Spriggo. Please refresh and try again.')
          setLoading(false)
          return
        }

        user = data.user
      }

      if (cancelled) return

      setUserId(user.id)
      await loadProfile(user.id)
      await loadLeaderboard()

      if (!cancelled) setLoading(false)
    }

    void initialise()

    return () => {
      cancelled = true
      cancelledRef.current = true

      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current)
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
      const matchesCategory =
        category === 'All' || game.category === category

      const query = search.trim().toLowerCase()

      const matchesSearch =
        !query ||
        game.name.toLowerCase().includes(query) ||
        game.description.toLowerCase().includes(query)

      return matchesCategory && matchesSearch
    })
  }, [category, search])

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
        .upsert(
          { id: userId, username: clean },
          { onConflict: 'id' }
        )

      if (error) {
        if (error.code === '23505') {
          notify('That username is already taken.')
        } else {
          notify(`Could not save username: ${error.message}`)
        }
        return
      }

      setUsername(clean)

      if (channelRef.current) {
        await channelRef.current.track({
          username: clean,
          rp: rankXp,
          isHost,
        })
      }

      notify('Username saved.')
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : 'Could not save your username.'
      )
    } finally {
      setSavingUsername(false)
    }
  }

  function resetGameState() {
    setGameStarted(false)
    setGamePrompt('')
    setGameInput('')
    setPrivateSecret('')
    setGameChoice(null)
    setSelectedChoice('')
    setIsDrawing(false)

    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')

    if (canvas && context) {
      context.clearRect(0, 0, canvas.width, canvas.height)
    }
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
        const state = channel.presenceState()
        const onlinePlayers: Player[] = []

        Object.entries(state).forEach(([id, entries]) => {
          const entry = entries[0] as {
            username?: string
            rp?: number
            isHost?: boolean
          } | undefined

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

        if (typeof state.gameStarted === 'boolean') {
          setGameStarted(state.gameStarted)
        }

        if (typeof state.gamePrompt === 'string') {
          setGamePrompt(state.gamePrompt)
        }

        if (state.gameChoice !== undefined) {
          setGameChoice(state.gameChoice)
          setSelectedChoice('')
        }
      })
      .on('broadcast', { event: 'draw' }, ({ payload }) => {
        const stroke = payload as {
          x: number
          y: number
          px: number
          py: number
          color: string
          width: number
        }

        if (
          typeof stroke.x === 'number' &&
          typeof stroke.y === 'number' &&
          typeof stroke.px === 'number' &&
          typeof stroke.py === 'number'
        ) {
          drawLine(
            stroke.px,
            stroke.py,
            stroke.x,
            stroke.y,
            stroke.color,
            stroke.width
          )
        }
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

  async function loadRoomById(roomId: string): Promise<Room | null> {
    if (!supabase) return null

    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', roomId)
      .single()

    if (error || !data) {
      throw new Error(error?.message ?? 'Could not load the room.')
    }

    return data as Room
  }

  async function createRoom(game: GameId) {
    if (!supabase || !userId || roomLoading) return

    if (!username) {
      notify('Choose a username before creating a room.')
      return
    }

    setRoomLoading(true)

    try {
      const roomCode = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase()

      const { error } = await supabase.rpc('spriggo_create_room', {
        p_room_code: roomCode,
        p_game: game,
      })

      if (error) throw error

      const { data: roomData, error: roomError } = await supabase
        .from('rooms')
        .select('id, room_code, game, host_id, status')
        .eq('room_code', roomCode)
        .eq('host_id', userId)
        .single()

      if (roomError) {
        throw new Error(
          `Room was created, but could not be retrieved: ${roomError.message}`
        )
      }

      if (!roomData) {
        throw new Error('The newly created room could not be found.')
      }

      await connectRoom(roomData as Room)

      notify('Room created. Share your code with your friends.')
    } catch (error) {
      notify(
        `Could not create room: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      )
    } finally {
      setRoomLoading(false)
    }
  }

  async function joinRoom() {
    if (!supabase || !userId || roomLoading) return

    if (!username) {
      notify('Choose a username before joining a room.')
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

      const roomId = extractRoomId(data)

      if (!roomId) {
        throw new Error(
          `The join-room function returned an unexpected result: ${JSON.stringify(data)}`
        )
      }

      const roomData = await loadRoomById(roomId)

      if (!roomData) {
        throw new Error('Could not load the room.')
      }

      await connectRoom(roomData)
      setShowJoin(false)
      setRoomInput('')
      notify('You joined the room.')
    } catch (error) {
      notify(
        `Could not join room: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      )
    } finally {
      setRoomLoading(false)
    }
  }

  async function sendMessage() {
    const cleanMessage = chatDraft.trim()

    if (!cleanMessage || !channelRef.current || !userId) return

    const message: Message = {
      id: makeId(),
      user_id: userId,
      username: username || 'Player',
      message: cleanMessage.slice(0, 300),
      created_at: new Date().toISOString(),
    }

    setMessages((current) => [...current, message].slice(-100))
    setChatDraft('')

    const { error } = await channelRef.current.send({
      type: 'broadcast',
      event: 'chat',
      payload: message,
    })

    if (error) {
      notify('Your message could not be sent.')
    }
  }

  async function broadcastGameState(state: GameBroadcast) {
    if (!channelRef.current) return

    const { error } = await channelRef.current.send({
      type: 'broadcast',
      event: 'game-state',
      payload: state,
    })

    if (error) {
      notify('Could not synchronize the game with other players.')
    }
  }

  async function getPrivateGameSecret() {
    if (!supabase || !room) return ''

    const { data, error } = await supabase.rpc(
      'spriggo_get_my_game_secret',
      { p_room_id: room.id }
    )

    if (error || !data) return ''

    if (typeof data === 'string') return data

    const value = (
      Array.isArray(data) ? data[0] : data
    ) as Record<string, unknown> | null

    if (!value) return ''

    const secret =
      value.secret_answer ??
      value.secret ??
      value.word ??
      value.role ??
      value.identity

    return typeof secret === 'string' ? secret : ''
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

      if (!secret) {
        notify('Enter the secret answer before starting.')
        return
      }
    }

    if (room.game === 'draw') {
      secret = randomItem(DRAW_WORDS)
    }

    if (room.game === 'identity') {
      secret = randomItem(IDENTITIES)
    }

    try {
      const { error } = await supabase.rpc('spriggo_start_game', {
        p_room_id: room.id,
        p_secret_answer: secret || null,
      })

      if (error) throw error

      const privateValue = await getPrivateGameSecret()

      if (privateValue) {
        setPrivateSecret(privateValue)
      } else if (room.game === 'draw' || room.game === 'identity') {
        setPrivateSecret(secret)
      }

      let prompt = ''
      let selectedPair: [string, string] | null = null

      if (room.game === 'truth') {
        prompt = randomItem(TRUTHS)
      } else if (room.game === 'draw') {
        prompt = 'The drawer has received a secret word.'
      } else if (room.game === 'rather') {
        selectedPair = randomItem(WOULD_YOU_RATHER)
      } else if (room.game === 'identity') {
        prompt = 'Your secret identity is ready. Keep it hidden.'
      } else {
        prompt = 'Ask yes-or-no questions to discover the answer.'
      }

      setGameStarted(true)
      setGamePrompt(prompt)
      setGameChoice(selectedPair)
      setSelectedChoice('')

      await broadcastGameState({
        gameStarted: true,
        gamePrompt: prompt,
        gameChoice: selectedPair,
      })
    } catch (error) {
      notify(
        `Could not start game: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      )
    }
  }

  async function nextPrompt() {
    if (!room || !isHost) return

    if (room.game === 'truth') {
      const prompt = randomItem(TRUTHS)
      setGamePrompt(prompt)
      await broadcastGameState({
        gameStarted: true,
        gamePrompt: prompt,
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
      const { data, error } = await supabase.rpc('spriggo_check_guess', {
        p_room_id: room.id,
        p_guess: gameInput.trim(),
      })

      if (error) throw error

      const result = data as
        | { correct?: boolean; message?: string }
        | boolean

      if (
        result === true ||
        (typeof result === 'object' && result?.correct)
      ) {
        notify('Correct guess!')
      } else {
        notify('Not quite. Try again.')
      }

      setGameInput('')
    } catch (error) {
      notify(
        `Could not check guess: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      )
    }
  }

  async function chooseSecretIdentity() {
    const secret = await getPrivateGameSecret()

    if (!secret) {
      notify('Your secret identity is not available yet.')
      return
    }

    setPrivateSecret(secret)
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

  function beginDrawing(event: PointerEvent<HTMLCanvasElement>) {
    if (!room || room.game !== 'draw' || !isHost) return

    const canvas = canvasRef.current
    if (!canvas) return

    canvas.setPointerCapture(event.pointerId)

    const position = pointerPosition(event)

    ;(
      canvas as HTMLCanvasElement & {
        lastPoint?: { x: number; y: number }
      }
    ).lastPoint = position

    setIsDrawing(true)
  }

  function continueDrawing(event: PointerEvent<HTMLCanvasElement>) {
    if (!isDrawing || !room || !isHost) return

    const canvas = canvasRef.current
    if (!canvas) return

    const position = pointerPosition(event)

    const drawable = canvas as HTMLCanvasElement & {
      lastPoint?: { x: number; y: number }
    }

    const previous = drawable.lastPoint ?? position

    drawLine(
      previous.x,
      previous.y,
      position.x,
      position.y,
      canvasColor,
      brush
    )

    drawable.lastPoint = position

    void channelRef.current?.send({
      type: 'broadcast',
      event: 'draw',
      payload: {
        px: previous.x,
        py: previous.y,
        x: position.x,
        y: position.y,
        color: canvasColor,
        width: brush,
      },
    })
  }

  function stopDrawing() {
    setIsDrawing(false)

    const canvas = canvasRef.current as
      | (HTMLCanvasElement & {
          lastPoint?: { x: number; y: number }
        })
      | null

    if (canvas) delete canvas.lastPoint
  }

  function clearCanvas() {
    if (!isHost) return

    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')

    if (canvas && context) {
      context.clearRect(0, 0, canvas.width, canvas.height)
    }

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

  const gameName =
    GAMES.find((game) => game.id === activeGame)?.name ?? 'Game'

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
          <span className="topbar-username">
            {username || 'NEW PLAYER'}
          </span>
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
          <button
            onClick={() => setNotice('')}
            aria-label="Close notice"
          >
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
              <div className="game-count">
                05 EXPERIENCES / ONE PLATFORM
              </div>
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
                    className={
                      category === item ? 'category-active' : ''
                    }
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
              <div className="empty-state">
                NO GAMES MATCH YOUR SEARCH.
              </div>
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
                  onChange={(event) =>
                    setUsernameInput(event.target.value)
                  }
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
                      <strong>
                        {player.rp.toLocaleString()} RP
                      </strong>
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
            <span>
              SPRIGGO / MULTIPLAYER / {room.room_code}
            </span>
          </div>

          <section className="room-header">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                MULTIPLAYER SESSION
              </div>
              <h1>
                {gameName}<span>.</span>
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
                      <label className="field-label">
                        SECRET ANSWER
                      </label>
                      <input
                        value={gameInput}
                        onChange={(event) =>
                          setGameInput(event.target.value)
                        }
                        placeholder="Enter the secret object or person..."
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
                      <div className="prompt-label">
                        THE QUESTION
                      </div>
                      <h2>{gamePrompt}</h2>
                      <p>Take turns answering honestly.</p>

                      {isHost && (
                        <button
                          className="primary-button"
                          onClick={() => void nextPrompt()}
                        >
                          NEXT QUESTION <ArrowRight size={17} />
                        </button>
                      )}
                    </div>
                  )}

                  {room.game === 'questions' && (
                    <div className="prompt-game">
                      <div className="prompt-label">
                        TWENTY QUESTIONS
                      </div>
                      <h2>What is the secret answer?</h2>
                      <p>
                        Ask the host yes-or-no questions and narrow it down.
                      </p>
                      <div className="game-answer-row">
                        <input
                          value={gameInput}
                          onChange={(event) =>
                            setGameInput(event.target.value)
                          }
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              void sendMessage()
                            }
                          }}
                          placeholder="Ask your question in the room chat..."
                        />
                        <button onClick={() => void sendMessage()}>
                          <Send size={17} />
                        </button>
                      </div>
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
                            {isHost
                              ? `YOUR WORD: ${privateSecret || 'Loading...'}`
                              : 'GUESS THE DRAWING'}
                          </h2>
                        </div>

                        {isHost && (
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

                      {isHost ? (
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
                                canvasColor === color
                                  ? 'color-selected'
                                  : ''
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
                          />
                          <button onClick={() => void checkGuess()}>
                            <Send size={17} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {room.game === 'rather' && (
                    <div className="prompt-game">
                      <div className="prompt-label">
                        WOULD YOU RATHER?
                      </div>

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
                      <div className="prompt-label">
                        SECRET IDENTITY
                      </div>
                      <div className="identity-symbol">
                        <EyeOff size={37} />
                      </div>
                      <h2>WHO ARE YOU?</h2>
                      <p>
                        Your identity is private. Ask questions to discover
                        your role.
                      </p>
                      <button
                        className="secondary-button"
                        onClick={() => void chooseSecretIdentity()}
                      >
                        REVEAL MY IDENTITY <Eye size={16} />
                      </button>

                      {privateSecret && (
                        <div className="private-secret">
                          <span>YOUR PRIVATE IDENTITY</span>
                          <strong>{privateSecret}</strong>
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
                  <p className="empty-players">
                    Waiting for players...
                  </p>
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
                    onChange={(event) =>
                      setChatDraft(event.target.value)
                    }
                    placeholder="Say something..."
                    maxLength={300}
                  />
                  <button
                    type="submit"
                    disabled={!chatDraft.trim()}
                  >
                    <Send size={17} />
                  </button>
                </form>
              </section>
            </aside>
          </div>
        </main>
      )}

      {showJoin && (
        <div
          className="modal-backdrop"
          onClick={() => setShowJoin(false)}
        >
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

            <label className="field-label">ROOM CODE</label>
            <input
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
