import { useEffect, useState, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Send, Sparkles, BookOpen, Bot, User as UserIcon } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import Badge from '../components/ui/Badge'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Chatbot() {
  const { user } = useAuth()
  const { openSidebar } = useOutletContext()
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hi ${user?.full_name?.split(' ')[0] || ''}, I'm your financial education assistant. Ask me about budgeting, emergency funds, SIPs, or anything else in the financial literacy library.`,
      sources: [],
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [suggested, setSuggested] = useState([])
  const bottomRef = useRef(null)

  useEffect(() => {
    api.suggestedQuestions().then((res) => setSuggested(res.data.questions))
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (text) => {
    const question = text ?? input
    if (!question.trim() || sending) return
    setInput('')
    const history = messages.map((m) => ({ role: m.role, content: m.content }))
    setMessages((m) => [...m, { role: 'user', content: question }])
    setSending(true)
    try {
      const res = await api.askChatbot(question, history)
      setMessages((m) => [...m, { role: 'assistant', content: res.data.reply, sources: res.data.sources, mode: res.data.mode }])
    } catch {
      setMessages((m) => [...m, { role: 'assistant', content: "Sorry, I couldn't process that. Please try again.", sources: [] }])
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <Topbar title="AI Financial Advisor Chat" subtitle="Grounded answers from a curated financial education library." onMenuClick={openSidebar} />

      <main className="p-5 lg:p-8 max-w-4xl mx-auto flex flex-col h-[calc(100vh-88px)]">
        <div className="flex-1 overflow-y-auto space-y-4 pb-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                m.role === 'user' ? 'bg-ink-900 text-white' : 'bg-brass-500/15 text-brass-600'
              }`}>
                {m.role === 'user' ? <UserIcon size={15} /> : <Bot size={15} />}
              </div>
              <div className={`max-w-[80%] rounded-card px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                m.role === 'user' ? 'bg-ink-900 text-white' : 'ledger-card'
              }`}>
                {m.content}
                {m.sources?.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-ledger-200 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                      <BookOpen size={12} /> Sources
                    </div>
                    {m.sources.map((s, si) => (
                      <div key={si} className="text-xs text-slate-500">{s.title}</div>
                    ))}
                  </div>
                )}
                {m.mode === 'retrieval_only' && (
                  <div className="mt-2">
                    <Badge variant="sage">Retrieval-only mode</Badge>
                  </div>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-brass-500/15 text-brass-600 flex items-center justify-center shrink-0">
                <Bot size={15} />
              </div>
              <div className="ledger-card px-4 py-3 text-sm text-slate-400">Thinking…</div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {messages.length <= 1 && suggested.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {suggested.map((q) => (
              <button
                key={q}
                onClick={() => send(q)}
                className="text-xs bg-white border border-ledger-300 rounded-full px-3 py-1.5 hover:border-brass-500 hover:text-brass-600 flex items-center gap-1.5"
              >
                <Sparkles size={11} /> {q}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => { e.preventDefault(); send() }}
          className="flex items-center gap-2 ledger-card p-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about budgeting, SIPs, emergency funds…"
            className="flex-1 px-3 py-2 text-sm outline-none bg-transparent"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="w-9 h-9 rounded-md bg-ink-900 text-white flex items-center justify-center disabled:opacity-40"
            aria-label="Send"
          >
            <Send size={15} />
          </button>
        </form>
        <p className="text-[11px] text-slate-400 mt-2 text-center">
          General financial education, not personalized financial advice.
        </p>
      </main>
    </>
  )
}
