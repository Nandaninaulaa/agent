import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { StructuredCompletionParams, StructuredLLMClient } from "./types";

function toAnthropicInputSchema(schema: z.ZodType<unknown>): Record<string, unknown> {
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  // Anthropic's tool input_schema doesn't want the JSON-Schema meta key.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { $schema, ...rest } = jsonSchema;
  return rest;
}

export class AnthropicStructuredClient implements StructuredLLMClient {
  private client: Anthropic;
  private model: string;

  constructor(apiKey: string, model: string) {
    this.client = new Anthropic({ apiKey });
    this.model = model;
  }

  async complete<T>(params: StructuredCompletionParams<T>): Promise<T> {
    const { system, prompt, schema, toolName, toolDescription } = params;

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 4096,
      system,
      messages: [{ role: "user", content: prompt }],
      tools: [
        {
          name: toolName,
          description: toolDescription,
          input_schema: toAnthropicInputSchema(schema) as Anthropic.Tool.InputSchema,
        },
      ],
      // Force the model to call this exact tool -- this is what makes the
      // output shape deterministic rather than "usually JSON-shaped."
      tool_choice: { type: "tool", name: toolName },
    });

    const toolUse = response.content.find((block) => block.type === "tool_use");
    if (!toolUse || toolUse.type !== "tool_use") {
      throw new Error(
        `Anthropic response did not include a ${toolName} tool call (stop_reason: ${response.stop_reason})`
      );
    }

    // Belt-and-suspenders: forced tool_choice guarantees the *shape* matches
    // the JSON schema we sent, but re-validating with the original Zod
    // schema catches anything the JSON-Schema conversion couldn't express
    // (e.g. custom refinements) and gives us a properly typed result.
    return schema.parse(toolUse.input);
  }
}
