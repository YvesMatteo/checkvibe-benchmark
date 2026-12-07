import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
})

export async function writeDescription({ title, materials, notes }) {
  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: 'You write warm, honest product descriptions for handmade goods. Max 120 words.' },
      { role: 'user', content: `Item: ${title}\nMaterials: ${materials}\nMaker notes: ${notes}` },
    ],
  })
  return completion.choices[0].message.content
}
