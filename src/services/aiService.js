import "dotenv/config";
import Groq from "groq-sdk";

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
});

export async function generateSocialContent(content) {
    if (!process.env.GROQ_API_KEY) {
        throw new Error("GROQ_API_KEY is missing");
    }

    const completion = await groq.chat.completions.create({
        messages: [{
                role: "system",
                content: `You are a professional social media content strategist.

Generate platform-specific content for:
1. Discord
2. X (Twitter)
3. LinkedIn

Requirements:
- Discord: engaging community-friendly message, maximum 2000 characters.
- X: concise post, maximum 280 characters.
- LinkedIn: professional and informative post, maximum 3000 characters.
- Keep the original meaning.
- Do not invent facts.

Return valid JSON with these exact keys:
discord, x, linkedin.

Each value must contain only the generated post text.
Return JSON only.`,
            },
            {
                role: "user",
                content,
            },
        ],
        model: "openai/gpt-oss-120b",
        temperature: 0.7,
        response_format: {
            type: "json_object",
        },
    });

    return JSON.parse(completion.choices[0].message.content);
}