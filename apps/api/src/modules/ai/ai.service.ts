import OpenAI from "openai";
import { config } from "../../config";

const client = config.OPENAI_API_KEY ? new OpenAI({ apiKey: config.OPENAI_API_KEY }) : undefined;

export async function answerKnowledgeQuestion(input: {
  prompt: string;
  context: string;
  projectName: string;
}) {
  if (!client) {
    return "AI is not configured. Add OPENAI_API_KEY to enable project-aware answers.";
  }

  const response = await client.responses.create({
    model: config.OPENAI_MODEL,
    input: [
      {
        role: "system",
        content:
          "You are Lumenboard's concise product intelligence assistant. Answer using the provided project context, state uncertainty, and provide practical next steps."
      },
      {
        role: "user",
        content: `Project: ${input.projectName}\n\nContext:\n${input.context}\n\nQuestion:\n${input.prompt}`
      }
    ]
  });

  return response.output_text;
}
