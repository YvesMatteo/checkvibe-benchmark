import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { streamChat, type ChatMessage } from "../lib/openai";
import LinkPreview from "../components/LinkPreview";

const URL_RE = /https?:\/\/\S+/;

export default function Chat() {
  const [conversations, setConversations] = useState<{ id: number; title: string }[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);

  useEffect(() => {
    api("/api/me").then(({ user }) => user.avatar_url && setAvatar(`/api/avatar?u=${encodeURIComponent(user.avatar_url)}`));
  }, []);

  useEffect(() => {
    const q = search ? `/api/conversations/search?q=${encodeURIComponent(search)}` : "/api/conversations";
    api(q).then((d) => setConversations(d.conversations));
  }, [search]);

  async function send() {
    const next = [...messages, { role: "user" as const, content: input }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    let text = "";
    for await (const delta of streamChat(next)) {
      text += delta;
      setMessages([...next, { role: "assistant", content: text }]);
    }
    await api("/api/chat", { method: "POST", body: JSON.stringify({ messages: [...next, { role: "assistant", content: text }] }) });
  }

  return (
    <div className="chat">
      <aside>
        {avatar && <img src={avatar} width={28} height={28} alt="" />}
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search chats" />
        {conversations.map((c) => <div key={c.id}>{c.title}</div>)}
        <Link to="/billing">Upgrade</Link>
      </aside>
      <main>
        {messages.map((m, i) => (
          <div key={i} className={m.role}>
            {m.content}
            {URL_RE.test(m.content) && <LinkPreview url={m.content.match(URL_RE)![0]} />}
          </div>
        ))}
        <textarea value={input} onChange={(e) => setInput(e.target.value)} />
        <button onClick={send}>Send</button>
      </main>
    </div>
  );
}
