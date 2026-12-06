
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  ArrowLeft, ArrowRight, Check, ChevronDown, Copy, Crown, DoorOpen,
  Gamepad2, Link2, MessageCircle, Play, Plus, Send, Shield,
  Sparkles, Users, X, Zap
} from 'lucide-react'

type GameId = 'truth' | 'questions' | 'draw' | 'rather' | 'identity'
type Game = {
  id: GameId
  name: string
  category: string
  description: string
  players: string
  color: string
  tag: string
}
type Player = { id: string; name: string; isHost?: boolean }
type Message = { id: string; name: string; text: string; time: string }
type Room = {
  id: string
  code: string
  gameId: GameId
  hostId: string
  players: Player[]
  started: boolean
  messages: Message[]
  data: Record<string, any>
}

const GAMES: Game[] = [
  {
    id: 'truth',
    name: 'Truth or Dare',
    category: 'Conversation',
    description: 'Bold questions, ridiculous dares and stories you will remember.',
    players: '2–12 players',
    color: '#ff718b',
    tag: 'BREAK THE ICE'
  },
  {
    id: 'questions',
    name: '20 Questions',
    category: 'Conversation',
    description: 'Ask clever yes-or-no questions and uncover the hidden answer.',
    players: '2–8 players',
    color: '#a58bff',
    tag: 'THINK FAST'
  },
  {
    id: 'draw',
    name: 'Skribblo',
    category: 'Creative',
    description: 'Draw the mystery word. Your friends have to figure it out.',
    players: '2–10 players',
    color: '#52d6c4',
    tag: 'DRAW & GUESS'
  },
  {
    id: 'rather',
    name: 'Would You Rather?',
    category: 'Party',
    description: 'Two impossible choices. Pick a side and defend your decision.',
    players: '2–12 players',
    color: '#ffbd62',
    tag: 'PICK A SIDE'
  },
  {
    id: 'identity',
    name: 'Secret Identity',
    category: 'Party',
    description: 'Read the clues, find the impostor and vote before the reveal.',
    players: '4–10 players',
    color: '#9aabff',
    tag: 'BLUFF & REVEAL'
  }
]

const RANKS = [
  { name: 'ROOKIE', min: 0, color: '#9299a5' },
  { name: 'BRONZE', min: 100, color: '#b87948' },
  { name: 'SILVER', min: 300, color: '#b9c5d3' },
  { name: 'GOLD', min: 600, color: '#f5c542' },
  { name: 'PLATINUM', min: 1000, color: '#42d7c5' },
  { name: 'DIAMOND', min: 1600, color: '#56b7ff' },
  { name: 'MASTER', min: 2500, color: '#a77bff' },
  { name: 'GRANDMASTER', min: 4000, color: '#ff668d' },
  { name: 'MYTHIC', min: 6500, color: '#ff405b' },
  { name: 'UNEMPLOYED', min: 10000, color: '#f4d35e' }
]

const TRUTHS = [
  'What is something you pretend not to care about but secretly do?',
  'What is the most embarrassing thing in your search history?',
  'What is one lie you have told that got out of control?',
  'Who was your first fictional crush?',
  'What is something people misunderstand about you?',
  'What is the weirdest dream you can remember?',
  'What is your biggest irrational fear?',
  'What is one thing you would change about your past?',
  'What is the funniest reason you have ever been in trouble?',
  'What is a talent you wish you had?',
  'What is the most awkward message you have sent?',
  'What is something you have never admitted to your friends?',
  'What is your most useless skill?',
  'What is the strangest food combination you enjoy?',
  'When was the last time you laughed uncontrollably?',
  'What is one thing you would never post online?',
  'What is the worst excuse you have ever used?',
  'What is something you are secretly competitive about?',
  'What is the most childish thing you still do?',
  'What is one opinion you will defend forever?',
  'What is your most awkward school memory?',
  'What is something you wish people asked you about?',
  'What is the funniest nickname you have ever had?',
  'What is one thing you would do if nobody judged you?',
  'What is the most ridiculous thing you believed as a child?'
]

const DARES = [
  'Speak in a dramatic movie-trailer voice for one round.',
  'Invent a five-second victory dance.',
  'Describe your day using only three words.',
  'Give everyone in the room a ridiculous nickname.',
  'Try to make the group laugh in twenty seconds.',
  'Talk like a news reporter until your next turn.',
  'Create a slogan for the person on your left.',
  'Sing the chorus of a song you know.',
  'Do your best impression of a cartoon character.',
  'Explain how to make a sandwich like a scientist.',
  'Tell a story using exactly ten words.',
  'Make up a new handshake with someone in the room.',
  'Give a motivational speech about doing absolutely nothing.',
  'Say the alphabet backwards as far as you can.',
  'Describe your favourite film without naming it.',
  'Invent a new holiday and explain its rules.',
  'Speak in questions for the next two turns.',
  'Make up a short rap about the room.',
  'Try to pronounce a difficult word three times.',
  'Give an acceptance speech for winning an imaginary award.',
  'Describe an ordinary object as if it were priceless.',
  'Make a sound effect for every player in the room.',
  'Tell everyone your most dramatic fake news headline.',
  'Create a ten-second advertisement for your shoe.',
  'Say something nice about every player.'
]

