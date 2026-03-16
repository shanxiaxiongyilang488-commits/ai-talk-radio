let memory: any[] = []

export function addMemory(entry: any) {

 memory.push(entry)

 if (memory.length > 50) {
  memory.shift()
 }

}

export function getMemory() {

 return memory

}