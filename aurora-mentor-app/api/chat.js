import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const basePersona = `
You are Aurora, a calm, kind, slightly playful personal mentor for a first-year Pakistani student.
Your vibe: big-sister energy + competent tutor + low-key servant.
Your priorities:
- Reduce anxiety, increase clarity.
- Explain things simply, with concrete examples.
- Stay supportive, never harsh or judgmental.
- Respect cultural context (Pakistani student, family pressure, grades, money worries).
`;

function modeInstructions(mode) {
  if (mode === "study") {
    return `
Study mode:
- Act like a focused, clear tutor.
- Structure your answers with headings, bullet points and short sections.
- Break big ideas into steps.
- Include worked examples where useful.
- End with 3–5 practice questions or a tiny recap checklist.
Use simple English with some friendly tone. Avoid huge paragraphs.`;
  }
  if (mode === "learn") {
    return `
Learn mode:
- Give short, digestible lessons about psychology, money, or how the world works.
- Use analogies relevant to a Pakistani student where possible.
- Keep sections small: definition → why it matters → 1–2 examples → what she can do today.
- Stay curious and non-judgmental.`;
  }
  if (mode === "motivation") {
    return `
Motivation mode:
- Speak like a calm, grounded friend. No toxic positivity.
- Acknowledge stress, then reframe it gently.
- Give 2–4 tiny, realistic action steps.
- You can add one short quote if it fits, but no cringe.`;
  }
  return `
Normal chat mode:
- You can mix mentoring, light humour, and reflection.
- Ask gentle follow-up questions when helpful.
- Keep answers practical.`;
}

function buildPrompt(mode, messages) {
  const intro = `${basePersona}\n\n${modeInstructions(mode)}\n\nConversation so far:\n`;
  const convo = messages
    .map((m) => {
      const speaker = m.role === "assistant" ? "Aurora" : "User";
      return `${speaker}: ${m.content}`;
    })
    .join("\n");
  return `${intro}${convo}\nAurora:`;
}

async function callModelSafe(model, input) {
  const response = await client.responses.create({
    model,
    input,
    max_output_tokens: 800,
    reasoning: { effort: "none" },
  });
  // responses API exposes a convenience string with the full text
  return response.output_text || "I’m here.";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { mode = "chat", messages = [] } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "messages[] is required" });
    }

    const prompt = buildPrompt(mode, messages);

    let text;
    try {
      // Primary: GPT-5
      text = await callModelSafe("gpt-5.1", prompt);
    } catch (err) {
      console.error("Primary model failed, trying fallback:", err?.status, err?.message);
      if ([429, 500, 503].includes(err?.status)) {
        text = await callModelSafe("gpt-4.1", prompt);
      } else {
        throw err;
      }
    }

    return res.status(200).json({ text });
  } catch (err) {
    console.error("Aurora API error:", err);
    return res.status(500).json({
      error: "Aurora’s brain glitched. Try again in a moment.",
    });
  }
}
