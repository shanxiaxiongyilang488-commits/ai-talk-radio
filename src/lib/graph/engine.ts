export type Node = {
  id: string
  run: (input: any) => Promise<any>
}

export async function runGraph(nodes: Node[], input: any) {
  let data = input

  for (const node of nodes) {
    data = await node.run(data)
  }

  return data
}