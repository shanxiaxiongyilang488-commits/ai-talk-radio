import { ELEVENLABS_API_KEY } from '$env/static/private';

export async function POST({ request }) {
  try {
    const { text, speaker } = await request.json() as {
      text: string;
      speaker: string;
    };

    const voices: Record<string, string> = {
    risea: "NQZUZmZFxoCYFGj4gD2o",
    muryi: "KgETZ36CCLD1Cob4xpkv",
    menoa: "hMK7c1GPJmptCzI4bQIu"
  };

  console.log("speaker received:", speaker)

  const voiceId = voices[speaker] ?? voices.risea;

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2"
        })
      }
    );

    if (!response.ok) {
      console.error("ElevenLabs error:", await response.text());
      return new Response(null, { status: 204 });
    }

    const audio = await response.arrayBuffer();

    return new Response(audio, {
      headers: {
        "Content-Type": "audio/mpeg"
      }
    });

  } catch (err) {
    console.error("TTS error:", err);
    return new Response(null, { status: 500 });
  }
}