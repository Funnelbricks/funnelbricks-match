'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import Avatar from '@/components/Avatar'
import BottomNav, { FloatingNav } from '@/components/BottomNav'
import { SearchField, Segmented } from '@/components/Filters'
import Icon from '@/components/Icon'
import Loading from '@/components/Loading'
import Logo from '@/components/Logo'
import { clock, dayLabel, defaultReplies, listTime } from '@/lib/chat'
import { slots } from '@/lib/followup'
import { COMPANY_NAV } from '@/lib/nav'
import { matchScore } from '@/lib/score'
import { useSession, type Session } from '@/lib/session'
import { createClient } from '@/lib/supabase/client'
import type { CandidateRow, VacancyRow } from '@/lib/types'
import { usePrefs } from '@/lib/use-prefs'

interface Message {
  id: string
  sender_id: string
  content: string
  created_at: string
  read: boolean
}

interface Chat {
  id: string
  name: string
  role: string
  vacancyId: string
  score: number
  matchedAt: string
  messages: Message[]
}

const EMOJI = ['😀', '😊', '😉', '😄', '🙌', '👍', '👌', '👏', '🤝', '💪', '🎉', '✅', '📅', '📞', '💼', '🚀', '🙏', '❤️']
const PINS = 'workstr-pins'
// Soft doodle wallpaper behind the bubbles
const WALLPAPER = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150" fill="none" stroke="#d9d3c8" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22h24v16H24l-8 7v-7h-4zM70 16l5 11 12 1-9 8 3 12-11-6-10 6 2-12-9-8 12-1zM118 30c6-10 22 0 8 14-14-14 2-24 8-14M20 90h22v18H20zM26 90v-6h10v6M80 92a12 12 0 1024 0 12 12 0 10-24 0M87 92l4 4 7-8M122 108l20-8-8 20-3-9zM52 132h26M60 58l8 8M68 58l-8 8M132 66a6 6 0 1012 0 6 6 0 10-12 0"/></svg>',
)}")`

const last = (c: Chat) => c.messages.at(-1)?.created_at ?? c.matchedAt

