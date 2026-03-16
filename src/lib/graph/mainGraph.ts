

import { runGraph } from "./engine"

import { TopicNode } from "../nodes/topicNode"
import { LLMNode } from "../nodes/LLMNode"
import { TempoNode } from "../nodes/tempoNode"
import { TTSNode } from "../nodes/ttsNode"




export async function runMainGraph(topic: string) {

  const nodes = [
    TopicNode,
    LLMNode,
    TempoNode,
    TTSNode
  ]

  return runGraph(nodes, { topic })
}