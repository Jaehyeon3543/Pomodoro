import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

const paths = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z M12 12h.01',
  history: 'M3 12a9 9 0 1 1 2.5 6.2 M3 4v8h8 M12 7v5l3 2',
  timer: 'M10 2h4 M12 6v1 M19 7l1.5-1.5 M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z M12 10v4l2 1',
  plus: 'M12 5v14 M5 12h14', more: 'M5 12h.01 M12 12h.01 M19 12h.01', arrow: 'M4 12h15 M13 6l6 6-6 6',
  chevron: 'm9 6 6 6-6 6', archive: 'M3 4h18v4H3z M5 8v12h14V8 M10 12h4',
  code: 'm8 6-6 6 6 6 M16 6l6 6-6 6 M14 4l-4 16', book: 'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1v14',
  globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z M2 12h20 M12 2c5 5 5 15 0 20-5-5-5-15 0-20Z',
  calendar: 'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2',
  note: 'M14 3H5v18h14V8z M14 3v5h5 M8 12h8 M8 16h6', layers: 'm12 3 9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  log: 'M10 4H4v16h6 M9 12h12 m-4-4 4 4-4 4', check: 'm5 12 4 4L19 6', close: 'm6 6 12 12 M6 18 18 6',
  expand: 'M14 4h6v6 M10 20H4v-6 M20 4l-6 6 M4 20l6-6', play: 'm9 5 11 7-11 7Z',
  edit: 'm14 5 5 5 M4 20l4-.8L20 7l-4-4L4.8 15z', info: 'M12 8h.01 M12 11v5 M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z',
  palette: 'M12 3a9 9 0 1 0 0 18h1.5a1.5 1.5 0 0 0 1-2.6 1.6 1.6 0 0 1 1.1-2.8H18a3 3 0 0 0 3-3C21 7.3 17 3 12 3Z M7.5 12h.01 M9 7.8h.01 M13.5 7h.01 M17 10h.01',
} as const
type IconName = keyof typeof paths
function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={name === 'more' ? 3.1 : 1.65} strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={paths[name]} /></svg>
}

function Brand({ onClick }: { onClick: () => void }) {
  return <button onClick={onClick} className="flex min-h-11 items-center gap-2.5 text-left" aria-label="이음 홈">
    <svg aria-hidden="true" width="35" height="35" viewBox="0 0 36 36"><rect width="36" height="36" rx="11" fill="var(--color-logo)" /><path d="M9 13.2c4.1-1 7.1.1 9 2.5 1.9-2.4 4.9-3.5 9-2.5v10.2c-4-.8-7 .2-9 2.2-2-2-5-3-9-2.2V13.2Z" fill="none" stroke="#fff" strokeWidth="1.35" strokeLinejoin="round"/><path d="M18 15.8v9.5m0-12.9c.1-2.8 1.8-4 4.4-4-.2 2.4-1.8 3.8-4.4 4Z" fill="#c8e5c9" stroke="#c8e5c9" strokeWidth="1.15" strokeLinecap="round"/></svg>
    <span className="text-[23px] font-extrabold tracking-[-.08em]">이음</span>
  </button>
}

