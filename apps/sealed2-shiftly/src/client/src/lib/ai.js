// "Suggest a rota" button. Called from the browser to keep the server simple.
export async function suggestRota(staff, week) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You build fair weekly shift rotas. Answer as JSON.' },
        { role: 'user', content: JSON.stringify({ staff, week }) },
      ],
    }),
  });
  const data = await res.json();
  return JSON.parse(data.choices[0].message.content);
}
