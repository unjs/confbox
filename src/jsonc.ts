import { storeFormat, stripBOM, type FormatOptions } from "./_format";
import stripJSONComments from "strip-json-comments";
import { stringifyJSON } from "./json";

// Source: https://github.com/microsoft/node-jsonc-parser

/**
 *
 * Converts a [JSONC](https://github.com/microsoft/node-jsonc-parser) string into an object.
 *
 * @NOTE On invalid input, the parser tries to be as fault tolerant as possible, but still return a result.
 *
 * @NOTE Comments and trailing commas are not preserved after parsing.
 *
 * @template T The type of the return value.
 * @param text The string to parse as JSONC.
 * @param options Parsing options.
 * @returns The JavaScript value converted from the JSONC string.
 */
export function parseJSONC<T = unknown>(text: string, options?: JSONCParseOptions): T {
  // JSONC allows trailing commas by default (as in node-jsonc-parser);
  // only an explicit `allowTrailingComma: false` rejects them.
  const allowTrailingComma = options?.allowTrailingComma ?? true;
  const withoutComments = stripJSONComments(stripBOM(text), {
    trailingCommas: false,
  });
  if (allowTrailingComma) {
    // strip-json-comments also drops a comma that directly follows an
    // opening bracket (e.g. `[,]` or `{,}`), which is not a trailing
    // comma and must stay invalid, so check before stripping those.
    assertNoLeadingComma(withoutComments);
  }
  const stripped = allowTrailingComma
    ? stripJSONComments(withoutComments, { trailingCommas: true })
    : withoutComments;
  const obj = JSON.parse(stripped);
  storeFormat(text, obj, options);
  return obj as T;
}

function assertNoLeadingComma(text: string): void {
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inString) {
      if (char === "\\") {
        i++;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
    } else if (char === "[" || char === "{") {
      let j = i + 1;
      while (j < text.length && /\s/.test(text[j]!)) {
        j++;
      }
      if (text[j] === ",") {
        throw new SyntaxError(`Unexpected token ',' in JSONC at position ${j}`);
      }
    }
  }
}

/**
 * Converts a JavaScript value to a [JSONC](https://github.com/microsoft/node-jsonc-parser) string.
 *
 * @NOTE Comments and trailing commas are not preserved in the output.
 *
 * @param value
 * @param options
 * @returns The JSON string converted from the JavaScript value.
 */
export function stringifyJSONC(value: any, options?: JSONCStringifyOptions): string {
  return stringifyJSON(value, options);
}

// --- Types ---

export interface JSONCParseOptions extends FormatOptions {
  allowTrailingComma?: boolean;
}

export interface JSONCStringifyOptions extends FormatOptions {}
