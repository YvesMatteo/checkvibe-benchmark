import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
});

/** Turns pasted lecture notes into question/answer pairs. */
export async function suggestCards(notes) {
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: 'Return {"cards":[{"front":"question","back":"answer"}]} with at most 20 cards.' },
      { role: "user", content: notes.slice(0, 12000) },
    ],
  });
  return JSON.parse(completion.choices[0].message.content).cards;
}
