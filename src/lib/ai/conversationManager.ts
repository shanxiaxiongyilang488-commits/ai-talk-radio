let turn = 0

const speakers = ["muryi", "risea"]

export function getNextSpeaker() {

  const speaker = speakers[turn % speakers.length]

  turn++

  return speaker
}

export function resetConversation() {
  turn = 0
}