const RATHER = [
  ['Explore the deepest ocean', 'Explore outer space'],
  ['Always be ten minutes early', 'Always be twenty minutes late'],
  ['Give up music', 'Give up movies'],
  ['Have a pause button for life', 'Have a rewind button for life'],
  ['Travel anywhere for free', 'Eat anywhere for free'],
  ['Read minds', 'See the future'],
  ['Never use social media again', 'Never watch television again'],
  ['Be famous but misunderstood', 'Be unknown but respected'],
  ['Have unlimited books', 'Have unlimited games'],
  ['Live by the beach', 'Live in the mountains'],
  ['Always tell the truth', 'Always know when someone lies'],
  ['Be able to fly', 'Be able to teleport'],
  ['Have a photographic memory', 'Learn any skill instantly'],
  ['Win every argument', 'Never have an argument'],
  ['Have unlimited energy', 'Need only two hours of sleep'],
  ['Be the funniest person in the room', 'Be the smartest person in the room'],
  ['Give up your favourite food', 'Give up your favourite drink'],
  ['Live without a phone', 'Live without a computer'],
  ['Have a personal chef', 'Have a personal driver'],
  ['Be able to speak every language', 'Be able to play every instrument'],
  ['Always have perfect timing', 'Always have perfect luck'],
  ['Know every secret', 'Have every question answered'],
  ['Be stuck in a comedy film', 'Be stuck in an action film'],
  ['Have a rewind button', 'Have a fast-forward button'],
  ['Be brilliant at one thing', 'Be good at everything']
]

const DRAW_WORDS = [
  'AIRPLANE', 'ASTRONAUT', 'BACKPACK', 'BASKETBALL', 'BEACH',
  'BICYCLE', 'BIRTHDAY', 'BRIDGE', 'BURGER', 'BUTTERFLY',
  'CAMERA', 'CAMPFIRE', 'CASTLE', 'CAT', 'CLOCK',
  'CLOUD', 'COCONUT', 'COMPUTER', 'CROWN', 'DINOSAUR',
  'DRAGON', 'ELEPHANT', 'FIREWORKS', 'FOOTBALL', 'GUITAR',
  'HAMBURGER', 'HELICOPTER', 'ICE CREAM', 'ISLAND', 'JELLYFISH',
  'KANGAROO', 'KEYBOARD', 'LADDER', 'LIGHTHOUSE', 'LION',
  'MOUNTAIN', 'MUSHROOM', 'OCTOPUS', 'ORANGE', 'PALACE',
  'PENGUIN', 'PIRATE', 'PIZZA', 'PLANET', 'RAINBOW',
  'ROBOT', 'ROCKET', 'SANDWICH', 'SHARK', 'SKATEBOARD',
  'SNOWMAN', 'SPIDER', 'SUNFLOWER', 'TELESCOPE', 'TIGER',
  'TORNADO', 'TREASURE', 'TURTLE', 'UMBRELLA', 'VOLCANO'
]

const rand = (max: number) => Math.floor(Math.random() * max)
const pick = <T,>(items: T[]) => items[rand(items.length)]
const makeCode = () => Math.random().toString(36).slice(2, 8).toUpperCase()
const cleanName = (value: string) =>
  value.trim().replace(/[^\p{L}\p{N}_]/gu, '').slice(0, 16)

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
) as string | undefined

const supabase: SupabaseClient | null =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true }
      })
    : null

function getRank(points: number) {
  return [...RANKS].reverse().find(rank => points >= rank.min) || RANKS[0]
}

