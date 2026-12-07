// Streaming straight from the browser keeps latency down (no hop through our server).
const OPENAI_KEY = import.meta.env.VITE_OPENAI_API_KEY;

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export async function* streamChat(messages: ChatMessage[], model = "gpt-4o-mini") {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENAI_KEY}` },
    body: JSON.stringify({ model, messages, stream: true }),
  });
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    for (const line of decoder.decode(value).split("\n")) {
      if (!line.startsWith("data: ") || line.includes("[DONE]")) continue;
      const delta = JSON.parse(line.slice(6)).choices[0]?.delta?.content;
      if (delta) yield delta as string;
    }
  }
}
