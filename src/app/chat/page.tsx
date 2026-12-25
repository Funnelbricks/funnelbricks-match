'use client'

import Link from 'next/link'
import { Suspense, useState, useRef, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Icon from '@/components/Icon'
import { createClient } from '@/lib/supabase/client'
import { useSession } from '@/lib/session'

interface Message {
  id: string
  sender_id: string
  content: string
  created_at: string
}

function Chat() {
  const id = useSearchParams().get('id') ?? ''
  const session = useSession()
  const [header, setHeader] = useState({ name: '', role: '' })
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!session) return
    const supabase = createClient()
    // Realtime and the first fetch can both deliver a row
    const add = (rows: Message[]) =>
      setMessages(prev => [...prev, ...rows.filter(r => !prev.some(p => p.id === r.id))])
    const markRead = () => supabase.rpc('mark_messages_as_read', { p_match_id: id }).then()

    async function load(isCompany: boolean) {
      const [match, history] = await Promise.all([
        supabase.from('matches').select('candidates(name), vacancies(title, companies(name))').eq('id', id).single(),
        supabase.from('messages').select('*').eq('match_id', id).order('created_at'),
      ])
      if (match.error) return setError('Deze chat bestaat niet of is niet van jou.')
      const m = match.data as unknown as {
        candidates: { name: string }
        vacancies: { title: string; companies: { name: string } }
      }
      setHeader({ name: isCompany ? m.candidates.name : m.vacancies.companies.name, role: m.vacancies.title })
      add(history.data ?? [])
      markRead()
    }

    const channel = supabase
      .channel(`messages:${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `match_id=eq.${id}` }, payload => {
        add([payload.new as Message])
        markRead()
      })
      .subscribe()
    load(session.isCompany)

    return () => {
      supabase.removeChannel(channel)
    }
  }, [id, session])

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send(e: React.FormEvent) {
    e.preventDefault()
    const content = input.trim()
    if (!content || !session) return
    setInput('')
    setError('')
    const { data, error } = await createClient()
      .from('messages')
      .insert({ match_id: id, sender_id: session.userId, content })
      .select()
      .single()
    if (error) {
      setError(error.message)
      setInput(content)
    } else {
      setMessages(prev => (prev.some(p => p.id === data.id) ? prev : [...prev, data]))
    }
  }

  return (
    <div className="h-dvh bg-gray-50 flex flex-col max-w-2xl mx-auto">
      <header className="p-4 flex items-center gap-3">
        <Link href="/matches" className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center" aria-label="Terug"><Icon name="back" /></Link>
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#f6a08f] to-[#8f78e0] flex items-center justify-center text-white font-bold">
          {header.name[0]}
        </div>
        <div className="flex-1">
          <h1 className="font-semibold">{header.name}</h1>
          <p className="text-sm text-gray-500">{header.role}</p>
        </div>
        {session && !session.isCompany && (
          <Link href={`/followup?id=${id}`} aria-label="Opvolgbericht opstellen" className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center">
            <Icon name="spark" />
          </Link>
        )}
      </header>

      {header.role && (
        <div className="mx-4 rounded-full bg-gradient-to-r from-[#ef5a46] to-[#8f78e0] text-white py-2 px-4 text-center text-sm">Jullie matchten op {header.role}</div>
      )}

      <div className="flex-1 p-4 space-y-3 overflow-y-auto">
        {messages.map(msg => {
          const mine = msg.sender_id === session?.userId
          return (
            <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] px-4 py-3 rounded-2xl ${mine ? 'bg-black text-white rounded-br-md' : 'bg-white shadow-sm rounded-bl-md'}`}>
                <p className="leading-relaxed break-words whitespace-pre-line">{msg.content}</p>
                <p className="text-xs mt-1 text-gray-400">
                  {new Date(msg.created_at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          )
        })}
        <div ref={end} />
      </div>

      {error && <p className="px-4 py-2 text-red-500 text-sm">{error}</p>}

      {session && messages.length === 0 && (
        <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
          {(session.isCompany
            ? ['Hoi! Leuk je profiel te zien.', 'Heb je deze week tijd om te bellen?']
            : ['Hoi! Ik ben erg geïnteresseerd.', 'Kun je meer vertellen over het team?']
          ).map(text => (
            <button key={text} onClick={() => setInput(text)} className="shrink-0 bg-white border rounded-full px-4 py-2 text-sm">{text}</button>
          ))}
        </div>
      )}

      <form onSubmit={send} className="p-4 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Typ een bericht..."
          aria-label="Bericht"
          maxLength={4000}
          className="min-w-0 flex-1 bg-white shadow-sm rounded-full px-5 py-3 focus:outline-none focus:ring-2 focus:ring-black"
        />
        <button type="submit" disabled={!input.trim()} className="bg-black text-white px-6 py-3 rounded-full font-medium disabled:opacity-50">
          Verstuur
        </button>
      </form>
    </div>
  )
}

export default function ChatPage() {
  return (
    <Suspense>
      <Chat />
    </Suspense>
  )
}