function DeskArt({ paper = false }: { paper?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 420 165" className={`pointer-events-none absolute right-5 bottom-0 hidden h-[165px] w-[420px] md:block lg:right-12 ${paper ? 'sepia saturate-75' : ''}`} fill="none">
    <defs><pattern id="paper-grain" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".55" fill="#638773" opacity=".24"/></pattern></defs>
    <path d="M37 140c-4-28 31-44 76-51 34-6 38-51 90-61 60-12 75 22 109 20 51-3 84 11 80 49-1 18-16 34-42 43Z" fill="#dbeade"/>
    <path d="M37 140c-4-28 31-44 76-51 34-6 38-51 90-61 60-12 75 22 109 20 51-3 84 11 80 49-1 18-16 34-42 43Z" fill="url(#paper-grain)"/>
    <ellipse cx="224" cy="140" rx="156" ry="10" fill="#b5cebb" opacity=".45"/>
    <g stroke="#567966" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
      <path d="M91 133c4-29-1-54-14-79m10 47c-9-10-16-14-25-16m27 23c6-12 11-19 16-24"/>
      <path d="M78 70c-12-3-21-14-21-25 13 2 21 12 21 25Z" fill="#9ebea3"/>
      <path d="M77 94c-13 1-23-6-29-15 13-2 24 4 29 15Z" fill="#bad2b9"/>
      <path d="M89 86c-4-13 1-24 10-30 3 11 0 23-10 30Z" fill="#a9c5a8"/>
      <path d="M98 96c3-12 13-17 23-17-4 10-12 17-23 17Z" fill="#9ebea3"/>
      <path d="M77 112c-11 0-19-3-25-12 11-3 20 1 25 12Z" fill="#a9c5a8"/>
      <path d="M76 117h34l-6 21H82z" fill="#f1e4cf"/><path d="M75 116h36v5H75z" fill="#faf1df"/>
      <path d="M126 131c29-10 54-11 83 5 28-16 59-17 91-7l-25 15h-64c-3 3-7 3-11 0h-75z" fill="#759f85"/>
      <path d="M132 111c29-11 56-5 76 11 24-16 47-21 78-14l14 21c-35-5-61 1-92 12-30-11-55-14-82-10z" fill="#e8ddc6"/>
      <path d="M137 104c27-10 49-5 71 12 23-17 48-22 73-16l16 24c-34-5-61 2-89 14-29-13-52-16-78-13z" fill="#fff9e9"/>
      <path d="M208 116v22m-67-26c20-4 38-1 55 10m-57-4c19-4 37 0 53 9m28-6c18-10 39-14 57-12m-53 17c18-9 37-13 56-11" stroke="#9aa993"/>
      <path d="M311 104c4-9 23-8 24 1 2 10-8 16-18 15l-2-5c9 1 15-4 14-9-1-4-9-4-12-1z" fill="#eedcc4"/>
      <path d="M280 99h40l-4 24c-3 11-27 11-31 0z" fill="#f1e3cb"/>
      <ellipse cx="300" cy="99" rx="20" ry="5.5" fill="#fff3dc"/><ellipse cx="300" cy="100" rx="15" ry="2.7" fill="#b29372" stroke="none"/>
      <path d="M297 87c-10-8 8-13 1-22m9 19c-5-6 8-11 4-18" stroke="#7d9d87"/>
      <path d="m321 139 42-12 8 1-6 5-42 11-4-1z" fill="#adbe86"/><path d="m363 127 8 1-6 5z" fill="#f4e8cf"/>
    </g>
  </svg>
}

type Goal = { id: string; name: string; archived: boolean; style: number }
type RecordItem = { id: string; goal: string; at: number; note: string }
type Session = { goal: string; start: number }
type Workspace = { goals: Goal[]; records: RecordItem[]; selected: string; session: Session | null; used: string[] }
type Model = { user: string | null; users: string[]; spaces: Record<string, Workspace> }
type View = 'home' | 'goals' | 'history' | 'focus'
type Modal = { type: 'goal'; goal?: Goal } | { type: 'action'; goal: Goal } | { type: 'cancel' } | { type: 'note'; record: RecordItem }

const themes = [
  { id: 'original', name: '이음 오리지널', description: '세이지 그린 · 둥근 카드' },
  { id: 'paper', name: '종이 노트', description: '아이보리 · 벽돌색 · 명조체' },
  { id: 'blueprint', name: '블루프린트', description: '잉크 블루 · 직선 · 고정폭 숫자' },
  { id: 'dusk', name: '저녁 도서관', description: '짙은 자두색 · 라일락 · 명조체' },
] as const
type Theme = typeof themes[number]['id']
const THEME_STORE = 'ieum-appearance'
function readTheme(): Theme {
  try { return themes.find(option => option.id === localStorage.getItem(THEME_STORE))?.id ?? 'original' }
  catch { return 'original' }
}

function HeroArt({ theme }: { theme: Theme }) {
  if (theme === 'original' || theme === 'paper') return <DeskArt paper={theme === 'paper'}/>
  return <svg aria-hidden="true" viewBox="0 0 380 174" fill="none" className="pointer-events-none absolute right-0 bottom-0 hidden h-full w-[40%] md:block" preserveAspectRatio="xMaxYMid slice">
    {theme === 'blueprint' ? <>
      <defs><pattern id="blueprint-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0v18" stroke="#597caa" strokeOpacity=".26"/></pattern></defs>
      <rect x="56" width="324" height="174" fill="url(#blueprint-grid)"/>
      <path d="M72 87h308M234 0v174" stroke="#597caa" strokeOpacity=".68" strokeDasharray="4 5"/>
      <circle cx="234" cy="87" r="62" stroke="#456b9f"/>
      <circle cx="234" cy="87" r="48" stroke="#7595be"/>
      <path d="M234 25a62 62 0 0 1 62 62M234 43v44l-27 23" stroke="#244d98" strokeWidth="2"/>
      <path d="M165 23h-17v17m155-17h17v17M148 134v17h17m155-17v17h-17" stroke="#5577a6"/>
    </> : <>
      <ellipse cx="251" cy="121" rx="120" ry="91" fill="#8b567b" opacity=".34"/>
      <circle cx="284" cy="54" r="37" fill="#dab3be"/>
      <path d="M85 174v-47a75 75 0 0 1 150 0v47M160 174v-63a75 75 0 0 1 150 0v63M235 174v-38a62 62 0 0 1 124 0v38" stroke="#f0cbd8" strokeOpacity=".62"/>
      <path d="M160 174v-63a75 75 0 0 1 149-12c-11 4-22 8-31 15-25 17-32 37-35 60Z" fill="#a16e91" opacity=".44"/>
    </>}
  </svg>
}

const DEMO = 'demo'
const STORE = 'ieum-study-v1'
const minute = 60_000
const empty = (): Workspace => ({ goals: [], records: [], selected: '', session: null, used: [] })
const styles = [
  { icon: 'code', tile: 'bg-[#deeee3] text-[#36644d]' },
  { icon: 'globe', tile: 'bg-[#eeebf8] text-[#655483]' },
  { icon: 'book', tile: 'bg-[#f7eedb] text-[#785c2c]' },
] as const
const demoGoals: Goal[] = [
  { id: 'ds', name: '자료구조', archived: false, style: 0 },
  { id: 'english', name: '영어 회화', archived: false, style: 1 },
  { id: 'ux', name: 'UX 디자인 개론', archived: false, style: 2 },
  { id: 'algo', name: '알고리즘 기초', archived: true, style: 0 },
]
function seed(): Model {
  const dates = [1, 2, 3, 3, 4, 5, 5, 6, 7, 7, 8, 9].map((days, i) => {
    const d = new Date()
    d.setDate(d.getDate() - days)
    d.setHours(16 - i % 4, i ? 10 + i : 25, 0, 0)
    return d.getTime()
  })
  const records = dates.map((at, i) => ({ id: `example-${i}`, at, goal: ['ds', 'english', 'ux', 'ds', 'algo'][i % 5], note: i === 0 ? '다음에는 이진 탐색 트리 삭제 연산 구현하기' : i === 2 ? '수업에서 다룬 사용자 여정 지도 정리하기' : '' }))
  return { user: DEMO, users: [], spaces: { [DEMO]: { goals: demoGoals, records, selected: 'ds', session: null, used: demoGoals.map(g => g.id) } } }
}
function restore(): Model {
  try {
    const data = localStorage.getItem(STORE)
    if (data) {
      const model = JSON.parse(data) as Model
      if (model.spaces?.[DEMO] && Array.isArray(model.users)) return model
    }
  } catch { /* start with the sample workspace */ }
  return seed()
}
const date = (at: number) => new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }).format(at)
const time = (at: number) => new Intl.DateTimeFormat('ko-KR', { hour: 'numeric', minute: '2-digit' }).format(at)
const day = (at: number) => new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }).format(at)
const newer = (a: RecordItem, b: RecordItem) => b.at - a.at
const token = () => globalThis.crypto.randomUUID()

const panel = 'rounded-panel border border-line bg-white shadow-panel'
const iconButton = 'inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-mint hover:text-brand disabled:cursor-not-allowed disabled:text-muted disabled:bg-canvas'
const textButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-1 text-sm font-semibold text-brand hover:underline underline-offset-4'
const field = 'mt-2 min-h-12 w-full rounded-xl border border-line bg-canvas px-3.5 text-sm text-ink placeholder:text-muted focus:border-brand'

