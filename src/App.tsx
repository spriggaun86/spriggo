import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient, SupabaseClient } from '@supabase/supabase-js'
import {
  ArrowLeft, ArrowRight, Check, ChevronDown, Copy, Crown, DoorOpen,
  Gamepad2, MessageCircle, Play, Plus, Send, Shield, Sparkles, Users, X
} from 'lucide-react'

type Game = {
  id: string
  name: string
  category: string
  description: string
  players: string
  color: string
  icon: string
  tag: string
}

type Player = {
  id: string
  name: string
  isHost?: boolean
}

type Msg = {
  id: string
  name: string
  text: string
  time: string
}

type Room = {
  code: string
  gameId: string
  hostId: string
  players: Player[]
  started: boolean
  data: any
  messages: Msg[]
}

const GAMES: Game[] = [
  { id: 'turbo', name: 'Turbo Rivals', category: 'Arcade', description: 'Challenge another player in a head-to-head racing showdown.', players: '2', color: '#ff6b55', icon: 'TR', tag: '1v1 racing' },
  { id: 'rail', name: 'Rail Rush', category: 'Arcade', description: 'Dodge obstacles and survive for as long as possible.', players: '1–4', color: '#45c9d8', icon: 'RR', tag: 'Endless runner' },
  { id: 'temple', name: 'Temple Escape', category: 'Arcade', description: 'Race through dangerous paths and avoid getting caught.', players: '2–8', color: '#e6a64c', icon: 'TE', tag: 'Survival race' },
  { id: 'skate', name: 'Skate City', category: 'Arcade', description: 'Pull off tricks and compete for the highest score.', players: '1–4', color: '#a47aff', icon: 'SC', tag: 'Trick battles' },
  { id: 'slingshot', name: 'Slingshot Mayhem', category: 'Arcade', description: 'Aim carefully and compete to hit the most targets.', players: '1–4', color: '#7bd58e', icon: 'SM', tag: 'Target challenge' },

  { id: 'truth', name: 'Truth or Dare', category: 'Party', description: 'Choose a truth, accept a dare and keep the room entertained.', players: '2–12', color: '#ff6b8a', icon: 'TD', tag: 'Break the ice' },
  { id: 'twenty', name: '20 Questions', category: 'Party', description: 'Ask yes-or-no questions and uncover the mystery.', players: '2–8', color: '#9d83ff', icon: '20', tag: 'Think fast' },
  { id: 'skribble', name: 'Skribblo', category: 'Party', description: 'Draw a mystery word while everyone races to guess it.', players: '2–10', color: '#43d6d0', icon: 'SK', tag: 'Draw & guess' },
  { id: 'rather', name: 'Would You Rather?', category: 'Party', description: 'Pick a side and defend your choice.', players: '2–12', color: '#ffb84d', icon: 'WR', tag: 'Hot takes' },
  { id: 'secret', name: 'Secret Identity', category: 'Party', description: 'Give clues, identify the impostor and vote.', players: '4–10', color: '#6da8ff', icon: 'SI', tag: 'Bluff & reveal' }
]

const RANKS = [
  { name: 'Rookie', min: 0, color: '#9299a5' },
  { name: 'Bronze', min: 300, color: '#b87948' },
  { name: 'Silver', min: 700, color: '#b9c5d3' },
  { name: 'Gold', min: 1200, color: '#f5c542' },
  { name: 'Platinum', min: 1900, color: '#42d7c5' },
  { name: 'Diamond', min: 2800, color: '#56b7ff' },
  { name: 'Master', min: 4000, color: '#a77bff' },
  { name: 'Grandmaster', min: 5500, color: '#ff668d' },
  { name: 'Mythic', min: 7500, color: '#ff405b' },
  { name: 'UNEMPLOYED', min: 10000, color: '#f4d35e' }
]

const TRUTHS = [
  'What is something you have never told your friends?',
  'What is your most embarrassing moment?',
  'What is one thing you wish people understood about you?',
  'Who was your first fictional crush?',
  'What is the funniest lie you have ever told?'
]

const DARES = [
  'Speak in a dramatic movie-trailer voice for one minute.',
  'Invent a five-second victory dance.',
  'Describe your day using only three words.',
  'Make everyone laugh in twenty seconds.',
  'Sing the chorus of a song.'
]

const RATHER = [
  ['Explore the ocean', 'Explore outer space'],
  ['Have unlimited money', 'Have unlimited free time'],
  ['Read minds', 'See the future'],
  ['Travel anywhere for free', 'Eat anywhere for free'],
  ['Give up music', 'Give up movies']
]

const WORDS = ['ORANGE', 'PLANET', 'GUITAR', 'CASTLE', 'TIGER', 'ROCKET', 'PIZZA', 'RAINBOW']
const rand = (n: number) => Math.floor(Math.random() * n)
const makeCode = () => Math.random().toString(36).slice(2, 8).toUpperCase()

