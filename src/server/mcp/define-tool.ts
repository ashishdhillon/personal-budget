import type { CallToolResult, McpServer } from "@modelcontextprotocol/server";
import type { z } from "zod";

import { MAX_NAMED_KEYS } from "@/lib/firebase/unreadable-records";
import type { McpScope } from "@/server/mcp/scopes";
import { collectUnreadableRecords } from "@/server/unreadable-records-scope";

/**
 * The context every tool receives — a `uid` derived once from the verified
 * identity by `withUser`. Tools never see the raw token or any other user's id,
 * so it is structurally impossible for a tool to touch another user's data.
 */
export interface ToolContext {
  uid: string;
}

export interface ToolDefinition<Shape extends z.ZodRawShape> {
  name: string;
  title: string;
  description: string;
  inputSchema: z.ZodObject<Shape>;
  scopes: readonly McpScope[];
  handler: (
    context: ToolContext,
    args: z.infer<z.ZodObject<Shape>>,
  ) => Promise<unknown>;
}

function textResult(text: string, isError = false): CallToolResult {
  return { content: [{ type: "text", text }], isError };
}

/**
 * Adds a note naming the records the tool couldn't read, so a client doesn't
 * take a record it can't see for one that doesn't exist.
 */
function withUnreadableNote(
  result: CallToolResult,
  keys: ReadonlySet<string>,
): CallToolResult {
  if (keys.size === 0) return result;
  const named = [...keys].slice(0, MAX_NAMED_KEYS).join(", ");
  const text = `${String(keys.size)} stored record(s) exist but couldn't be read, so this result may be incomplete or use a default in their place: ${named}. Don't recreate them.`;
  return { ...result, content: [...result.content, { type: "text", text }] };
}

/**
 * Registers a tool on the MCP server, wrapping its handler with `withUser`:
 * the uid is read from the verified auth info and passed as the tool context.
 * The result is serialized as JSON text content, with a second text block when
 * some stored records couldn't be read.
 */
export function defineTool<Shape extends z.ZodRawShape>(
  def: ToolDefinition<Shape>,
): (server: McpServer) => void {
  return (server) => {
    server.registerTool(
      def.name,
      {
        title: def.title,
        description: def.description,
        inputSchema: def.inputSchema,
      },
      async (args, ctx) => {
        const uid = ctx.http?.authInfo?.extra?.["uid"];
        if (typeof uid !== "string") {
          return textResult(
            "Unauthenticated: no user identity on request",
            true,
          );
        }
        // Records the tool couldn't read are reported once, naming the user.
        // A failure is answered inside the scope, so it names them too: "not
        // found" may mean "couldn't be read".
        const { keys, result } = await collectUnreadableRecords(
          uid,
          async () => {
            try {
              const data = await def.handler({ uid }, args);
              return textResult(JSON.stringify(data ?? null, null, 2));
            } catch (error) {
              return textResult(
                error instanceof Error ? error.message : String(error),
                true,
              );
            }
          },
        );
        return withUnreadableNote(result, keys);
      },
    );
  };
}