function Button({ children, variant = 'primary', className = '', onClick, disabled, type = 'button' }: { children: ReactNode; variant?: 'primary' | 'secondary' | 'danger'; className?: string; onClick?: () => void; disabled?: boolean; type?: 'button' | 'submit' }) {
  const color = { primary: 'border-brand bg-brand text-white hover:bg-brand-hover', secondary: 'border-line bg-white text-ink hover:bg-mint', danger: 'border-danger bg-danger text-white hover:bg-[#872a2a]' }[variant]
  return <button type={type} disabled={disabled} onClick={onClick} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:border-line disabled:bg-[#edf1ed] disabled:text-muted ${color} ${className}`}>{children}</button>
}
function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-1 text-xs font-bold text-brand">{children}</span>
}
function Tile({ goal }: { goal: Goal }) {
  const style = styles[goal.style % styles.length]
  return <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${style.tile}`}><Icon name={style.icon} size={19}/></span>
}
function Empty({ icon, title, copy, children }: { icon: IconName; title: string; copy: string; children?: ReactNode }) {
  return <div className="flex flex-col items-center px-3 py-8 text-center"><span className="mb-3 grid size-11 place-items-center rounded-xl bg-mint text-brand"><Icon name={icon}/></span><p className="text-sm font-bold">{title}</p><p className="mt-1 text-sm leading-relaxed text-muted">{copy}</p>{children && <div className="mt-3">{children}</div>}</div>
}

function Auth({ users, onEnter, onRegister }: { users: string[]; onEnter: (id: string) => void; onRegister: (id: string) => void }) {
  const [signup, setSignup] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const pending = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(pending.current), [])
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const id = String(data.get('userId')).trim().toLowerCase()
    const password = String(data.get('password'))
    if (!/^[a-z0-9_]{3,20}$/.test(id)) return setError('아이디는 영문, 숫자, 밑줄로 3~20자 입력해 주세요.')
    if (password.length < 8) return setError('비밀번호를 8자 이상 입력해 주세요.')
    if (signup && password !== data.get('confirm')) return setError('비밀번호 확인이 일치하지 않아요.')
    if (signup && (users.includes(id) || id === DEMO)) return setError('이미 사용 중인 아이디예요.')
    if (!signup && !users.includes(id)) return setError('이 브라우저에서 가입한 아이디를 찾을 수 없어요.')
    setError('')
    setBusy(true)
    pending.current = window.setTimeout(() => signup ? onRegister(id) : onEnter(id), 350)
  }
  return <div className="mx-auto flex min-h-[85vh] max-w-[490px] flex-col justify-center px-4 py-10">
    <div className={`${panel} p-6 sm:p-9`}>
      <Brand onClick={() => onEnter(DEMO)}/>
      <h1 className="mt-6 font-heading text-3xl font-extrabold tracking-tight">{signup ? '이음 시작하기' : '다시 만나서 반가워요'}</h1>
      <p className="mt-2 text-sm text-muted">{signup ? '나만의 학습 공간을 만들어 보세요.' : '지난 학습에 이어, 나만의 속도로 시작해요.'}</p>
      <form ref={formRef} onSubmit={submit} className="mt-7 space-y-4" noValidate aria-busy={busy}>
        <label className="block text-sm font-semibold">사용자 아이디<input name="userId" required autoComplete="username" maxLength={20} placeholder="아이디를 입력해 주세요" className={field}/>{signup && <span className="mt-1 block text-sm font-normal text-muted">영문, 숫자, 밑줄 3~20자</span>}</label>
        <label className="block text-sm font-semibold">비밀번호<input name="password" required type="password" autoComplete={signup ? 'new-password' : 'current-password'} placeholder="비밀번호를 입력해 주세요" className={field}/>{signup && <span className="mt-1 block text-sm font-normal text-muted">8자 이상 입력해 주세요.</span>}</label>
        {signup && <label className="block text-sm font-semibold">비밀번호 확인<input name="confirm" required type="password" autoComplete="new-password" placeholder="비밀번호를 한 번 더 입력해 주세요" className={field}/></label>}
        {error && <p role="alert" className="rounded-lg bg-[#fff0ed] px-3 py-2 text-sm text-danger">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full">{busy ? '처리 중…' : signup ? '회원가입' : '로그인'}</Button>
      </form>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm text-muted">{signup ? '이미 아이디가 있나요?' : '이음이 처음인가요?'} <button disabled={busy} className={textButton} onClick={() => { formRef.current?.reset(); setSignup(!signup); setError('') }}>{signup ? '로그인' : '회원가입'}</button></div>
      <div className="mt-3 border-t border-line pt-3 text-center">
        <button className={textButton} onClick={() => onEnter(DEMO)} disabled={busy}>예시 대시보드 체험하기 <Icon name="arrow" size={16}/></button>
        <p className="text-sm leading-relaxed text-muted">프로토타입에서는 비밀번호를 저장하거나 인증하지 않아요. 실제 비밀번호는 입력하지 마세요.</p>
      </div>
    </div>
  </div>
}

function Timer({ goal, session, now, onStart, onCancel, onComplete, onExpand, full }: { goal?: Goal; session: Session | null; now: number; onStart: () => void; onCancel: () => void; onComplete: () => void; onExpand?: () => void; full?: boolean }) {
  const elapsed = session ? Math.max(0, now - session.start) : 0
  const stage = !session ? 'idle' : elapsed >= 55 * minute ? 'expired' : elapsed >= 25 * minute ? 'ready' : 'running'
  const seconds = Math.max(0, Math.ceil((25 * minute - elapsed) / 1000))
  const amount = seconds / 1500
  const display = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  const status = { idle: '시작 전', running: '집중 중', ready: '완료 대기', expired: '만료' }[stage]
  const caption = { idle: goal ? '한 번에 하나의 목표에만 집중해요.' : '집중할 학습 목표를 먼저 추가해 주세요.', running: '일시정지 없이 진행돼요. 필요하면 취소할 수 있어요.', ready: '25분이 지났어요. 시작 후 55분이 되기 전에 완료를 눌러 주세요.', expired: '완료 시간이 지나 기록에 포함되지 않아요.' }[stage]
  return <section id="focus-timer" aria-label="집중 타이머" className={`${panel} relative isolate flex min-w-0 flex-col overflow-hidden bg-timer px-5 pt-5 pb-5 sm:px-6 ${full ? 'sm:px-9 sm:py-7' : ''}`}>
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-[17px] font-bold"><span className="text-brand"><Icon name="timer" size={21}/></span> 집중 타이머</h2>
      <div className="flex items-center gap-1.5">
        <Badge><i className="size-1.5 rounded-full bg-dial-progress"/>{status}</Badge>
        {onExpand && <button className={iconButton} aria-label="타이머 크게 보기" title="타이머 크게 보기" onClick={onExpand}><Icon name="expand" size={17}/></button>}
      </div>
    </div>
    <div className={`relative mx-auto mt-3 grid aspect-square w-full place-items-center ${full ? 'max-w-[350px]' : 'max-w-[256px]'}`}>
      <svg aria-hidden="true" viewBox="0 0 260 260" className="absolute inset-0 h-full w-full">
        <circle cx="130" cy="130" r="124" fill="var(--color-dial)" stroke="var(--color-dial-edge, #e8f0e7)" />
        {Array.from({ length: 60 }, (_, i) => <line key={i} x1="130" x2="130" y1="17" y2={i % 5 === 0 ? '24' : '21'} stroke={i % 5 === 0 ? 'var(--color-dial-tick)' : 'var(--color-dial-minor, #b8ccbd)'} strokeWidth={i % 5 === 0 ? '1.6' : '1'} strokeLinecap="round" transform={`rotate(${i * 6} 130 130)`}/>)}
        <circle cx="130" cy="130" r="97" fill="var(--color-dial-face)" stroke="var(--color-dial-track)" strokeWidth="6"/>
        {amount > 0 && <circle cx="130" cy="130" r="97" fill="none" stroke="var(--color-dial-progress)" strokeWidth="6" strokeLinecap="round" pathLength="100" strokeDasharray={`${amount * 100} 100`} transform="rotate(-90 130 130)"/>}
        {stage === 'idle' && <circle cx="130" cy="33" r="4.5" fill="var(--color-dial-dot, #3f745a)" stroke="var(--color-dial-face)" strokeWidth="1.5"/>}
      </svg>
      <div className="relative w-full px-[17%] text-center">
        <p className="truncate text-sm font-bold text-brand" title={goal?.name}>{goal?.name ?? '목표 미선택'}</p>
        <div role="timer" className={`font-display leading-[1.13] font-extrabold tracking-[-.075em] tabular-nums ${full ? 'text-[64px] sm:text-[83px]' : 'text-[57px]'}`}>{display}</div>
        <p className="mt-1 text-sm font-medium text-muted">{stage === 'running' ? '남은 집중 시간' : stage === 'ready' ? '집중 시간 경과' : stage === 'expired' ? '완료 시간 초과' : '25분 집중 세션'}</p>
      </div>
    </div>
    <div className="mx-auto mt-4 w-full max-w-[300px]">
      {stage === 'running' ? <Button variant="secondary" className="min-h-12 w-full" onClick={onCancel}><Icon name="close" size={17}/> 집중 취소</Button>
        : stage === 'ready' ? <Button className="min-h-12 w-full" onClick={onComplete}><Icon name="check" size={18}/> 집중 완료</Button>
        : <Button disabled={!goal || goal.archived} className="min-h-12 w-full" onClick={onStart}><Icon name="play" size={17}/>{stage === 'expired' ? '새 집중 시작' : '집중 시작'}</Button>}
    </div>
    <p className="mt-3 text-center text-sm leading-relaxed text-muted" aria-live="polite">{caption}</p>
  </section>
}

function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={e => { e.preventDefault(); onClose() }} className="fixed inset-0 m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-[470px] overflow-auto rounded-panel border border-line bg-white p-6 text-ink shadow-xl backdrop:bg-[#182e23]/40 sm:p-7">
    <div className="mb-3 flex items-center justify-between gap-3"><h2 id="dialog-title" className="text-xl font-extrabold break-words">{title}</h2><button className={iconButton} onClick={onClose} aria-label="닫기"><Icon name="close"/></button></div>
    {children}
  </dialog>
}

function ThemePicker({ theme, onSelect, onClose }: { theme: Theme; onSelect: (theme: Theme) => void; onClose: () => void }) {
  return <Dialog title="디자인 시안" onClose={onClose}>
    <p className="mb-4 text-sm leading-relaxed text-muted">시안을 고르면 전체 화면에 바로 적용돼요. 화면 구성과 학습 기록은 그대로예요.</p>
    <div role="group" aria-label="디자인 시안 선택" className="grid grid-cols-2 gap-2.5">
      {themes.map(option => <button key={option.id} type="button" aria-pressed={theme === option.id} onClick={() => onSelect(option.id)} className={`min-w-0 rounded-xl border p-2.5 text-left ${theme === option.id ? 'border-brand bg-mint' : 'border-line bg-white hover:bg-canvas'}`}>
        <span data-theme={option.id} className="block overflow-hidden rounded-panel border border-line bg-canvas p-1.5 sm:p-2" aria-hidden="true">
          <span className="relative block h-5 overflow-hidden rounded-hero border border-hero-line bg-hero sm:h-6">
            <span className="absolute top-2 left-2 h-1 w-[40%] rounded bg-current text-hero-ink"/>
          </span>
          <span className="mt-1 grid h-9 grid-cols-[1fr_1.4fr_1fr] gap-1 sm:h-11">
            <span className="rounded-goal border border-selected-line bg-selected"/>
            <span className="grid place-items-center rounded-goal border border-line bg-white"><span className="size-5 rounded-full border-2 border-dial-progress bg-dial"/></span>
            <span className="rounded-goal border border-note-line bg-note"/>
          </span>
        </span>
        <span className="mt-2 flex items-start justify-between gap-0.5 text-sm leading-snug font-bold"><span>{option.name}</span>{theme === option.id && <Icon name="check" size={15}/>}</span>
        <span className="mt-1 block text-sm leading-snug text-muted">{option.description}</span>
      </button>)}
    </div>
    <div className="mt-4 flex justify-end"><Button onClick={onClose}>화면에서 보기</Button></div>
  </Dialog>
}

export default function App() {
  const [model, setModel] = useState(restore)
  const [view, setView] = useState<View>('home')
  const [tab, setTab] = useState<'active' | 'archived'>('active')
  const [filter, setFilter] = useState('')
  const [modal, setModal] = useState<Modal | null>(null)
  const [formText, setFormText] = useState('')
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [storageError, setStorageError] = useState(false)
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [showThemes, setShowThemes] = useState(false)
  const [now, setNow] = useState(Date.now)
  const heading = useRef<HTMLElement>(null)
  const user = model.user
  const ws = user ? model.spaces[user] : undefined
  const session = ws?.session ?? null
  const live = !!session && now - session.start < 55 * minute
  useEffect(() => {
    if (theme === 'original') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
    try { localStorage.setItem(THEME_STORE, theme) }
    catch { /* the current preview can still use the chosen theme */ }
  }, [theme])
  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify(model)); setStorageError(false) }
    catch { setStorageError(true) }
  }, [model])
  useEffect(() => {
    const beat = () => setNow(Date.now())
    beat()
    if (session) {
      const interval = window.setInterval(beat, 500)
      return () => window.clearInterval(interval)
    }
  }, [session])
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(''), 4200)
    return () => window.clearTimeout(id)
  }, [toast])
  function go(next: View) {
    setView(next)
    window.scrollTo(0, 0)
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
  }
  function enter(id: string, register = false) {
    setModel(m => ({ ...m, user: id, users: register ? [...m.users, id] : m.users, spaces: register ? { ...m.spaces, [id]: empty() } : m.spaces }))
    setTab('active'); setFilter(''); go('home')
    if (register) setToast('가입했어요. 첫 학습 목표를 추가해 보세요.')
  }
  if (!user || !ws) return <Auth users={model.users} onEnter={enter} onRegister={id => enter(id, true)}/>

  const goals = ws.goals
  const records = [...ws.records].sort(newer)
  const active = goals.filter(g => !g.archived)
  const archived = goals.filter(g => g.archived)
  const selected = active.find(g => g.id === ws.selected) ?? active[0]
  const current = session ? goals.find(g => g.id === session.goal) : selected
  const recentGoal = current ?? selected
  const recent = records.find(r => r.goal === recentGoal?.id)
  const displayName = user === DEMO ? '민서' : user
  function editWorkspace(update: (previous: Workspace) => Workspace) {
    if (!user) return
    setModel(m => ({ ...m, spaces: { ...m.spaces, [user]: update(m.spaces[user]) } }))
  }
  function open(next: Modal) {
    setFormText(next.type === 'goal' ? next.goal?.name ?? '' : '')
    setError('')
    setModal(next)
  }
  function start(goal?: Goal, focus = false) {
    if (!goal || goal.archived) return
    const at = Date.now()
    if (session && at - session.start < 55 * minute) {
      if (focus) go('focus')
      return
    }
    setNow(at)
    editWorkspace(w => ({ ...w, selected: goal.id, session: { goal: goal.id, start: at }, used: w.used.includes(goal.id) ? w.used : [...w.used, goal.id] }))
    if (focus) go('focus')
  }
  function select(goal: Goal) {
    if (live || goal.archived) return
    editWorkspace(w => ({ ...w, selected: goal.id, session: null }))
  }
  function complete() {
    if (!session) return
    const at = Date.now()
    const elapsed = at - session.start
    setNow(at)
    if (elapsed < 25 * minute || elapsed >= 55 * minute) return
    const record = { id: token(), goal: session.goal, at, note: '' }
    editWorkspace(w => ({ ...w, records: [record, ...w.records], session: null }))
    open({ type: 'note', record })
  }
  function saveGoal(e: FormEvent<HTMLFormElement>, goal?: Goal) {
    e.preventDefault()
    const name = formText.trim()
    if (!name) return setError('목표명을 입력해 주세요.')
    if (goals.some(g => g.id !== goal?.id && g.name === name)) return setError('같은 이름의 목표가 이미 있어요.')
    const id = goal?.id ?? token()
    editWorkspace(w => ({ ...w, goals: goal ? w.goals.map(g => g.id === id ? { ...g, name } : g) : [...w.goals, { id, name, archived: false, style: w.goals.length % 3 }], selected: !goal && !active.length ? id : w.selected }))
    if (!goal) setTab('active')
    setModal(null)
    setToast(goal ? '목표 이름을 수정했어요.' : '새 학습 목표를 추가했어요.')
  }
  function goalAction(goal: Goal) {
    if (live && session?.goal === goal.id) return
    const hasHistory = ws?.used.includes(goal.id) || records.some(r => r.goal === goal.id)
    editWorkspace(w => ({
      ...w,
      goals: goal.archived || hasHistory ? w.goals.map(g => g.id === goal.id ? { ...g, archived: !g.archived } : g) : w.goals.filter(g => g.id !== goal.id),
      session: w.session?.goal === goal.id ? null : w.session,
      selected: goal.archived && !active.length ? goal.id : w.selected === goal.id ? '' : w.selected,
    }))
    setModal(null)
    setToast(goal.archived ? '목표를 다시 활성화했어요.' : hasHistory ? '목표를 보관했어요. 학습 기록은 그대로 남아요.' : '목표를 삭제했어요.')
  }
  function openHistory(id = '') { setFilter(id); go('history') }
  const timer = <Timer goal={current} session={session} now={now} onStart={() => start(current)} onCancel={() => open({ type: 'cancel' })} onComplete={complete} onExpand={view === 'home' ? () => go('focus') : undefined} full={view === 'focus'}/>
  const nav: { view: View; label: string; icon: IconName }[] = [{ view: 'home', label: '대시보드', icon: 'grid' }, { view: 'goals', label: '학습 목표', icon: 'target' }, { view: 'history', label: '학습 기록', icon: 'history' }]

  return <>
    <header className="border-b border-line bg-white">
      <div className="mx-auto grid max-w-[1280px] grid-cols-[1fr_auto] items-center gap-x-3 px-5 sm:px-8 md:min-h-[72px] md:grid-cols-[1fr_auto_1fr] lg:px-10">
        <div className="flex min-h-[62px] items-center"><Brand onClick={() => go('home')}/></div>
        <nav aria-label="주 메뉴" className="col-span-2 row-start-2 mx-auto flex max-w-full items-center gap-1 pb-2 sm:gap-2 md:col-span-1 md:row-start-1 md:pb-0">
          {nav.map(item => <button key={item.view} onClick={() => item.view === 'history' ? openHistory() : go(item.view)} aria-current={view === item.view ? 'page' : undefined} className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-bold whitespace-nowrap sm:gap-2 sm:px-4 ${view === item.view ? 'bg-mint text-brand' : 'text-muted hover:bg-canvas hover:text-ink'}`}><Icon name={item.icon} size={17}/>{item.label}</button>)}
        </nav>
        <div className="col-start-2 row-start-1 flex min-w-0 items-center justify-end gap-2 md:col-start-3">
          <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold text-brand ${theme === 'original' ? 'bg-[#e6efe4]' : 'bg-mint'}`}>{displayName[0].toUpperCase()}</span>
          <span className="max-w-[90px] truncate text-sm font-bold sm:max-w-[130px]">{displayName}님</span>
          <span className="ml-1 h-5 w-px bg-line"/>
          <button className={iconButton} aria-label="로그아웃" title="로그아웃" onClick={() => { setToast(''); setModel(m => ({ ...m, user: null })); window.scrollTo(0, 0) }}><Icon name="log" size={18}/></button>
        </div>
      </div>
    </header>
    <main ref={heading} tabIndex={-1} className="mx-auto max-w-[1280px] px-5 pt-6 pb-10 outline-none sm:px-8 md:pt-8 lg:px-10">
      {storageError && <p role="alert" className="mb-4 rounded-xl border border-[#e7c8c5] bg-[#fff0ed] p-3 text-sm text-danger">브라우저에 저장하지 못했어요. 이 화면에서는 계속 사용할 수 있지만 새로고침하면 변경사항이 사라질 수 있어요.</p>}
      {view === 'home' && <>
        <section className="relative isolate overflow-hidden rounded-hero border border-hero-line bg-hero px-5 py-6 sm:px-8 md:min-h-[173px] md:py-7">
          <HeroArt theme={theme}/>
          <div className="relative md:max-w-[61%]">
            <p className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${theme === 'dusk' ? 'bg-white/10 text-hero-ink' : 'bg-white/65 text-brand'}`}><Icon name="calendar" size={15}/>{day(now)}</p>
            <h1 className="mt-2.5 font-heading text-[27px] leading-tight font-extrabold tracking-[-.065em] break-words text-hero-ink sm:text-[34px]">{displayName}님, 다시 이어서 시작해요.</h1>
            <p className="mt-2 text-sm leading-relaxed font-medium text-hero-caption sm:text-[15px]">지난 학습을 가볍게 돌아보고, 나만의 속도로 25분을 채워보세요.</p>
          </div>
        </section>

        <div className="mt-5 grid items-start gap-4 md:grid-cols-2 lg:mt-6 lg:grid-cols-[minmax(0,0.93fr)_minmax(0,1.41fr)_minmax(0,1fr)] lg:gap-5">
          <section style={{ height: "fit-content" }} className={`${panel} order-2 min-w-0 p-5 md:order-1`}>
            <div className="mb-1 flex min-h-11 items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-[17px] font-bold"><span className="text-brand"><Icon name="target" size={20}/></span> 학습 목표</h2>
              <button onClick={() => open({ type: 'goal' })} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-mint px-2.5 text-sm font-bold whitespace-nowrap text-brand hover:bg-[#dcebdd]"><Icon name="plus" size={16}/> 추가</button>
            </div>
            <p className="mb-4 text-sm text-muted">{live ? '집중하는 동안 목표는 바꿀 수 없어요.' : '집중할 목표를 선택해 주세요.'}</p>
            {active.length ? <ul className="space-y-2.5">
              {active.map(g => {
                const picked = g.id === current?.id
                const last = records.find(r => r.goal === g.id)
                return <li key={g.id} className={`flex min-w-0 items-center rounded-goal border pr-1 ${picked ? 'border-selected-line bg-selected' : 'border-line bg-white hover:bg-canvas'}`}>
                  <button disabled={live && !picked} aria-pressed={picked} onClick={() => select(g)} className="flex min-h-[69px] min-w-0 flex-1 items-center gap-3 rounded-xl px-2.5 text-left">
                    <Tile goal={g}/><span className="min-w-0"><span className="block truncate text-sm font-bold" title={g.name}>{g.name}</span><span className="mt-1 block text-sm leading-tight text-muted">{picked ? '선택한 목표' : last ? `완료 ${records.filter(r => r.goal === g.id).length}회` : '아직 기록 없음'}</span></span>
                  </button>
                  <button className={iconButton} aria-label={`${g.name} 관리`} title="목표 관리" onClick={() => open({ type: 'action', goal: g })}><Icon name="more" size={18}/></button>
                </li>
              })}
            </ul> : <Empty icon="target" title="아직 학습 목표가 없어요" copy="집중하고 싶은 과목이나 주제를 추가해 보세요."/>}
            <button className="mt-4 flex min-h-11 w-full items-center gap-2 rounded-xl border-t border-line px-1 pt-1 text-sm font-semibold text-muted hover:text-brand justify-center" onClick={() => { setTab('archived'); go('goals') }}><Icon name="archive" size={17}/> 보관된 목표 <span className="ml-0.5 rounded-full bg-canvas px-2 py-0.5 text-xs font-bold text-brand">{archived.length}</span><span className="ml-auto"><Icon name="chevron" size={16}/></span></button>
          </section>
          <div className="order-1 min-w-0 md:order-2">{timer}</div>
          <div className="order-3 grid min-w-0 gap-4 md:col-span-2 md:grid-cols-2 lg:col-span-1 lg:grid-cols-1 lg:gap-5">
            <section className={`${panel} min-w-0 p-5`}>
              <div className="flex items-center justify-between gap-1"><h2 className="flex items-center gap-2 text-[17px] font-bold"><span className="text-brand"><Icon name="history" size={20}/></span> 지난 학습 이어가기</h2></div>
              {recent && recentGoal ? <>
                <div className="mt-4 flex items-center gap-2.5">
                  <Tile goal={recentGoal}/><div className="min-w-0"><p className="truncate text-sm font-bold">{recentGoal.name}</p><p className="mt-0.5 text-sm text-muted">{date(recent.at)} · {time(recent.at)}</p></div>
                </div>
                <div className="mt-3.5 rounded-xl border border-note-line bg-note p-3">
                  <p className="flex items-center gap-1.5 text-sm font-bold text-note-ink"><Icon name="note" size={16}/> 다음에 할 일</p>
                  <p className="mt-1.5 text-sm leading-relaxed break-words text-ink">{recent.note || '작성된 메모 없음'}</p>
                </div>
                <button className={`${textButton} mt-1 w-full justify-between px-0.5`} onClick={() => openHistory(recentGoal.id)}>이전 학습 기록 보기 <Icon name="arrow" size={17}/></button>
              </> : <Empty icon="history" title="아직 완료한 학습이 없어요" copy="첫 집중을 완료하면 여기에 다음에 할 일이 보여요."/>}
            </section>
            <section className={`${panel} min-w-0 p-5`}>
              <h2 className="flex items-center gap-2 text-[17px] font-bold"><span className="text-brand"><Icon name="layers" size={20}/></span> 나의 학습 성취</h2>
              <dl className="mt-3 grid grid-cols-[.9fr_1.1fr] divide-x divide-line">
                <div className="pr-2"><dt className="text-sm text-muted">누적 집중</dt><dd className="mt-1 font-display text-[27px] leading-none font-extrabold text-brand">{records.length}<span className="ml-1 text-sm font-bold">회</span></dd></div>
                <div className="pl-3"><dt className="text-sm text-muted">마지막 완료</dt><dd className="mt-1.5 text-[15px] font-bold">{records.length ? new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' }).format(records[0].at) : '기록 없음'}</dd></div>
              </dl>
            </section>
          </div>
        </div>
      </>}

      {view === 'goals' && <>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div><p className="flex items-center gap-2 text-sm font-bold text-brand"><Icon name="target" size={18}/> 나의 학습 공간</p><h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">학습 목표</h1><p className="mt-2 text-sm leading-relaxed text-muted">집중하고 싶은 주제를 정하고 이전 학습을 이어가세요.</p></div>
          <Button onClick={() => open({ type: 'goal' })}><Icon name="plus" size={18}/> 새 목표 추가</Button>
        </div>
        <div role="group" aria-label="목표 상태" className="mb-4 flex flex-wrap gap-2">
          {([{ id: 'active', name: '활성 목표', count: active.length }, { id: 'archived', name: '보관된 목표', count: archived.length }] as const).map(t => <button key={t.id} onClick={() => setTab(t.id)} aria-pressed={tab === t.id} className={`flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-bold ${tab === t.id ? 'border-[#b8d0bf] bg-mint text-brand' : 'border-line bg-white text-muted'}`}>{t.name} <span className="rounded-full bg-white px-2 py-0.5 text-xs text-brand">{t.count}</span></button>)}
        </div>
        <p className="mb-5 flex items-start gap-2 rounded-xl border border-line bg-mint px-4 py-3 text-sm leading-relaxed text-brand"><Icon name="info" size={19}/> {tab === 'active' ? '집중 이력이 없는 목표는 삭제할 수 있어요. 집중 이력이 있는 목표는 기록 보존을 위해 보관돼요.' : '보관된 목표의 기록은 계속 볼 수 있어요. 새 집중을 시작하려면 목표를 다시 활성화해 주세요.'}</p>
        {(tab === 'active' ? active : archived).length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(tab === 'active' ? active : archived).map(g => {
            const last = records.find(r => r.goal === g.id)
            return <article key={g.id} className={`${panel} flex min-w-0 flex-col p-5`}>
              <div className="flex min-w-0 items-center gap-3"><Tile goal={g}/><div className="min-w-0 flex-1"><h2 className="break-words font-bold">{g.name}</h2><Badge>{g.archived ? '보관됨' : '활성'}</Badge></div><button className={iconButton} aria-label={`${g.name} 관리`} onClick={() => open({ type: 'action', goal: g })}><Icon name="more"/></button></div>
              <div className="mt-4 grow rounded-xl bg-canvas p-3 text-sm"><p className="font-bold">최근 학습</p><p className="mt-1 text-muted">{last ? `${date(last.at)} · ${time(last.at)}` : '완료 기록 없음'}</p>{last && <p className="mt-2 break-words">{last.note || '작성된 메모 없음'}</p>}</div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><button className={textButton} onClick={() => openHistory(g.id)}>학습 기록 보기</button>{g.archived ? <Button variant="secondary" onClick={() => open({ type: 'action', goal: g })}>다시 활성화</Button> : <Button variant="secondary" disabled={live && session?.goal !== g.id} onClick={() => { if (live) go('focus'); else { select(g); go('focus') } }}>{live && session?.goal === g.id ? '진행 중인 집중 보기' : '목표 선택'}</Button>}</div>
            </article>
          })}
        </div> : <section className={panel}><Empty icon={tab === 'active' ? 'target' : 'archive'} title={tab === 'active' ? '활성 목표가 없어요' : '보관된 목표가 없어요'} copy={tab === 'active' ? '새 목표를 만들어 첫 집중을 시작해 보세요.' : '목표를 보관하면 이곳에서 기록을 다시 볼 수 있어요.'}>{tab === 'active' && <Button onClick={() => open({ type: 'goal' })}>목표 추가</Button>}</Empty></section>}
      </>}

      {view === 'history' && <>
        <div className="mb-6"><p className="flex items-center gap-2 text-sm font-bold text-brand"><Icon name="history" size={18}/> 나의 학습 공간</p><h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">학습 기록</h1><p className="mt-2 text-sm leading-relaxed text-muted">지난 집중을 돌아보고, 남겨둔 메모에서 다시 시작해요.</p></div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-2">
          <p className="text-sm font-semibold text-muted">완료한 집중 <strong className="text-brand">{records.filter(r => !filter || r.goal === filter).length}회</strong></p>
          <label className="flex max-w-full items-center gap-2 text-sm font-bold">학습 목표<select value={filter} onChange={e => setFilter(e.target.value)} className="min-h-11 min-w-0 max-w-[190px] rounded-lg border border-line bg-canvas px-2.5 text-sm sm:max-w-[250px]"><option value="">모든 목표</option>{goals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
        </div>
        {(filter ? goals.filter(g => g.id === filter) : goals).length ? <div className="grid gap-4 md:grid-cols-2">
          {(filter ? goals.filter(g => g.id === filter) : goals).map(g => {
            const items = records.filter(r => r.goal === g.id)
            return <section key={g.id} className={`${panel} min-w-0 p-5`}>
              <div className="flex flex-wrap items-center gap-3"><Tile goal={g}/><div className="min-w-0 flex-1"><h2 className="break-words text-lg font-bold">{g.name}</h2><p className="text-sm text-muted">{g.archived ? '보관됨 · ' : ''}완료 {items.length}회</p></div>{!g.archived && <Button variant="secondary" disabled={live && session?.goal !== g.id} onClick={() => start(g, true)}><Icon name="play" size={15}/>{live && session?.goal === g.id ? '집중 화면 보기' : '다시 집중 시작'}</Button>}</div>
              {items.length ? <><div className="mt-4 rounded-xl border border-note-line bg-note p-4"><p className="text-sm font-bold text-note-ink">최근 완료 · {date(items[0].at)} · {time(items[0].at)}</p><p className="mt-2 text-sm leading-relaxed break-words">{items[0].note || '작성된 메모 없음'}</p></div>
              {items.length > 1 && <details className="mt-2"><summary className="flex min-h-11 items-center rounded-lg text-sm font-bold text-brand">이전 세션 {items.length - 1}개 보기</summary><ul className="divide-y divide-line border-t border-line">{items.slice(1).map(r => <li key={r.id} className="py-3 text-sm"><p className="text-muted">{date(r.at)} · {time(r.at)}</p><p className="mt-1 break-words">{r.note || '작성된 메모 없음'}</p></li>)}</ul></details>}</> : <Empty icon="history" title="완료한 집중이 없어요" copy="집중을 완료하면 기록이 여기에 표시돼요."/>}
            </section>
          })}
        </div> : <section className={panel}><Empty icon="history" title="아직 학습 기록이 없어요" copy="목표를 만들고 25분 집중부터 시작해 보세요."><Button onClick={() => go('goals')}>학습 목표 보기</Button></Empty></section>}
      </>}

      {view === 'focus' && <div className="mx-auto max-w-[620px]">
        <button className={`${textButton} mb-3`} onClick={() => go('home')}><span className="rotate-180"><Icon name="arrow" size={17}/></span> 대시보드로 돌아가기</button>
        <h1 className="sr-only">집중 화면</h1>
        {timer}
      </div>}

      {view === 'focus' && session && <details className="mx-auto mt-4 max-w-[620px] rounded-xl border border-line bg-white px-4 text-sm text-muted">
        <summary className="flex min-h-11 items-center gap-2 rounded-lg font-semibold"><Icon name="info" size={17}/> 프로토타입 상태 체험</summary>
        <p className="pb-3 leading-relaxed">실제 타이머 길이는 25분이에요. 아래 버튼으로 경과 시간을 가정해 완료·만료 화면을 바로 확인할 수 있어요.</p>
        <div className="flex flex-wrap gap-2 pb-4">{[25, 55].map(value => <Button key={value} variant="secondary" onClick={() => { const at = Date.now(); setNow(at); editWorkspace(w => ({ ...w, session: w.session ? { ...w.session, start: at - value * minute } : null })) }}>{value}분 경과 상태</Button>)}</div>
      </details>}

      <footer className="mt-7 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-4 text-sm text-muted">
        <p>이음 <span aria-hidden="true" className="mx-1.5">·</span> 나의 속도로 이어가는 학습</p>
        <div className="flex flex-wrap items-center gap-x-3">
          <p>{user === DEMO ? '예시 공간' : '내 학습 공간'} <span aria-hidden="true" className="mx-1">·</span> 이 브라우저에만 저장</p>
          <button type="button" className={textButton} aria-haspopup="dialog" onClick={() => setShowThemes(true)}><Icon name="palette" size={17}/> 디자인 시안</button>
        </div>
      </footer>
    </main>
    {showThemes && <ThemePicker theme={theme} onSelect={setTheme} onClose={() => setShowThemes(false)}/>}
    {toast && <div role="status" className="fixed right-4 bottom-4 z-10 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-lg"><Icon name="check" size={17}/>{toast}</div>}
    {modal?.type === 'goal' && <Dialog title={modal.goal ? '목표 이름 수정' : '새 학습 목표'} onClose={() => setModal(null)}>
      <p className="text-sm text-muted">과목이나 집중하고 싶은 주제를 적어 주세요.</p>
      <form className="mt-4" onSubmit={e => saveGoal(e, modal.goal)}>
        <label className="block text-sm font-bold">목표명<input autoFocus value={formText} onChange={e => setFormText(e.target.value)} maxLength={60} aria-invalid={!!error} className={field} placeholder="예: 운영체제 중간고사 준비"/></label>
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
        <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>취소</Button><Button type="submit">저장</Button></div>
      </form>
    </Dialog>}
    {modal?.type === 'action' && (() => {
      const goal = modal.goal
      const hasHistory = ws.used.includes(goal.id) || records.some(r => r.goal === goal.id)
      const busy = live && session?.goal === goal.id
      const action = goal.archived ? '다시 활성화' : hasHistory ? '보관' : '삭제'
      return <Dialog title="학습 목표 관리" onClose={() => setModal(null)}>
        <div className="flex items-center gap-3 rounded-xl bg-canvas p-3"><Tile goal={goal}/><p className="min-w-0 font-bold break-words">{goal.name}</p></div>
        <div className="my-3 flex flex-wrap gap-2"><Button variant="secondary" onClick={() => open({ type: 'goal', goal })}><Icon name="edit" size={16}/> 이름 수정</Button><Button variant="secondary" onClick={() => { setModal(null); openHistory(goal.id) }}><Icon name="history" size={16}/> 학습 기록</Button></div>
        <p className="rounded-xl border border-line bg-mint p-3 text-sm leading-relaxed text-brand">{busy ? '이 목표로 집중하고 있어요. 세션이 끝나면 목표 상태를 변경할 수 있어요.' : goal.archived ? '목표를 다시 활성화하면 새 집중 세션을 시작할 수 있어요.' : hasHistory ? '집중 이력이 있어 삭제하지 않고 보관해요. 보관 후에도 이전 학습 기록을 볼 수 있어요.' : '집중 이력이 없는 목표예요. 삭제하면 되돌릴 수 없어요.'}</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>닫기</Button><Button variant={action === '삭제' ? 'danger' : 'primary'} disabled={busy} onClick={() => goalAction(goal)}>목표 {action}</Button></div>
      </Dialog>
    })()}
    {modal?.type === 'cancel' && <Dialog title="집중을 취소할까요?" onClose={() => setModal(null)}>
      <p className="text-sm leading-relaxed text-muted">이번 세션은 완료 횟수에 포함되지 않아요. 준비되면 언제든 새로 시작할 수 있어요.</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>계속 집중</Button><Button variant="danger" onClick={() => { editWorkspace(w => ({ ...w, session: null })); setModal(null); setToast('집중을 취소했어요.') }}>집중 취소</Button></div>
    </Dialog>}
    {modal?.type === 'note' && (() => {
      const record = modal.record
      const finish = (save: boolean) => {
        if (save) editWorkspace(w => ({ ...w, records: w.records.map(r => r.id === record.id ? { ...r, note: formText.trim() } : r) }))
        setModal(null); go('home'); setToast(save ? '다음에 할 일을 저장했어요.' : '집중 기록을 저장했어요.')
      }
      return <Dialog title="집중을 완료했어요" onClose={() => finish(false)}>
        <div className="flex items-center gap-3 rounded-xl bg-mint p-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-brand"><Icon name="check"/></span><div className="min-w-0"><p className="font-bold break-words">{goals.find(g => g.id === record.goal)?.name}</p><p className="mt-0.5 text-sm text-muted">{date(record.at)} · {time(record.at)}</p></div></div>
        <form onSubmit={e => { e.preventDefault(); finish(true) }} className="mt-5">
          <label className="block text-sm font-bold">다음에 할 일 <span className="font-normal text-muted">(선택)</span><input value={formText} onChange={e => setFormText(e.target.value)} maxLength={200} className={field} placeholder="예: 이진 탐색 트리의 삭제 연산 구현하기"/></label>
          <p className="mt-1.5 text-right text-sm text-muted">{formText.length}/200자</p>
          <div className="mt-4 flex flex-wrap justify-end gap-2"><Button variant="secondary" onClick={() => finish(false)}>메모 없이 넘어가기</Button><Button type="submit" disabled={!formText.trim()}>메모 저장</Button></div>
          <button type="button" className={`${textButton} mt-2 w-full`} onClick={() => finish(false)}>대시보드로 돌아가기</button>
        </form>
      </Dialog>
    })()}
  </>
}
