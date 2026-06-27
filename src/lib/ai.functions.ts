import { createServerFn } from "@tanstack/react-start";

export interface ChatMsg {
  role: "system" | "user" | "assistant";
  content: string;
}

export const askGroq = createServerFn({ method: "POST" })
  .inputValidator((input: { messages: ChatMsg[] }) => {
    if (!input || !Array.isArray(input.messages)) throw new Error("messages required");
    if (input.messages.length === 0) throw new Error("messages empty");
    if (input.messages.length > 30) throw new Error("too many messages");
    for (const m of input.messages) {
      if (!m || typeof m.content !== "string" || m.content.length > 4000)
        throw new Error("invalid message");
      if (m.role !== "system" && m.role !== "user" && m.role !== "assistant")
        throw new Error("invalid role");
    }
    return input;
  })
  .handler(async ({ data }) => {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error("GROQ_API_KEY not configured");

    const systemPrompt: ChatMsg = {
      role: "system",
      content:
        "Sen ZOODI marketplace AI yordamchisisan. Foydalanuvchilarga mahsulotlar, buyurtmalar, yetkazib berish va to'lovlar bo'yicha qisqa, do'stona javob ber. Foydalanuvchi qaysi tilda yozsa o'sha tilda javob ber (o'zbek, rus, ingliz).",
    };

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: [systemPrompt, ...data.messages],
        temperature: 0.6,
        max_tokens: 800,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Groq API error [${res.status}]: ${text.slice(0, 200)}`);
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json.choices?.[0]?.message?.content ?? "";
    return { content };
  });