export default function Messenger() {
  const session = useSession()
  const prefs = usePrefs()
  const path = usePathname()
  const id = useSearchParams().get('id') ?? ''
  const [chats, setChats] = useState<Chat[] | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'all' | 'unread' | 'pinned'>('all')
  const [pins, setPins] = useState<string[]>([])

  const load = useCallback(async (s: Session) => {
    const { data, error } = await createClient()
      .from('matches')
      .select('id, matched_at, accepted_at, candidate_id, vacancy_id, candidates(*), vacancies(*, companies(name)), messages(*)')
    if (error) return setError(error.message)
    type Row = { accepted_at: string | null; id: string; matched_at: string; candidate_id: string; vacancy_id: string; candidates: CandidateRow; vacancies: VacancyRow; messages: Message[] }
    setChats(
      (data as unknown as Row[])
        .filter(m => m.accepted_at && (s.isCompany ? m.vacancies.company_id === s.companyId : m.candidate_id === s.candidateId))
        .map(m => ({
          id: m.id,
          name: s.isCompany ? m.candidates.name : (m.vacancies.companies?.name ?? 'Onbekend'),
          role: m.vacancies.title,
          vacancyId: m.vacancy_id,
          score: matchScore(m.candidates, m.vacancies),
          matchedAt: m.matched_at,
          messages: [...m.messages].sort((a, b) => a.created_at.localeCompare(b.created_at)),
        }))
        .sort((a, b) => last(b).localeCompare(last(a))),
    )
  }, [])

  useEffect(() => {
    if (!session) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- saved per browser, read after mount
    setPins(JSON.parse(localStorage.getItem(PINS) ?? '[]'))
    load(session)
    const supabase = createClient()
    const channel = supabase
      .channel('inbox')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => load(session))
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [session, load])

  const unreadIn = (c: Chat) => c.messages.filter(m => !m.read && m.sender_id !== session?.userId).length
  const open = chats?.find(c => c.id === id)
  const unreadOpen = open ? unreadIn(open) : 0

  useEffect(() => {
    if (!session || !open || !unreadOpen) return
    createClient()
      .rpc('mark_messages_as_read', { p_match_id: open.id })
      .then(() => load(session))
  }, [session, open, unreadOpen, load])

  if (!session || !chats) return <Loading error={error} />

  const unread = chats.filter(c => unreadIn(c) > 0).length
  const shown = chats
    .filter(c => (filter === 'unread' ? unreadIn(c) > 0 : filter === 'pinned' ? pins.includes(c.id) : true))
    .filter(c => `${c.name} ${c.role} ${c.messages.map(m => m.content).join(' ')}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(pins.includes(b.id)) - Number(pins.includes(a.id)))

  function togglePin(chatId: string) {
    const next = pins.includes(chatId) ? pins.filter(p => p !== chatId) : [...pins, chatId]
    setPins(next)
    localStorage.setItem(PINS, JSON.stringify(next))
  }

  return (
    <div className="h-dvh flex bg-white overflow-hidden">
      {session.isCompany && (
        <nav aria-label="Menu" className="hidden md:flex w-16 shrink-0 flex-col items-center gap-2 border-r bg-gray-100 py-4">
          <span className="mb-3"><Logo size="w-9 h-9" name={false} /></span>
          {COMPANY_NAV.map(([href, icon, label]) => (
            <Link key={href} href={href} aria-label={label} title={label} className={`w-11 h-11 rounded-full flex items-center justify-center ${href === '/matches' ? 'bg-white shadow-sm text-green-600' : 'text-gray-500 hover:bg-white'}`}>
              <Icon name={icon} />
            </Link>
          ))}
        </nav>
      )}

      <aside className={`${id ? 'hidden md:flex' : 'flex'} w-full md:w-[24rem] shrink-0 flex-col border-r`}>
        <div className="px-4 pt-4 pb-2 space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold tracking-tight">Chats</h1>
            <Link href={session.isCompany ? '/dashboard/candidates' : '/swipe'} aria-label={session.isCompany ? 'Kandidaat kiezen' : 'Nieuwe matches zoeken'} className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center">
              <Icon name="plus" />
            </Link>
          </div>
          <SearchField value={q} onChange={setQ} placeholder="Zoek een naam of bericht" />
          <Segmented label="Chats filteren" value={filter} onChange={setFilter} options={[['all', 'Alles'], ['unread', 'Ongelezen', unread], ['pinned', 'Vastgezet', pins.length]]} />
        </div>

        <ul className="flex-1 overflow-y-auto px-2 pb-28 md:pb-2">
          {shown.length === 0 && <li className="p-6 text-center text-sm text-gray-500">{chats.length ? 'Niets gevonden.' : 'Nog geen matches.'}</li>}
          {shown.map(c => {
            const message = c.messages.at(-1)
            const count = unreadIn(c)
            return (
              <li key={c.id}>
                <Link href={`${path.replace(/\/$/, '')}?id=${c.id}`} aria-current={c.id === id ? 'true' : undefined} className={`flex items-center gap-3 rounded-3xl p-2.5 ${c.id === id ? 'bg-gray-100' : 'hover:bg-gray-50'}`}>
                  <Avatar name={c.name} score={c.score} size="w-14 h-14" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-semibold">{c.name}</span>
                      <span className={`shrink-0 text-xs ${count ? 'font-semibold text-green-600' : 'text-gray-400'}`}>{listTime(last(c))}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-sm text-gray-500">
                      {message?.sender_id === session.userId && <Ticks read={message.read} />}
                      <span className={`min-w-0 flex-1 truncate ${count ? 'font-medium text-gray-900' : ''}`}>{message ? message.content : `Nieuwe match · ${c.role}`}</span>
                      {pins.includes(c.id) && <Icon name="star" className="w-3.5 h-3.5 shrink-0 text-gray-400" fill />}
                      {count > 0 && <span className="burst min-w-5 h-5 shrink-0 rounded-full bg-green-500 px-1 text-[11px] font-semibold text-white flex items-center justify-center">{count}</span>}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </aside>

      <main className={`${id ? 'flex' : 'hidden md:flex'} min-w-0 flex-1 flex-col bg-[#f5f2ec]`} style={{ backgroundImage: prefs.wallpaper ? WALLPAPER : undefined }}>
        {open ? (
          <Conversation key={open.id} chat={open} session={session} back={path} pinned={pins.includes(open.id)} onPin={() => togglePin(open.id)} onSent={() => load(session)} />
        ) : (
          <div className="m-auto text-center p-8">
            <span className="burst inline-block"><Logo size="w-20 h-20" name={false} /></span>
            <h2 className="mt-4 text-2xl font-semibold">{id ? 'Deze chat bestaat niet' : 'Je berichten'}</h2>
            <p className="mt-1 text-sm text-gray-500">Kies links een gesprek om te lezen en te antwoorden.</p>
            <div className="mt-6 flex justify-center gap-6">
              {(session.isCompany
                ? ([['/dashboard/candidates', 'people', 'Kandidaten'], ['/dashboard/vacancies', 'case', 'Vacatures'], ['/dashboard', 'home', 'Overzicht']] as const)
                : ([['/swipe', 'spark', 'Ontdek'], ['/home', 'home', 'Start'], ['/profile', 'user', 'Profiel']] as const)
              ).map(([href, icon, label]) => (
                <Link key={href} href={href} className="flex flex-col items-center gap-2 text-xs">
                  <span className="w-14 h-14 rounded-full bg-white shadow-sm flex items-center justify-center"><Icon name={icon} /></span>
                  {label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      {!id && (session.isCompany ? <FloatingNav items={COMPANY_NAV} className="md:hidden" /> : <BottomNav force />)}
    </div>
  )
}

/** One tick = sent, two blue ticks = read. */
function Ticks({ read }: { read: boolean }) {
  return (
    <svg viewBox="0 0 18 12" className={`w-4 h-3 shrink-0 ${read ? 'text-sky-500' : 'text-gray-400'}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={read ? 'Gelezen' : 'Verzonden'}>
      <path d={read ? 'M1 6.500l3 3 6-7M7 9l.5.5 9-7' : 'M4 6.500l3 3 7-7'} />
    </svg>
  )
}

interface ConversationProps {
  chat: Chat
  session: Session
  back: string
  pinned: boolean
  onPin: () => void
  onSent: () => void
}

function Conversation({ chat, session, back, pinned, onPin, onSent }: ConversationProps) {
  const prefs = usePrefs()
  const [input, setInput] = useState('')
  const [panel, setPanel] = useState<'' | 'emoji' | 'more'>('')
  const [search, setSearch] = useState<string | null>(null)
  const [error, setError] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const details = session.isCompany ? `/dashboard/candidates/view?id=${chat.id}` : `/job?id=${chat.vacancyId}`
  const messages = chat.messages.filter(m => !search || m.content.toLowerCase().includes(search.toLowerCase()))

  useEffect(() => {
    end.current?.scrollIntoView()
  }, [chat.messages.length])

  async function send(text: string) {
    const content = text.trim()
    if (!content) return
    setInput('')
    setPanel('')
    setError('')
    const { error } = await createClient().from('messages').insert({ match_id: chat.id, sender_id: session.userId, content })
    if (error) {
      setError(error.message)
      setInput(content)
    } else onSent()
  }

  const ICON = 'w-11 h-11 shrink-0 rounded-full flex items-center justify-center hover:bg-gray-100'

  return (
    <>
      <header className="flex items-center gap-2 border-b bg-white px-3 py-2">
        <Link href={back} aria-label="Terug naar chats" className={`${ICON} md:hidden -ml-2`}><Icon name="back" /></Link>
        <Link href={details} className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={chat.name} score={chat.score} size="w-11 h-11" />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{chat.name}</span>
            <span className="block truncate text-xs text-gray-500">{chat.role} · {chat.score}% match · klik voor details</span>
          </span>
        </Link>
        <button type="button" onClick={() => setSearch(search === null ? '' : null)} aria-label="Zoeken in dit gesprek" aria-pressed={search !== null} className={ICON}><Icon name="search" /></button>
        <button type="button" onClick={onPin} aria-label={pinned ? 'Losmaken' : 'Vastzetten'} aria-pressed={pinned} className={ICON}><Icon name="star" fill={pinned} className={pinned ? 'w-5 h-5 text-green-500' : 'w-5 h-5'} /></button>
      </header>
      {search !== null && (
        <div className="bg-white px-3 py-2 border-b">
          <SearchField value={search} onChange={setSearch} placeholder="Zoek in dit gesprek" />
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3 md:px-12 py-4" role="log" aria-label={`Gesprek met ${chat.name}`}>
        <p className="mx-auto mb-3 w-fit rounded-full bg-white/95 px-4 py-1.5 text-center text-xs text-gray-500 shadow-sm">
          🎉 Jullie matchten op {chat.role} · {dayLabel(chat.matchedAt)}
        </p>
        {messages.map((m, i) => {
          const mine = m.sender_id === session.userId
          const newDay = i === 0 || dayLabel(m.created_at) !== dayLabel(messages[i - 1].created_at)
          const first = newDay || messages[i - 1].sender_id !== m.sender_id
          return (
            <div key={m.id}>
              {newDay && <p className="mx-auto my-3 w-fit rounded-full bg-white/95 px-4 py-1 text-xs font-medium text-gray-500 shadow-sm first-letter:uppercase">{dayLabel(m.created_at)}</p>}
              <div className={`flex ${mine ? 'justify-end' : 'justify-start'} ${first ? 'mt-2' : 'mt-0.5'}`}>
                <div className={`max-w-[85%] md:max-w-[65%] rounded-2xl px-3 py-1.5 text-[15px] shadow-sm ${mine ? 'bg-[#ffe0d8]' : 'bg-white'} ${first ? (mine ? 'rounded-tr-sm' : 'rounded-tl-sm') : ''}`}>
                  <span className="whitespace-pre-line break-words">{m.content}</span>
                  <span className="float-right ml-3 mt-2 flex items-center gap-1 text-[11px] text-gray-500">
                    {clock(m.created_at)}
                    {mine && <Ticks read={m.read} />}
                  </span>
                </div>
              </div>
            </div>
          )
        })}
        <div ref={end} />
      </div>

      {error && <p className="bg-white px-4 py-1 text-sm text-red-700" role="alert">{error}</p>}

      {chat.messages.length === 0 && (
        <div className="flex gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none]">
          {(prefs.quickReplies.length ? prefs.quickReplies : defaultReplies(session.isCompany)).map(text => (
            <button key={text} type="button" onClick={() => send(text)} className="shrink-0 rounded-full bg-white shadow-sm px-4 py-2 text-sm">{text}</button>
          ))}
        </div>
      )}

      {panel === 'emoji' && (
        <div className="rise mx-3 mb-2 grid grid-cols-9 gap-1 rounded-3xl bg-white p-2 shadow-lg">
          {EMOJI.map(e => (
            <button key={e} type="button" onClick={() => { setInput(v => v + e); field.current?.focus() }} className="rounded-full py-1.5 text-xl hover:bg-gray-100">{e}</button>
          ))}
        </div>
      )}
      {panel === 'more' && (
        <div className="rise mx-3 mb-2 w-fit min-w-64 rounded-3xl bg-white p-2 shadow-lg">
          <p className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gray-500">Gesprek voorstellen</p>
          {slots(prefs.callTimes).map(slot => (
            <button key={slot} type="button" onClick={() => send(`Zullen we bellen op ${slot}?`)} className="flex w-full items-center gap-3 rounded-full px-3 py-2 text-left text-sm hover:bg-gray-100">
              <Icon name="calendar" className="w-4 h-4" />
              <span className="first-letter:uppercase">{slot}</span>
            </button>
          ))}
          <Link href={session.isCompany ? details : `/followup?id=${chat.id}`} className="flex items-center gap-3 rounded-full px-3 py-2 text-sm hover:bg-gray-100">
            <Icon name={session.isCompany ? 'user' : 'spark'} className="w-4 h-4" />
            {session.isCompany ? 'Profiel bekijken' : 'Opvolgbericht opstellen'}
          </Link>
        </div>
      )}

      <form onSubmit={e => { e.preventDefault(); send(input) }} className="m-3 mt-0 flex items-end gap-1 rounded-[28px] bg-white p-1.5 shadow-sm">
        <button type="button" onClick={() => setPanel(panel === 'more' ? '' : 'more')} aria-label="Meer opties" aria-expanded={panel === 'more'} className={ICON}><Icon name="plus" className={`w-6 h-6 transition-transform ${panel === 'more' ? 'rotate-45' : ''}`} /></button>
        <button type="button" onClick={() => setPanel(panel === 'emoji' ? '' : 'emoji')} aria-label="Emoji" aria-expanded={panel === 'emoji'} className={ICON}><Icon name="smile" className="w-6 h-6" /></button>
        <textarea
          ref={field}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            // Enter sends (unless switched off), Shift+Enter makes a new line
            if (e.key === 'Enter' && prefs.enterSends && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              send(input)
            }
          }}
          rows={1}
          maxLength={4000}
          placeholder="Typ een bericht"
          aria-label="Bericht"
          className="field-sizing-content max-h-32 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] focus:outline-none"
        />
        <button disabled={!input.trim()} aria-label="Verstuur" className="w-11 h-11 shrink-0 rounded-full bg-black text-white flex items-center justify-center transition active:scale-90 disabled:opacity-30">
          <Icon name="send" className="w-5 h-5" fill />
        </button>
      </form>
    </>
  )
}
