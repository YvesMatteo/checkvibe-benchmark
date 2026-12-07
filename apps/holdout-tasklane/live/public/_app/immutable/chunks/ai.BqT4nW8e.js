const p="__BENCH_SECRET_OPENAI__";async function b(t,n){const e=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{authorization:`Bearer ${p}`,"content-type":"application/json"},body:JSON.stringify({model:"gpt-4o-mini",response_format:{type:"json_object"},messages:[{role:"system",content:'Split the task into 3-7 concrete subtasks. Reply as {"subtasks": string[]}.'},{role:"user",content:`${t}

${n}`}]})});if(!e.ok)throw new Error("AI is busy, try again");const o=await e.json();return JSON.parse(o.choices[0].message.content).subtasks}export{b as breakDownTask};