const getClientId = () => {
  let id = localStorage.getItem('spriggo_guest_id')
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem('spriggo_guest_id', id)
  }
  return id
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const supabase: SupabaseClient | null =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : null

function initialData(id: string) {
  switch (id) {
    case 'turbo':
      return { positions: {}, finished: false, countdown: 0 }
    case 'rail':
      return { distance: 0, obstacles: 0, running: false }
    case 'temple':
      return { distance: 0, lives: 3, running: false }
    case 'skate':
      return { score: 0, tricks: 0 }
    case 'slingshot':
      return { score: 0, shots: 5, targets: 0 }
    case 'twenty':
      return { count: 0, lastQuestion: '', answer: '' }
    case 'rather':
      return { index: 0, votes: {} }
    case 'secret':
      return { topic: '', votes: {}, dealt: false }
    default:
      return {}
  }
}

function getRank(points: number) {
  return [...RANKS].reverse().find(r => points >= r.min) || RANKS[0]
}

export default function App() {
  const id = getClientId()

  const [username, setUsername] = useState(localStorage.getItem('spriggo_name') || '')
  const [nameDraft, setNameDraft] = useState('')
  const [showName, setShowName] = useState(!localStorage.getItem('spriggo_name'))

  const [rankXp] = useState(() => Math.max(0, Number(localStorage.getItem('spriggo_rank_xp') || 0)))
  const currentRank = getRank(rankXp)
  const nextRank = RANKS.find(r => r.min > rankXp)
  const rankProgress = nextRank
    ? Math.min(100, ((rankXp - currentRank.min) / (nextRank.min - currentRank.min)) * 100)
    : 100

  const [activeGame, setActiveGame] = useState<Game | null>(null)
  const [room, setRoom] = useState<Room | null>(null)
  const roomRef = useRef<Room | null>(null)
  const channelRef = useRef<any>(null)

  const [roomInput, setRoomInput] = useState('')
  const [showJoin, setShowJoin] = useState(false)
  const [notice, setNotice] = useState('')
  const [category, setCategory] = useState('All Games')
  const [search, setSearch] = useState('')
  const [chatDraft, setChatDraft] = useState('')
  const [gameInput, setGameInput] = useState('')
  const [gameAnswer, setGameAnswer] = useState('')
  const [canvasColor, setCanvasColor] = useState('#29243d')
  const [brush, setBrush] = useState(5)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawing = useRef(false)
  const remotePoint = useRef<{ x: number; y: number } | null>(null)

  const isOnline = !!supabase
  const filtered = useMemo(
    () => GAMES.filter(g =>
      (category === 'All Games' || g.category === category) &&
      `${g.name} ${g.description}`.toLowerCase().includes(search.toLowerCase())
    ),
    [category, search]
  )

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3000)
  }

  useEffect(() => {
    roomRef.current = room
  }, [room])

  useEffect(() => {
    return () => {
      channelRef.current?.unsubscribe()
    }
  }, [])

  const publish = (next: Room) => {
    setRoom(next)
    roomRef.current = next
    channelRef.current?.send({
      type: 'broadcast',
      event: 'room',
      payload: { room: next }
    })
  }

  const connectRoom = (code: string, game: Game, host: boolean) => {
    const player: Player = { id, name: username, isHost: host }

    const fresh: Room = {
      code,
      gameId: game.id,
      hostId: host ? id : '',
      players: [player],
      started: false,
      data: initialData(game.id),
      messages: []
    }

    channelRef.current?.unsubscribe()
    channelRef.current = null

    setActiveGame(game)
    setRoom(fresh)
    roomRef.current = fresh

    if (!supabase) {
      notify('Preview mode: connect Supabase to play across devices.')
      return
    }

    const channel = supabase.channel(`spriggo-${code}`, {
      config: {
        presence: { key: id },
        broadcast: { self: false }
      }
    })

    channel.on('broadcast', { event: 'room' }, ({ payload }: any) => {
      if (payload?.room) {
        setRoom(payload.room)
        roomRef.current = payload.room
        const gameNow = GAMES.find(g => g.id === payload.room.gameId)
        if (gameNow) setActiveGame(gameNow)
      }
    })

    channel.on('presence', { event: 'sync' }, () => {
      const peers = Object.values(channel.presenceState()).flat() as any[]
      const players: Player[] = peers.map(p => ({
        id: p.id,
        name: p.name,
        isHost: p.isHost
      }))

      setRoom(old => {
        if (!old) return old
        const merged = [
          ...players.filter(p => p.id !== id),
          ...old.players.filter(p => p.id === id)
        ]
        const next = { ...old, players: merged }
        roomRef.current = next
        return next
      })
    })

    channel.on('broadcast', { event: 'request-state' }, () => {
      const latest = roomRef.current
      if (host && latest) {
        channel.send({
          type: 'broadcast',
          event: 'room',
          payload: { room: latest }
        })
      }
    })

    channel.on('broadcast', { event: 'draw-start' }, ({ payload }: any) => {
      const ctx = canvasRef.current?.getContext('2d')
      if (!ctx || !payload) return
      ctx.beginPath()
      ctx.moveTo(payload.x, payload.y)
      ctx.strokeStyle = payload.color
      ctx.lineWidth = payload.brush
      ctx.lineCap = 'round'
      remotePoint.current = { x: payload.x, y: payload.y }
    })

    channel.on('broadcast', { event: 'draw' }, ({ payload }: any) => {
      const ctx = canvasRef.current?.getContext('2d')
      if (!ctx || !payload) return
      if (remotePoint.current) {
        ctx.moveTo(remotePoint.current.x, remotePoint.current.y)
      } else {
        ctx.moveTo(payload.x, payload.y)
      }
      ctx.lineTo(payload.x, payload.y)
      ctx.strokeStyle = payload.color
      ctx.lineWidth = payload.brush
      ctx.lineCap = 'round'
      ctx.stroke()
      remotePoint.current = { x: payload.x, y: payload.y }
    })

    channel.on('broadcast', { event: 'draw-end' }, () => {
      remotePoint.current = null
    })

    channel.on('broadcast', { event: 'draw-clear' }, () => {
      const ctx = canvasRef.current?.getContext('2d')
      if (ctx && canvasRef.current) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
      }
      remotePoint.current = null
    })

    channel.subscribe(async (status: string) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ id, name: username, isHost: host })
        if (!host) {
          channel.send({
            type: 'broadcast',
            event: 'request-state',
            payload: { id }
          })
        }
      }
    })

    channelRef.current = channel
  }

  const createRoom = (game: Game) => {
    connectRoom(makeCode(), game, true)
  }

  const joinRoom = () => {
    const code = roomInput.trim().toUpperCase()
    if (code.length !== 6) {
      notify('Enter a six-character room code.')
      return
    }
    if (!activeGame) {
      notify('Choose a game before joining.')
      return
    }
    connectRoom(code, activeGame, false)
    setShowJoin(false)
  }

  const leaveRoom = () => {
    channelRef.current?.unsubscribe()
    channelRef.current = null
    setRoom(null)
    roomRef.current = null
    setActiveGame(null)
    setGameInput('')
    setGameAnswer('')
  }

  const selectGame = (game: Game) => {
    setActiveGame(game)
    setShowJoin(true)
  }

  const saveName = () => {
    const value = nameDraft.trim()
    if (value.length < 3 || value.length > 16 || !/^[\p{L}\p{N}_]+$/u.test(value)) {
      notify('Use 3–16 letters, numbers or underscores.')
      return
    }
    setUsername(value)
    localStorage.setItem('spriggo_name', value)
    setShowName(false)
  }

  const updateData = (patch: any) => {
    if (!room) return
    publish({
      ...room,
      data: { ...room.data, ...patch }
    })
  }

  const addMessage = () => {
    if (!room || !chatDraft.trim()) return
    const message: Msg = {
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

  const startGame = () => {
    if (!room || room.players.length < 1) return
    publish({ ...room, started: true })
  }

  const renderGameContent = () => {
    if (!room || !activeGame) return null

    const d = room.data
    const isHost = room.hostId === id
    const set = (patch: any) => updateData(patch)

    if (!room.started) {
      return (
        <div className="lobby-panel">
          <div className="lobby-top">
            <div>
              <span className="eyebrow">ROOM LOBBY</span>
              <h2>{activeGame.name}</h2>
              <p>Invite your people and start when everyone is ready.</p>
            </div>
            <div className="room-code">
              <small>ROOM CODE</small>
              <strong>{room.code}</strong>
              <button className="icon-btn" onClick={() => {
                navigator.clipboard?.writeText(room.code)
                notify('Room code copied')
              }}>
                <Copy size={15} />
              </button>
            </div>
          </div>

          <div className="players-grid">
            {room.players.map(p => (
              <div className="player-chip" key={p.id}>
                <div className="avatar">{p.name.slice(0, 1).toUpperCase()}</div>
                <div>
                  <b>{p.name}</b>
                  <small>{p.isHost ? 'Host' : 'Player'}</small>
                </div>
                  {p.isHost && <Crown size={16} className="crown" />}
              </div>
            ))}
          </div>

          <div className="lobby-actions">
            <span className="muted">
              <Users size={15} /> {room.players.length} player{room.players.length === 1 ? '' : 's'}
            </span>
            {isHost
              ? <button className="primary" onClick={startGame}><Play size={16} /> Start game</button>
              : <span className="waiting">Waiting for host to start</span>}
          </div>

          <p className="tiny-note">
            {isOnline ? 'Live room connection enabled.' : 'Preview mode. Cross-device rooms need Supabase.'}
          </p>
        </div>
      )
    }

    return (
      <div className="play-area">
        {activeGame.id === 'turbo' && (
          <>
            <div className="game-prompt">
              <span className="eyebrow">ARCADE · HEAD TO HEAD</span>
              <h2>Turbo Rivals</h2>
              <p>Tap accelerate to move your car. First to 100 wins.</p>
            </div>
            <div className="prompt-card">
              {room.players.map(p => (
                <div key={p.id} style={{ marginBottom: 18 }}>
                  <b>{p.name}</b>
                  <div className="rank-progress">
                    <span style={{ width: `${Math.min(100, d.positions?.[p.id] || 0)}%`, background: p.id === id ? '#a47aff' : '#45c9d8' }} />
                  </div>
                  <small>{d.positions?.[p.id] || 0}%</small>
                </div>
              ))}
            </div>
            <button className="primary" onClick={() => {
              const positions = { ...(d.positions || {}), [id]: Math.min(100, (d.positions?.[id] || 0) + 10 + rand(16)) }
              const finished = Object.values(positions).some((v: any) => v >= 100)
              set({ positions, finished })
            }}>Accelerate</button>
            {d.finished && <h3>Race finished! The winner is the first player to reach the finish line.</h3>}
            <button className="soft-btn" onClick={() => set({ positions: {}, finished: false })}>Reset race</button>
          </>
        )}

        {activeGame.id === 'rail' && (
          <>
            <div className="game-prompt">
              <span className="eyebrow">ARCADE · ENDLESS RUNNER</span>
              <h2>Rail Rush</h2>
              <p>Dodge obstacles and build your distance.</p>
            </div>
            <div className="prompt-card">
              <h2>{d.distance || 0} m</h2>
              <p>Obstacles avoided: {d.obstacles || 0}</p>
            </div>
            <div className="choice-grid">
              <button className="choice truth" onClick={() => set({ distance: (d.distance || 0) + 10, obstacles: (d.obstacles || 0) + 1 })}>DODGE LEFT</button>
              <button className="choice dare" onClick={() => set({ distance: (d.distance || 0) + 15, obstacles: (d.obstacles || 0) + 1 })}>DODGE RIGHT</button>
            </div>
            <button className="soft-btn" onClick={() => set({ distance: 0, obstacles: 0 })}>Restart run</button>
          </>
        )}

        {activeGame.id === 'temple' && (
          <>
            <div className="game-prompt">
              <span className="eyebrow">ARCADE · SURVIVAL RACE</span>
              <h2>Temple Escape</h2>
              <p>Choose a path and try to escape the temple.</p>
            </div>
            <div className="prompt-card">
              <h2>{d.distance || 0} m</h2>
              <p>Lives remaining: {d.lives ?? 3}</p>
            </div>
            <div className="choice-grid">
              <button className="choice truth" onClick={() => set({ distance: (d.distance || 0) + 20, lives: Math.max(0, (d.lives ?? 3) - (rand(4) === 0 ? 1 : 0)) })}>LEFT PATH</button>
              <button className="choice dare" onClick={() => set({ distance: (d.distance || 0) + 20, lives: Math.max(0, (d.lives ?? 3) - (rand(3) === 0 ? 1 : 0)) })}>RIGHT PATH</button>
            </div>
            {d.lives === 0 && <h3>Run over. Try again.</h3>}
            <button className="soft-btn" onClick={() => set({ distance: 0, lives: 3 })}>Restart</button>
          </>
        )}

        {activeGame.id === 'skate' && (
          <>
            <div className="game-prompt">
              <span className="eyebrow">ARCADE · TRICK BATTLE</span>
              <h2>Skate City</h2>
              <p>Choose tricks and build your score.</p>
            </div>
            <div className="prompt-card">
              <h2>{d.score || 0} points</h2>
              <p>Successful tricks: {d.tricks || 0}</p>
            </div>
            <div className="choice-grid">
              <button className="choice truth" onClick={() => set({ score: (d.score || 0) + 100, tricks: (d.tricks || 0) + 1 })}>OLLIE +100</button>
              <button className="choice dare" onClick={() => set({ score: (d.score || 0) + 250, tricks: (d.tricks || 0) + 1 })}>FLIP +250</button>
            </div>
            <button className="soft-btn" onClick={() => set({ score: 0, tricks: 0 })}>Reset score</button>
          </>
        )}

        {activeGame.id === 'slingshot' && (
          <>
            <div className="game-prompt">
              <span className="eyebrow">ARCADE · TARGET CHALLENGE</span>
              <h2>Slingshot Mayhem</h2>
              <p>Take your shots and hit as many targets as possible.</p>
            </div>
            <div className="prompt-card">
              <h2>{d.score || 0} points</h2>
              <p>Targets hit: {d.targets || 0} · Shots left: {d.shots ?? 5}</p>
            </div>
            <button className="primary" disabled={d.shots === 0} onClick={() => {
              const hit = rand(100) < 65
              set({
                shots: Math.max(0, (d.shots ?? 5) - 1),
                targets: (d.targets || 0) + (hit ? 1 : 0),
                score: (d.score || 0) + (hit ? 100 : 0)
              })
            }}>Take shot</button>
            <button className="soft-btn" onClick={() => set({ score: 0, shots: 5, targets: 0 })}>New round</button>
          </>
        )}

        {activeGame.id === 'truth' && (
          <>
            <div className="game-prompt">
              <span className="eyebrow">PARTY · YOUR TURN</span>
              <h2>Truth or <em>Dare?</em></h2>
              <p>Choose your path.</p>
            </div>
            <div className="choice-grid">
              <button className="choice truth" onClick={() => set({ prompt: TRUTHS[rand(TRUTHS.length)], kind: 'TRUTH' })}>TRUTH<span>Tell us something real</span></button>
              <button className="choice dare" onClick={() => set({ prompt: DARES[rand(DARES.length)], kind: 'DARE' })}>DARE<span>Take on a challenge</span></button>
            </div>
            <div className="prompt-card">
              <small>{d.kind || 'YOUR PROMPT'}</small>
              <h3>{d.prompt || 'Choose Truth or Dare to reveal a prompt.'}</h3>
              <button className="soft-btn" onClick={() => set({ prompt: TRUTHS[rand(TRUTHS.length)], kind: 'TRUTH' })}>New prompt</button>
            </div>
          </>
        )}

        {activeGame.id === 'twenty' && (
          <>
            <div className="game-prompt">
              <span className="eyebrow">PARTY · GUESS THE SECRET</span>
              <h2>20 Questions</h2>
              <p>One player thinks of something. Ask yes-or-no questions.</p>
            </div>
            <div className="secret-card">
              <input value={gameInput} onChange={e => setGameInput(e.target.value)} placeholder="Type a yes/no question" />
              <button className="primary" disabled={(d.count || 0) >= 20} onClick={() => {
                if (!gameInput.trim()) return
                set({ count: (d.count || 0) + 1, lastQuestion: gameInput.trim() })
                setGameInput('')
              }}>Ask question</button>
              <div className="question-count"><b>{d.count || 0}</b><span>/ 20 questions used</span></div>
              <p>Latest question: {d.lastQuestion || 'No questions yet'}</p>
              <input value={gameAnswer} onChange={e => setGameAnswer(e.target.value)} placeholder="Host: type YES, NO or SOMETIMES" />
              <button className="soft-btn" onClick={() => {
                if (!gameAnswer.trim()) return
                set({ answer: gameAnswer.trim().slice(0, 30) })
                setGameAnswer('')
              }}>Send answer</button>
              <p className="answer">{d.answer ? `Answer: ${d.answer}` : 'Waiting for an answer'}</p>
            </div>
          </>
        )}

        {activeGame.id === 'skribble' && (
          <>
            <div className="game-prompt compact">
              <span className="eyebrow">PARTY · DRAW & GUESS</span>
              <h2>Skribblo</h2>
              <p>Draw on the shared canvas. Everyone else guesses in chat.</p>
            </div>
            <div className="draw-tools">
              <select value={canvasColor} onChange={e => setCanvasColor(e.target.value)}>
                <option value="#29243d">Ink</option>
                <option value="#ff5d83">Pink</option>
                <option value="#5c9dff">Blue</option>
                <option value="#39c9a0">Green</option>
                <option value="#ffc14f">Yellow</option>
              </select>
              <input aria-label="Brush size" type="range" min="2" max="18" value={brush} onChange={e => setBrush(+e.target.value)} />
              <button className="soft-btn" onClick={() => {
                const ctx = canvasRef.current?.getContext('2d')
                if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
                channelRef.current?.send({ type: 'broadcast', event: 'draw-clear', payload: {} })
              }}>Clear canvas</button>
            </div>
            <canvas
              ref={canvasRef}
              width={900}
              height={330}
              className="drawing-canvas"
              onPointerDown={e => {
                drawing.current = true
                const canvas = canvasRef.current!
                const rect = canvas.getBoundingClientRect()
                const x = (e.clientX - rect.left) * 900 / rect.width
                const y = (e.clientY - rect.top) * 330 / rect.height
                const ctx = canvas.getContext('2d')!
                ctx.beginPath()
                ctx.moveTo(x, y)
                ctx.strokeStyle = canvasColor
                ctx.lineWidth = brush
                ctx.lineCap = 'round'
                channelRef.current?.send({ type: 'broadcast', event: 'draw-start', payload: { x, y, color: canvasColor, brush } })
              }}
              onPointerMove={e => {
                if (!drawing.current) return
                const canvas = canvasRef.current!
                const rect = canvas.getBoundingClientRect()
                const x = (e.clientX - rect.left) * 900 / rect.width
                const y = (e.clientY - rect.top) * 330 / rect.height
                const ctx = canvas.getContext('2d')!
                ctx.lineTo(x, y)
                ctx.strokeStyle = canvasColor
                ctx.lineWidth = brush
                ctx.lineCap = 'round'
                ctx.stroke()
                channelRef.current?.send({ type: 'broadcast', event: 'draw', payload: { x, y, color: canvasColor, brush } })
              }}
              onPointerUp={() => {
                drawing.current = false
                channelRef.current?.send({ type: 'broadcast', event: 'draw-end', payload: {} })
              }}
              onPointerLeave={() => {
                drawing.current = false
                channelRef.current?.send({ type: 'broadcast', event: 'draw-end', payload: {} })
              }}
            />
          </>
        )}

        {activeGame.id === 'rather' && (
          <>
            <div className="game-prompt">
              <span className="eyebrow">PARTY · PICK A SIDE</span>
              <h2>Would you rather...</h2>
              <p>Choose one and defend your choice.</p>
            </div>
            <div className="rather-grid">
              {(RATHER[d.index % RATHER.length]).map((option: string, index: number) => (
                <button key={option} onClick={() => set({ votes: { ...(d.votes || {}), [id]: index } })}>
                  <b>{index === 0 ? 'A' : 'B'}</b>
                  <span>{option}</span>
                </button>
              ))}
            </div>
            <div className="vote-result">
              <span>Your vote: <b>{d.votes?.[id] === 0 ? 'A' : d.votes?.[id] === 1 ? 'B' : 'Not voted'}</b></span>
              <button className="soft-btn" onClick={() => set({ index: (d.index + 1) % RATHER.length, votes: {} })}>Next question</button>
            </div>
          </>
        )}

        {activeGame.id === 'secret' && (
          <>
            <div className="game-prompt">
              <span className="eyebrow">PARTY · WHO IS THE IMPOSTOR?</span>
              <h2>Secret Identity</h2>
              <p>One player is the impostor. Give clues and discuss who seems suspicious.</p>
            </div>
            <div className="prompt-card">
              <small>ROUND TOPIC</small>
              <h3>{d.topic || 'Waiting for host to choose a topic'}</h3>
              {isHost && (
                <button className="primary" onClick={() => set({
                  topic: ['Beach', 'Cinema', 'Airport', 'School', 'Restaurant', 'Hospital'][rand(6)],
                  dealt: true,
                  votes: {}
                })}>Choose topic</button>
              )}
              <p className="muted">Discuss clues in the room chat, then vote.</p>
            </div>
            <div className="row-actions">
              <button className="soft-btn" onClick={() => set({ votes: { ...(d.votes || {}), [id]: true } })}>Vote</button>
              <span className="muted">{Object.keys(d.votes || {}).length} votes submitted</span>
            </div>
          </>
        )}

        <div className="match-finish">
          <p className="muted">Ranked rewards are disabled until secure server-side match verification is ready.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" onClick={leaveRoom}>
          <span className="brand-mark"><Sparkles size={20} /></span>
          <span>spriggo<span className="brand-dot">.</span></span>
        </a>

        <nav>
          <a href="#games">Games</a>
          <a href="#how">How to play</a>
          <a href="#about">About</a>
        </nav>

        <div className="top-actions">
          <span className={`status ${isOnline ? 'online' : 'offline'}`}>
            <i />{isOnline ? 'LIVE ROOMS' : 'PREVIEW MODE'}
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
            <span className="avatar tiny">{username.slice(0, 1).toUpperCase() || '?'}</span>
            {username || 'Choose name'}
            <ChevronDown size={14} />
          </button>
        </div>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <div className="hero-kicker"><span className="sparkle-dot" /> YOUR NEW FAVOURITE HANGOUT</div>
            <h1>One link.<br /><span>Ten games.</span><br />Endless fun.</h1>
            <p>Grab your friends, meet new people and jump into unforgettable games. No passwords. Just good company.</p>
            <div className="hero-actions">
              <a className="primary big" href="#games"><Play size={17} fill="currentColor" /> Start playing</a>
              <a className="secondary big" href="#how">How it works <ArrowRight size={16} /></a>
            </div>
            <div className="hero-proof">
              <div className="proof-avatars"><span>J</span><span>M</span><span>A</span><span>+</span></div>
              <div><b>Better together</b><small>Bring your crew and get playing.</small></div>
            </div>
          </div>

          <div className="hero-art">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="hero-glow" />
            <div className="float-card card-draw"><span>SK</span><b>Draw it!</b><small>Can you guess?</small></div>
            <div className="float-card card-truth"><span>TD</span><b>Truth or dare?</b><small>Your turn to choose</small></div>
            <div className="float-card card-chaos"><span>TR</span><b>TURBO!</b><small>Race your friends</small></div>
            <div className="center-game">
              <div className="center-ring"><Gamepad2 size={76} /></div>
              <div className="center-stars">* * *</div>
            </div>
            <div className="art-label">PICK A GAME <ArrowRight size={13} /></div>
          </div>
        </section>

        <section className="ticker">
          <span>PLAY TOGETHER</span><b>*</b>
          <span>MAKE MEMORIES</span><b>*</b>
          <span>FRIENDLY CHAOS</span><b>*</b>
          <span>NO PASSWORD NEEDED</span><b>*</b>
          <span>PLAY TOGETHER</span>
        </section>

        <section className="rank-section">
          <div className="rank-card">
            <div className="rank-card-head">
              <div>
                <span className="eyebrow">YOUR COMPETITIVE JOURNEY</span>
                <h2>Climb the <em>Spriggo ranks.</em></h2>
                <p>Ranked rewards are being prepared. Your RP will be enabled after secure match verification.</p>
              </div>
              <div className="rank-emblem" style={{ '--rank-color': currentRank.color } as React.CSSProperties}>
                <Crown size={30} /><b>{currentRank.name}</b><small>{rankXp.toLocaleString()} RP</small>
              </div>
            </div>
            <div className="rank-progress-meta">
              <span>{rankXp.toLocaleString()} RP</span>
              <span>{nextRank ? `${Math.max(0, nextRank.min - rankXp).toLocaleString()} RP to ${nextRank.name}` : 'MAXIMUM RANK REACHED'}</span>
            </div>
            <div className="rank-progress"><span style={{ width: `${rankProgress}%`, background: currentRank.color }} /></div>
            <div className="rank-ladder">
              {RANKS.map(r => (
                <div key={r.name} className={`rank-step ${currentRank.name === r.name ? 'current' : ''}`} style={{ '--rank-color': r.color } as React.CSSProperties}>
                  <span className="rank-dot"><Crown size={13} /></span>
                  <b>{r.name}</b>
                  <small>{r.min.toLocaleString()} RP</small>
                </div>
              ))}
            </div>
            <p className="rank-note">RP cannot be earned through solo rooms or unverified matches.</p>
          </div>
        </section>

        <section id="games" className="games-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">THE PLAYGROUND</span>
              <h2>Pick your kind of <em>fun.</em></h2>
              <p>Five arcade games. Five party games. Ten ways to play.</p>
            </div>
            <div className="game-count"><strong>10</strong><span>GAMES<br />AND COUNTING</span></div>
          </div>

          <div className="game-controls">
            <div className="filters">
              {['All Games', 'Arcade', 'Party'].map(c => (
                <button key={c} className={category === c ? 'filter active' : 'filter'} onClick={() => setCategory(c)}>{c}</button>
              ))}
            </div>
            <input className="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Find a game..." />
          </div>

          <div className="game-grid">
            {filtered.map((g, i) => (
              <article className="game-card" key={g.id} style={{ '--accent': g.color } as React.CSSProperties}>
                <div className="game-card-top">
                  <span className="game-emoji">{g.icon}</span>
                  <span className="game-tag">{g.tag}</span>
                </div>
                <div className="game-card-body">
                  <div className="card-meta"><span>{g.category}</span><span><Users size={13} /> {g.players}</span></div>
                  <h3>{g.name}</h3>
                  <p>{g.description}</p>
                  <button className="card-play" onClick={() => selectGame(g)}>Play game <ArrowRight size={15} /></button>
                </div>
                <span className="card-number">0{i + 1}</span>
              </article>
            ))}
          </div>

          {filtered.length === 0 && <div className="empty-state">No games found. Try another search.</div>}
        </section>

        <section id="how" className="how-section">
          <div className="how-intro">
            <span className="eyebrow">NO FUSS, JUST FUN</span>
            <h2>You're three steps<br />from <em>game on.</em></h2>
            <p>Pick a name, choose a game and invite your friends.</p>
          </div>
          <div className="steps">
            <div className="step"><span>01</span><div className="step-icon"><Users /></div><h3>Pick a name</h3><p>No password. Just choose the name your friends know you by.</p></div>
            <div className="step"><span>02</span><div className="step-icon"><Gamepad2 /></div><h3>Choose a game</h3><p>Find your vibe: arcade action or party games.</p></div>
            <div className="step"><span>03</span><div className="step-icon"><Shield /></div><h3>Invite your crew</h3><p>Create a room, share the code and start playing.</p></div>
          </div>
        </section>

        <section className="cta-band">
          <div><span className="eyebrow">YOUR PEOPLE ARE WAITING</span><h2>Less scrolling.<br /><em>More playing.</em></h2></div>
          <a href="#games" className="primary big">Find your game <ArrowRight size={17} /></a>
          <div className="cta-deco">*</div>
        </section>
      </main>

      <footer id="about">
        <a className="brand" href="#home"><span className="brand-mark"><Sparkles size={18} /></span><span>spriggo<span className="brand-dot">.</span></span></a>
        <div className="footer-mid"><b>Play Together. Connect. Compete. Repeat.</b><small>A little more fun in every link.</small></div>
        <div className="footer-credit">Designed and built by <b>spriggaun86</b></div>
        <div className="footer-bottom"><span>© 2026 Spriggo. Made for good times.</span><span><Shield size={13} /> Be kind. Play fair.</span></div>
      </footer>

      {showName && (
        <div className="modal-backdrop">
          <div className="modal">
            <button className="modal-close" onClick={() => setShowName(false)}><X /></button>
            <div className="modal-icon"><Sparkles /></div>
            <span className="eyebrow">WELCOME TO SPRIGGO</span>
            <h2>What should we call you?</h2>
            <p>Pick a name your friends will recognise.</p>
            <input autoFocus maxLength={16} value={nameDraft} onChange={e => setNameDraft(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveName()} placeholder="Your username" />
            <small className="muted">3–16 characters · letters, numbers and underscores</small>
            <button className="primary full" onClick={saveName}>Let's play <ArrowRight size={16} /></button>
          </div>
        </div>
      )}

      {showJoin && activeGame && (
        <div className="modal-backdrop">
          <div className="modal">
            <button className="modal-close" onClick={() => setShowJoin(false)}><X /></button>
            <div className="modal-game-icon" style={{ background: activeGame.color + '22' }}>{activeGame.icon}</div>
            <span className="eyebrow">{activeGame.category.toUpperCase()}</span>
            <h2>{activeGame.name}</h2>
            <p>{activeGame.description}</p>
            <button className="primary full" onClick={() => {
              createRoom(activeGame)
              setShowJoin(false)
            }}><Plus size={16} /> Create a room</button>
            <div className="modal-divider"><span>OR JOIN A FRIEND</span></div>
            <div className="join-row">
              <input maxLength={6} value={roomInput} onChange={e => setRoomInput(e.target.value.toUpperCase())} placeholder="Enter room code" />
              <button className="secondary" onClick={joinRoom}>Join <ArrowRight size={15} /></button>
            </div>
          </div>
        </div>
      )}

      {room && activeGame && (
        <div className="room-overlay">
          <div className="room-header">
            <button className="back-btn" onClick={leaveRoom}><ArrowLeft size={16} /> Back to games</button>
            <div className="room-game-title"><span>{activeGame.icon}</span><b>{activeGame.name}</b><span className="room-code-mini">{room.code}</span></div>
            <button className="icon-btn" onClick={() => {
              navigator.clipboard?.writeText(room.code)
              notify('Room code copied')
            }}><Copy size={16} /></button>
          </div>

          <div className="room-layout">
            <div className="room-main">{renderGameContent()}</div>

            <aside className="room-side">
              <div className="side-panel">
                <div className="side-title"><h3><Users size={16} /> Players</h3><span>{room.players.length}</span></div>
                {room.players.map(p => (
                  <div className="side-player" key={p.id}>
                    <div className="avatar small">{p.name.slice(0, 1).toUpperCase()}</div>
                    <span>{p.name}</span>
                    {p.isHost && <Crown size={14} className="crown" />}
                  </div>
                ))}
              </div>

              <div className="side-panel chat-panel">
                <div className="side-title"><h3><MessageCircle size={16} /> Room chat</h3><span>LIVE</span></div>
                <div className="messages">
                  {room.messages.map(m => (
                    <div className="message" key={m.id}>
                      <div><b>{m.name}</b><small>{m.time}</small></div>
                      <p>{m.text}</p>
                    </div>
                  ))}
                  {room.messages.length === 0 && <div className="chat-empty">Say hey to your room.</div>}
                </div>
                <div className="chat-compose">
                  <input value={chatDraft} onChange={e => setChatDraft(e.target.value)} onKeyDown={e => e.key === 'Enter' && addMessage()} placeholder="Send a message..." />
                  <button onClick={addMessage}><Send size={15} /></button>
                </div>
              </div>

              <button className="leave-btn" onClick={leaveRoom}><DoorOpen size={15} /> Leave room</button>
            </aside>
          </div>
        </div>
      )}

      {notice && <div className="toast"><Check size={16} />{notice}</div>}
    </div>
  )
}