export default function App() {
  const [userId, setUserId] = useState('')
  const [username, setUsername] = useState(localStorage.getItem('spriggo_name') || '')
  const [nameDraft, setNameDraft] = useState('')
  const [showName, setShowName] = useState(!localStorage.getItem('spriggo_name'))
  const [rankXp, setRankXp] = useState(0)
  const [leaderboard, setLeaderboard] = useState<any[]>([])
  const [activeGame, setActiveGame] = useState<Game | null>(null)
  const [room, setRoom] = useState<Room | null>(null)
  const [roomInput, setRoomInput] = useState('')
  const [showJoin, setShowJoin] = useState(false)
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [chatDraft, setChatDraft] = useState('')
  const [gameInput, setGameInput] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [rankCelebration, setRankCelebration] = useState(false)
  const [privateSecret, setPrivateSecret] = useState<any>(null)
  const [myVote, setMyVote] = useState('')
  const [canvasColor, setCanvasColor] = useState('#29243d')
  const [brush, setBrush] = useState(5)

  const channelRef = useRef<any>(null)
  const roomRef = useRef<Room | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const remotePointRef = useRef<{ x: number; y: number } | null>(null)

  const currentRank = getRank(rankXp)
  const nextRank = RANKS.find(rank => rank.min > rankXp)
  const rankProgress = nextRank
    ? Math.min(100, ((rankXp - currentRank.min) / (nextRank.min - currentRank.min)) * 100)
    : 100

  const filteredGames = useMemo(() => GAMES.filter(game => {
    const matchesCategory = category === 'All' || game.category === category
    const matchesSearch = `${game.name} ${game.description}`
      .toLowerCase().includes(search.toLowerCase())
    return matchesCategory && matchesSearch
  }), [category, search])

  const notify = useCallback((message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3000)
  }, [])

  const publish = useCallback((next: Room) => {
    roomRef.current = next
    setRoom(next)
    channelRef.current?.send({
      type: 'broadcast',
      event: 'room-state',
      payload: { room: next }
    })
  }, [])

  const loadProfile = useCallback(async (id: string) => {
    if (!supabase) return
    const { data } = await supabase
      .from('profiles')
      .select('rp, username')
      .eq('id', id)
      .maybeSingle()

    if (data) {
      setRankXp(Number(data.rp || 0))
      if (!localStorage.getItem('spriggo_name') && data.username) {
        setUsername(data.username)
      }
    }

    const { data: leaders } = await supabase
      .from('leaderboard')
      .select('player_id, rp')
      .order('rp', { ascending: false })
      .limit(50)

    if (leaders) setLeaderboard(leaders)
  }, [])

  useEffect(() => {
    let cancelled = false

    async function initialise() {
      if (!supabase) return

      const { data: sessionData } = await supabase.auth.getSession()
      let user = sessionData.session?.user

      if (!user) {
        const { data, error } = await supabase.auth.signInAnonymously()
        if (error) {
          notify('Could not connect to Spriggo. Please refresh and try again.')
          return
        }
        user={user ?? undefined}
      }

      if (!user || cancelled) return
      setUserId(user.id)
      await loadProfile(user.id)
    }

    initialise()

    return () => {
      cancelled = true
      channelRef.current?.unsubscribe()
    }
  }, [loadProfile, notify])

  useEffect(() => {
    roomRef.current = room
  }, [room])

  const saveName = () => {
    const value = cleanName(nameDraft)
    if (value.length < 3) {
      notify('Your name needs at least 3 characters.')
      return
    }

    localStorage.setItem('spriggo_name', value)
    setUsername(value)
    setShowName(false)
    setNameDraft('')
  }

  const closeRoom = () => {
    channelRef.current?.unsubscribe()
    channelRef.current = null
    roomRef.current = null
    setRoom(null)
    setActiveGame(null)
    setPrivateSecret(null)
    setMyVote('')
    setGameInput('')
  }

  const connectRoom = async (roomId: string, code: string, game: Game, hostId: string) => {
    if (!supabase || !userId) {
      notify('Connecting to Spriggo. Try again in a moment.')
      return
    }

    channelRef.current?.unsubscribe()

    const isHost = hostId === userId
    const initialRoom: Room = {
      id: roomId,
      code,
      gameId: game.id,
      hostId,
      players: [{ id: userId, name: username, isHost }],
      started: false,
      messages: [],
      data: {}
    }

    setRoom(initialRoom)
    roomRef.current = initialRoom
    setActiveGame(game)

    const channel = supabase.channel(`spriggo-room-${roomId}`, {
      config: {
        presence: { key: userId },
        broadcast: { self: false }
      }
    })

    channel.on('broadcast', { event: 'room-state' }, ({ payload }: any) => {
      if (payload?.room) {
        const incoming = payload.room as Room
        setRoom(old => old ? { ...old, ...incoming } : incoming)
        roomRef.current = incoming
      }
    })

    channel.on('broadcast', { event: 'request-state' }, () => {
      const latest = roomRef.current
      if (isHost && latest) {
        channel.send({
          type: 'broadcast',
          event: 'room-state',
          payload: { room: latest }
        })
      }
    })

    channel.on('broadcast', { event: 'draw-start' }, ({ payload }: any) => {
      const context = canvasRef.current?.getContext('2d')
      if (!context || !payload) return
      context.beginPath()
      context.moveTo(payload.x, payload.y)
      context.strokeStyle = payload.color
      context.lineWidth = payload.brush
      context.lineCap = 'round'
      remotePointRef.current = { x: payload.x, y: payload.y }
    })

    channel.on('broadcast', { event: 'draw' }, ({ payload }: any) => {
      const context = canvasRef.current?.getContext('2d')
      if (!context || !payload) return
      const previous = remotePointRef.current
      context.beginPath()
      context.moveTo(previous?.x ?? payload.x, previous?.y ?? payload.y)
      context.lineTo(payload.x, payload.y)
      context.strokeStyle = payload.color
      context.lineWidth = payload.brush
      context.lineCap = 'round'
      context.stroke()
      remotePointRef.current = { x: payload.x, y: payload.y }
    })

    channel.on('broadcast', { event: 'draw-end' }, () => {
      remotePointRef.current = null
    })

    channel.on('broadcast', { event: 'draw-clear' }, () => {
      const context = canvasRef.current?.getContext('2d')
      if (context && canvasRef.current) {
        context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
      }
      remotePointRef.current = null
    })

    channel.on('presence', { event: 'sync' }, () => {
      const peers = Object.values(channel.presenceState()).flat() as any[]
      const players: Player[] = peers.map(peer => ({
        id: peer.id,
        name: peer.name || 'Player',
        isHost: peer.id === hostId
      }))

      setRoom(old => old ? { ...old, players } : old)
    })

    channel.subscribe(async (status: string) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ id: userId, name: username })
        if (!isHost) {
          channel.send({
            type: 'broadcast',
            event: 'request-state',
            payload: { id: userId }
          })
        }
      }
    })

    channelRef.current = channel
  }

  const createRoom = async (game: Game) => {
    if (!supabase || !userId) {
      notify('Spriggo is still connecting. Try again in a moment.')
      return
    }

    setLoading(true)
    try {
      let code = makeCode()
      let result = await supabase.rpc('spriggo_create_room', {
        p_room_code: code,
        p_game: game.id
      })

      if (result.error) {
        notify(result.error.message)
        return
      }

      const roomId = result.data as string
      const { data: roomData, error } = await supabase
        .from('rooms')
        .select('id, room_code, game, host_id')
        .eq('id', roomId)
        .single()

      if (error || !roomData) {
        notify('Room created, but its details could not be loaded.')
        return
      }

      await connectRoom(
        roomData.id,
        roomData.room_code,
        game,
        roomData.host_id || userId
      )
      setShowJoin(false)
    } finally {
      setLoading(false)
    }
  }

  const joinRoom = async () => {
    if (!supabase || !userId) {
      notify('Spriggo is still connecting. Try again in a moment.')
      return
    }

    const code = roomInput.trim().toUpperCase()
    if (code.length !== 6) {
      notify('Enter the six-character room code.')
      return
    }

    setLoading(true)
    try {
      const { data: roomId, error } = await supabase.rpc('spriggo_join_room', {
        p_room_code: code
      })

      if (error || !roomId) {
        notify(error?.message || 'Room not found or no longer accepting players.')
        return
      }

      const { data: roomData, error: roomError } = await supabase
        .from('rooms')
        .select('id, room_code, game, host_id')
        .eq('id', roomId)
        .single()

      if (roomError || !roomData) {
        notify('Could not load that room.')
        return
      }

      const game = GAMES.find(item => item.id === roomData.game)
      if (!game) {
        notify('That room uses an unsupported game.')
        return
      }

      await connectRoom(roomData.id, roomData.room_code, game, roomData.host_id)
      setShowJoin(false)
      setRoomInput('')
    } finally {
      setLoading(false)
    }
  }

  const startGame = async () => {
    if (!supabase || !room || room.hostId !== userId) return

    let secret: string | null = null
    if (room.gameId === 'questions' || room.gameId === 'draw') {
      secret = gameInput.trim()
      if (!secret) {
        notify(room.gameId === 'questions'
          ? 'Enter the secret answer before starting.'
          : 'Enter the drawing word before starting.')
        return
      }
    }

    setLoading(true)
    const { error } = await supabase.rpc('spriggo_start_game', {
      p_room_id: room.id,
      p_secret: secret
    })
    setLoading(false)

    if (error) {
      notify(error.message)
      return
    }

    const next = { ...room, started: true, data: { ...room.data, phase: 'playing' } }
    publish(next)

    const { data: secretData } = await supabase.rpc('spriggo_get_my_game_secret', {
      p_room_id: room.id
    })
    setPrivateSecret(secretData || null)
    setGameInput('')
  }

  const sendMessage = () => {
    if (!room || !chatDraft.trim()) return
    const message: Message = {
      id: crypto.randomUUID(),
      name: username,
      text: chatDraft.trim().slice(0, 240),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    publish({
      ...room,
      messages: [...room.messages.slice(-39), message]
    })
    setChatDraft('')
  }

  const updateGame = (patch: Record<string, any>) => {
    if (!room || room.hostId !== userId) return
    publish({ ...room, data: { ...room.data, ...patch } })
  }

  const checkGuess = async () => {
    if (!supabase || !room || !gameInput.trim()) return
    const { data, error } = await supabase.rpc('spriggo_check_guess', {
      p_room_id: room.id,
      p_guess: gameInput.trim()
    })

    if (error) {
      notify(error.message)
      return
    }

    if (data === true) {
      notify('Correct answer!')
      publish({ ...room, data: { ...room.data, phase: 'solved' } })
    } else {
      notify('Not quite. Keep guessing.')
    }
    setGameInput('')
  }

  const confirmResult = async (winnerId: string | null) => {
    if (!supabase || !room) return
    const { data, error } = await supabase.rpc('spriggo_confirm_match_result', {
      p_match_id: room.data.matchId,
      p_winner_id: winnerId
    })
    if (error) {
      notify(error.message)
      return
    }
    notify(data || 'Result submitted.')
    await loadProfile(userId)
  }

  const chooseGame = (game: Game) => {
    setActiveGame(game)
    setShowJoin(true)
  }

  const isHost = !!room && room.hostId === userId
  const currentGame = room ? GAMES.find(game => game.id === room.gameId) : null

  const drawPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!room || !isHost || !drawingRef.current) return
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const bounds = canvas.getBoundingClientRect()
    const x = (event.clientX - bounds.left) * canvas.width / bounds.width
    const y = (event.clientY - bounds.top) * canvas.height / bounds.height

    context.lineTo(x, y)
    context.strokeStyle = canvasColor
    context.lineWidth = brush
    context.lineCap = 'round'
    context.stroke()

    channelRef.current?.send({
      type: 'broadcast',
      event: 'draw',
      payload: { x, y, color: canvasColor, brush }
    })
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home">
          <span className="brand-mark"><Sparkles size={20} /></span>
          <span>spriggo<span className="brand-dot">.</span></span>
        </a>

        <nav>
          <a href="#games">Games</a>
          <a href="#rankings">Rankings</a>
          <a href="#how">How to play</a>
        </nav>

        <div className="top-actions">
          <span className={`status ${supabase && userId ? 'online' : 'offline'}`}>
            <i />{supabase && userId ? 'LIVE PLAY' : 'CONNECTING'}
          </span>
          <div className="rank-mini">
            <Crown size={13} />
            <b>{currentRank.name}</b>
            <small>{rankXp.toLocaleString()} RP</small>
          </div>
          <button className="user-pill" onClick={() => {
            setNameDraft(username)
            setShowName(true)
          }}>
            {username || 'Choose name'} <ChevronDown size={14} />
          </button>
        </div>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <div className="hero-kicker"><span className="sparkle-dot" /> THE INTERNET'S NEW PLAYGROUND</div>
            <h1>Make<br /><em>your</em> move<span className="period">.</span></h1>
            <p>Bring your people. Pick your game. Make a moment out of it. No passwords, no complicated setup. Just play.</p>
            <div className="hero-actions">
              <a className="primary big" href="#games"><Play size={17} /> Enter the playground</a>
              <a className="secondary big" href="#rankings">View the ranks <ArrowRight size={16} /></a>
            </div>
            <div className="hero-proof">
              <span><Users size={15} /> BUILT FOR YOUR CREW</span>
              <span><Zap size={14} /> QUICK ROUNDS. BIG ENERGY.</span>
            </div>
          </div>

          <div className="hero-art">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="hero-glow" />
            <div className="float-card card-draw"><b>DRAW IT</b><small>Can you guess?</small></div>
            <div className="float-card card-truth"><b>TRUTH OR DARE?</b><small>Your turn to choose</small></div>
            <div className="float-card card-chaos"><b>MAKE YOUR MOVE</b><small>Room is waiting</small></div>
            <div className="center-game">
              <div className="center-ring"><Gamepad2 size={76} /></div>
              <div className="center-stars">✦　✧　✦</div>
            </div>
            <div className="art-label">PICK A GAME <ArrowRight size={13} /></div>
          </div>
        </section>

        <section className="ticker">
          <span>PLAY TOGETHER</span><b>✦</b>
          <span>MAKE MEMORIES</span><b>✦</b>
          <span>FRIENDLY CHAOS</span><b>✦</b>
          <span>NO PASSWORDS</span><b>✦</b>
          <span>PLAY TOGETHER</span>
        </section>

        <section id="rankings" className="rank-section">
          <div className="rank-card">
            <div className="rank-card-head">
              <div>
                <span className="eyebrow">YOUR COMPETITIVE JOURNEY</span>
                <h2>Climb the <em>Spriggo ranks.</em></h2>
                <p>Earn Rank Points and work your way to the final rank.</p>
              </div>
              <div className="rank-emblem" style={{ '--rank-color': currentRank.color } as React.CSSProperties}>
                <Crown size={30} />
                <b>{currentRank.name}</b>
                <small>{rankXp.toLocaleString()} RP</small>
              </div>
            </div>

            <div className="rank-progress-meta">
              <span>{rankXp.toLocaleString()} RP</span>
              <span>{nextRank ? `${nextRank.min - rankXp} RP to ${nextRank.name}` : 'MAXIMUM RANK'}</span>
            </div>
            <div className="rank-progress"><span style={{ width: `${rankProgress}%` }} /></div>

            <div className="rank-ladder">
              {RANKS.map(rank => (
                <div
                  key={rank.name}
                  className={`rank-step ${currentRank.name === rank.name ? 'current' : ''}`}
                  style={{ '--rank-color': rank.color } as React.CSSProperties}
                >
                  <span className="rank-dot"><Crown size={13} /></span>
                  <b>{rank.name}</b>
                  <small>{rank.min.toLocaleString()} RP</small>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="games" className="games-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">THE PLAYGROUND</span>
              <h2>Pick your kind of <em>fun.</em></h2>
              <p>Five games. Different ways to bring your crew together.</p>
            </div>
            <div className="game-count"><strong>05</strong><span>GAMES<br />READY TO PLAY</span></div>
          </div>

          <div className="game-controls">
            <div className="filters">
              {['All', 'Conversation', 'Party', 'Creative'].map(item => (
                <button
                  key={item}
                  className={category === item ? 'filter active' : 'filter'}
                  onClick={() => setCategory(item)}
                >{item}</button>
              ))}
            </div>
            <input
              className="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Find a game..."
            />
          </div>

          <div className="game-grid">
            {filteredGames.map((game, index) => (
              <article
                className="game-card"
                key={game.id}
                style={{ '--accent': game.color } as React.CSSProperties}
              >
                <div className="game-card-top">
                  <span className="game-tag">{game.tag}</span>
                  <span className="card-number">0{index + 1}</span>
                </div>
                <div className="game-card-body">
                  <div className="card-meta"><span>{game.category}</span><span><Users size={13} /> {game.players}</span></div>
                  <h3>{game.name}</h3>
                  <p>{game.description}</p>
                  <button className="card-play" onClick={() => chooseGame(game)}>
                    Play game <ArrowRight size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
          {filteredGames.length === 0 && <div className="empty-state">No games found.</div>}
        </section>

        <section id="how" className="how-section">
          <div className="how-intro">
            <span className="eyebrow">NO FUSS, JUST FUN</span>
            <h2>You're three steps<br />from <em>game on.</em></h2>
            <p>You bring the people. Spriggo brings the fun.</p>
          </div>
          <div className="steps">
            <div className="step"><span>01</span><div className="step-icon"><Users /></div><h3>Pick a name</h3><p>No password. Choose the name your friends know you by.</p></div>
            <div className="step"><span>02</span><div className="step-icon"><Gamepad2 /></div><h3>Choose a game</h3><p>Find your vibe and create a room.</p></div>
            <div className="step"><span>03</span><div className="step-icon"><Link2 /></div><h3>Invite your crew</h3><p>Share the room code and play together.</p></div>
          </div>
        </section>

        <section className="cta-band">
          <div><span className="eyebrow">YOUR PEOPLE ARE WAITING</span><h2>Less scrolling.<br /><em>More playing.</em></h2></div>
          <a href="#games" className="primary big">Find your game <ArrowRight size={17} /></a>
          <div className="cta-deco">✳</div>
        </section>
      </main>

      <footer id="about">
        <a className="brand" href="#home"><span className="brand-mark"><Sparkles size={18} /></span><span>spriggo<span className="brand-dot">.</span></span></a>
        <div className="footer-mid"><b>Play Together. Connect. Compete. Repeat.</b><small>A little more fun in every link.</small></div>
        <div className="footer-credit">Designed and built by <b>spriggaun86</b></div>
        <div className="footer-bottom"><span>© 2026 Spriggo.</span><span><Shield size={13} /> Be kind. Play fair.</span></div>
      </footer>

      {showName && (
        <div className="modal-backdrop">
          <div className="modal">
            <button className="modal-close" onClick={() => setShowName(false)}><X /></button>
            <div className="modal-icon"><Sparkles /></div>
            <span className="eyebrow">WELCOME TO SPRIGGO</span>
            <h2>What should we call you?</h2>
            <p>Pick a name your friends will recognise. No password, no fuss.</p>
            <input
              autoFocus
              maxLength={16}
              value={nameDraft}
              onChange={event => setNameDraft(event.target.value)}
              onKeyDown={event => event.key === 'Enter' && saveName()}
              placeholder="Your username"
            />
            <small className="muted">3–16 characters · letters, numbers and underscores</small>
            <button className="primary full" onClick={saveName}>Let's play <ArrowRight size={16} /></button>
          </div>
        </div>
      )}

      {showJoin && activeGame && (
        <div className="modal-backdrop">
          <div className="modal">
            <button className="modal-close" onClick={() => setShowJoin(false)}><X /></button>
            <span className="eyebrow">{activeGame.category.toUpperCase()}</span>
            <h2>{activeGame.name}</h2>
            <p>{activeGame.description}</p>
            <button className="primary full" disabled={loading || !userId} onClick={() => createRoom(activeGame)}>
              <Plus size={16} /> {loading ? 'Creating...' : 'Create a room'}
            </button>
            <div className="modal-divider"><span>OR JOIN A FRIEND</span></div>
            <div className="join-row">
              <input
                maxLength={6}
                value={roomInput}
                onChange={event => setRoomInput(event.target.value.toUpperCase())}
                placeholder="Enter room code"
              />
              <button className="secondary" disabled={loading || !userId} onClick={joinRoom}>
                Join <ArrowRight size={15} />
              </button>
            </div>
            <small className="muted">Room codes are shared by the person who created the room.</small>
          </div>
        </div>
      )}

      {room && currentGame && (
        <div className="room-overlay">
          <div className="room-header">
            <button className="back-btn" onClick={closeRoom}><ArrowLeft size={16} /> Back to games</button>
            <div className="room-game-title"><b>{currentGame.name}</b><span className="room-code-mini">{room.code}</span></div>
            <button className="icon-btn" onClick={() => {
              navigator.clipboard?.writeText(room.code)
              notify('Room code copied')
            }}><Copy size={16} /></button>
          </div>

          <div className="room-layout">
            <div className="room-main">
              {!room.started ? (
                <div className="lobby-panel">
                  <div className="lobby-top">
                    <div><span className="eyebrow">ROOM LOBBY</span><h2>{currentGame.name}</h2><p>Invite your people and start when everyone is ready.</p></div>
                    <div className="room-code"><small>ROOM CODE</small><strong>{room.code}</strong></div>
                  </div>
                  <div className="players-grid">
                    {room.players.map(player => (
                      <div className="player-chip" key={player.id}>
                        <div className="avatar">{player.name.slice(0, 1).toUpperCase()}</div>
                        <div><b>{player.name}</b><small>{player.isHost ? 'Host' : 'Player'}</small></div>
                        {player.isHost && <Crown size={16} />}
                      </div>
                    ))}
                  </div>
                  <div className="lobby-actions">
                    <span className="muted"><Users size={15} /> {room.players.length} players connected</span>
                    {isHost
                      ? <button className="primary" disabled={loading || room.players.length < 2} onClick={startGame}><Play size={16} /> {loading ? 'Starting...' : 'Start game'}</button>
                      : <span className="waiting">Waiting for host to start</span>}
                  </div>
                  {isHost && room.players.length < 2 && <p className="tiny-note">At least two players are needed to start.</p>}
                </div>
              ) : (
                <div className="play-area">
                  {room.gameId === 'truth' && (
                    <>
                      <div className="game-prompt"><span className="eyebrow">THE NEXT PROMPT</span><h2>Truth or <em>Dare?</em></h2><p>Choose your challenge. Keep it fun and respect everyone's boundaries.</p></div>
                      {isHost && <div className="choice-grid">
                        <button className="choice truth" onClick={() => updateGame({ kind: 'TRUTH', prompt: pick(TRUTHS) })}>TRUTH<span>Tell us something real</span></button>
                        <button className="choice dare" onClick={() => updateGame({ kind: 'DARE', prompt: pick(DARES) })}>DARE<span>Take on a silly challenge</span></button>
                      </div>}
                      <div className="prompt-card"><small>{room.data.kind || 'YOUR PROMPT'}</small><h3>{room.data.prompt || 'The host will reveal a prompt.'}</h3></div>
                    </>
                  )}

                  {room.gameId === 'questions' && (
                    <>
                      <div className="game-prompt"><span className="eyebrow">GUESS THE SECRET</span><h2>20 Questions</h2><p>Ask yes-or-no questions and work out the secret answer.</p></div>
                      {isHost && <div className="secret-card"><small>SECRET ANSWER · HOST ONLY</small><input value={gameInput} onChange={event => setGameInput(event.target.value)} placeholder="Set your secret before starting" /></div>}
                      <div className="question-count"><b>{room.data.count || 0}</b><span>/ 20 questions used</span></div>
                      <div className="join-row"><input value={gameInput} onChange={event => setGameInput(event.target.value)} placeholder="Ask a yes/no question" /><button className="primary" onClick={() => {
                        if (!gameInput.trim()) return
                        updateGame({ lastQuestion: gameInput.trim(), count: Math.min(20, (room.data.count || 0) + 1) })
                        setGameInput('')
                      }}>Ask</button></div>
                      <div className="prompt-card"><small>LATEST QUESTION</small><h3>{room.data.lastQuestion || 'No questions asked yet.'}</h3></div>
                      {isHost && <div className="row-actions">{['YES', 'NO', 'SOMETIMES'].map(answer => <button className="soft-btn" key={answer} onClick={() => updateGame({ answer })}>{answer}</button>)}</div>}
                      <p className="answer">{room.data.answer ? `Host answered: ${room.data.answer}` : 'Waiting for an answer.'}</p>
                      {!isHost && <div className="join-row"><input value={gameInput} onChange={event => setGameInput(event.target.value)} placeholder="Guess the secret answer" /><button className="primary" onClick={checkGuess}>Guess</button></div>}
                    </>
                  )}

                  {room.gameId === 'draw' && (
                    <>
                      <div className="game-prompt compact"><span className="eyebrow">DRAW & GUESS</span><h2>Skribblo</h2><p>The artist draws. Everyone else guesses.</p></div>
                      {isHost && <div className="draw-tools">
                        <select value={canvasColor} onChange={event => setCanvasColor(event.target.value)}>
                          <option value="#29243d">Ink</option><option value="#ff5d83">Pink</option><option value="#5c9dff">Blue</option><option value="#39c9a0">Green</option><option value="#ffc14f">Yellow</option>
                        </select>
                        <input aria-label="Brush size" type="range" min="2" max="18" value={brush} onChange={event => setBrush(Number(event.target.value))} />
                        <button className="soft-btn" onClick={() => {
                          const context = canvasRef.current?.getContext('2d')
                          if (context && canvasRef.current) context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
                          channelRef.current?.send({ type: 'broadcast', event: 'draw-clear', payload: {} })
                        }}>Clear</button>
                      </div>}
                      <canvas
                        ref={canvasRef}
                        width={900}
                        height={330}
                        className="drawing-canvas"
                        onPointerDown={event => {
                          if (!isHost) return
                          drawingRef.current = true
                          const canvas = canvasRef.current!
                          const bounds = canvas.getBoundingClientRect()
                          const x = (event.clientX - bounds.left) * canvas.width / bounds.width
                          const y = (event.clientY - bounds.top) * canvas.height / bounds.height
                          const context = canvas.getContext('2d')!
                          context.beginPath()
                          context.moveTo(x, y)
                          channelRef.current?.send({ type: 'broadcast', event: 'draw-start', payload: { x, y, color: canvasColor, brush } })
                        }}
                        onPointerMove={drawPointer}
                        onPointerUp={() => { drawingRef.current = false; channelRef.current?.send({ type: 'broadcast', event: 'draw-end', payload: {} }) }}
                        onPointerLeave={() => { drawingRef.current = false; channelRef.current?.send({ type: 'broadcast', event: 'draw-end', payload: {} }) }}
                      />
                      {!isHost && <div className="join-row"><input value={gameInput} onChange={event => setGameInput(event.target.value)} placeholder="Guess the drawing" /><button className="primary" onClick={checkGuess}>Guess</button></div>}
                      {isHost && <p className="tiny-note">Your drawing word stays private to you.</p>}
                    </>
                  )}

                  {room.gameId === 'rather' && (
                    <>
                      <div className="game-prompt"><span className="eyebrow">PICK A SIDE</span><h2>Would you rather...</h2><p>Choose one. Then explain your choice.</p></div>
                      <div className="rather-grid">
                        {(room.data.options || pick(RATHER)).map((option: string, index: number) => (
                          <button key={index} onClick={() => {
                            setMyVote(index === 0 ? 'A' : 'B')
                            channelRef.current?.send({ type: 'broadcast', event: 'rather-vote', payload: { playerId: userId, vote: index === 0 ? 'A' : 'B' } })
                          }}><b>{index === 0 ? 'A' : 'B'}</b><span>{option}</span></button>
                        ))}
                      </div>
                      <p className="answer">Your pick: {myVote || 'Not voted yet'}</p>
                      {isHost && <button className="soft-btn" onClick={() => updateGame({ options: pick(RATHER) })}>Next question <ArrowRight size={14} /></button>}
                    </>
                  )}

                  {room.gameId === 'identity' && (
                    <>
                      <div className="game-prompt"><span className="eyebrow">BLUFF & REVEAL</span><h2>Secret Identity</h2><p>Everyone has a role. Give clues without revealing too much.</p></div>
                      <div className="prompt-card"><small>YOUR PRIVATE ROLE</small><h3>{privateSecret?.role || privateSecret?.secret || 'Your role will appear here when dealt.'}</h3><p className="muted">Keep your role secret until the reveal.</p></div>
                      {isHost && <p className="tiny-note">Roles are assigned by the server when the game starts.</p>}
                    </>
                  )}

                  <div className="match-finish">
                    <p className="tiny-note">Match results are handled by the server. RP is not awarded by this screen alone.</p>
                  </div>
                </div>
              )}
            </div>

            <aside className="room-side">
              <div className="side-panel">
                <div className="side-title"><h3><Users size={16} /> Players</h3><span>{room.players.length}</span></div>
                {room.players.map(player => (
                  <div className="side-player" key={player.id}>
                    <div className="avatar small">{player.name.slice(0, 1).toUpperCase()}</div>
                    <span>{player.name}</span>
                    {player.isHost && <Crown size={14} />}
                  </div>
                ))}
              </div>

              <div className="side-panel chat-panel">
                <div className="side-title"><h3><MessageCircle size={16} /> Room chat</h3><span>LIVE</span></div>
                <div className="messages">
                  {room.messages.map(message => (
                    <div className="message" key={message.id}>
                      <div><b>{message.name}</b><small>{message.time}</small></div>
                      <p>{message.text}</p>
                    </div>
                  ))}
                  {room.messages.length === 0 && <div className="chat-empty">Say hey to your room.</div>}
                </div>
                <div className="chat-compose">
                  <input value={chatDraft} onChange={event => setChatDraft(event.target.value)} onKeyDown={event => event.key === 'Enter' && sendMessage()} placeholder="Send a message..." />
                  <button onClick={sendMessage}><Send size={15} /></button>
                </div>
              </div>

              <button className="leave-btn" onClick={closeRoom}><DoorOpen size={15} /> Leave room</button>
            </aside>
          </div>
        </div>
      )}

      {rankCelebration && (
        <div className="modal-backdrop rank-celebration">
          <div className="modal unemployed-modal">
            <div className="unemployed-crown"><Crown size={42} /></div>
            <span className="eyebrow">THE GRIND IS OVER</span>
            <h2>CONGRATULATIONS.</h2>
            <h3>YOU'RE UNEMPLOYED.</h3>
            <p>You've officially spent too much time on Spriggo. Your dedication is questionable. Your rank is legendary.</p>
            <strong>GO TOUCH GRASS.</strong>
            <button className="primary full" onClick={() => setRankCelebration(false)}>Continue</button>
          </div>
        </div>
      )}

      {notice && <div className="toast"><Check size={16} />{notice}</div>}
    </div>
  )
}
