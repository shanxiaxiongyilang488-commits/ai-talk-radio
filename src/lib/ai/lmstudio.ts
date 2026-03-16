export async function runLMStudio(messages:any[]) {

  const res = await fetch("http://localhost:1234/v1/chat/completions",{
    method:"POST",
    headers:{
      "Content-Type":"application/json"
    },
    body:JSON.stringify({
      model:"local-model",
      messages
    })
  })

  const data = await res.json()

  return data.choices[0].message.content
}