import { ELEVENLABS_API_KEY } from '$env/static/private';

const VOICEVOX_URL = process.env.VOICEVOX_URL ?? 'http://127.0.0.1:50021'

export async function POST({ request }) {
  try {
    const { text, voiceId, engine } = await request.json() as {
      text: string;
      voiceId: string;
      engine?: string;
    };

    console.log("TTS request:", { engine, voiceId })

    // VOICEVOX
    if (engine === 'voicevox') {
      const speakerId = parseInt(voiceId, 10)

      const queryRes = await fetch(
        `${VOICEVOX_URL}/audio_query?text=${encodeURIComponent(text)}&speaker=${speakerId}`,
        { method: 'POST' }
      )

      if (!queryRes.ok) {
        console.error('VOICEVOX audio_query error:', await queryRes.text())
        return new Response(null, { status: 502 })
      }

      const audioQuery = await queryRes.json()

      const synthRes = await fetch(
        `${VOICEVOX_URL}/synthesis?speaker=${speakerId}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(audioQuery)
        }
      )

      if (!synthRes.ok) {
        console.error('VOICEVOX synthesis error:', await synthRes.text())
        return new Response(null, { status: 502 })
      }

      const audio = await synthRes.arrayBuffer()
      return new Response(audio, {
        headers: { 'Content-Type': 'audio/wav' }
      })
    }

    // ElevenLabs (default)
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': ELEVENLABS_API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2'
        })
      }
    )

    if (!response.ok) {
      console.error('ElevenLabs error:', await response.text())
      return new Response(null, { status: 204 })
    }

    const audio = await response.arrayBuffer()
    return new Response(audio, {
      headers: { 'Content-Type': 'audio/mpeg' }
    })

  } catch (err) {
    console.error('TTS error:', err)
    return new Response(null, { status: 500 })
  }
}