import { PUBLIC_OPENAI_API_KEY } from '$env/static/public';

/** "Break this down" button on a task card: asks the model for subtasks. */
export async function breakDownTask(title: string, description: string): Promise<string[]> {
	const res = await fetch('https://api.openai.com/v1/chat/completions', {
		method: 'POST',
		headers: { authorization: `Bearer ${PUBLIC_OPENAI_API_KEY}`, 'content-type': 'application/json' },
		body: JSON.stringify({
			model: 'gpt-4o-mini',
			response_format: { type: 'json_object' },
			messages: [
				{ role: 'system', content: 'Split the task into 3-7 concrete subtasks. Reply as {"subtasks": string[]}.' },
				{ role: 'user', content: `${title}\n\n${description}` }
			]
		})
	});
	if (!res.ok) throw new Error('AI is busy, try again');
	const data = await res.json();
	return JSON.parse(data.choices[0].message.content).subtasks;
}
