import type { IncomingMessage, ServerResponse } from "node:http";

type NodeRequest = IncomingMessage & {
  body?: unknown;
};

const DEFAULT_MAX_BODY_BYTES = 256 * 1024;
const VOICE_MAX_BODY_BYTES = 4 * 1024 * 1024;

const securityHeaders: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  // Allow microphone for in-app voice expense capture; camera/geo stay blocked.
  "Permissions-Policy": "camera=(), microphone=(self), geolocation=()",
};

export function applySecurityHeaders(res: ServerResponse) {
  for (const [key, value] of Object.entries(securityHeaders)) {
    if (!res.hasHeader(key)) {
      res.setHeader(key, value);
    }
  }
}

function maxBodyBytesForUrl(url: string | undefined) {
  const path = (url ?? "").split("?")[0] ?? "";
  if (path === "/api/expenses/parse-voice" || path === "/api/expenses/parse-image") {
    return VOICE_MAX_BODY_BYTES;
  }
  return DEFAULT_MAX_BODY_BYTES;
}

export async function nodeToRequest(req: NodeRequest) {
  const host = req.headers.host ?? "localhost";
  const url = new URL(req.url ?? "/", `http://${host}`);
  const method = req.method ?? "GET";
  const headers = new Headers();

  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) {
      continue;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => headers.append(key, item));
    } else {
      headers.set(key, value);
    }
  }

  const hasBody = method !== "GET" && method !== "HEAD";
  let body: BodyInit | undefined;

  if (hasBody) {
    const raw = await readBody(req, maxBodyBytesForUrl(req.url));

    if (raw.byteLength > 0) {
      body = new Uint8Array(raw);
    } else if (req.body !== undefined && req.body !== null) {
      body = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
    }
  }

  return new Request(url, { method, headers, body });
}

function readBody(req: IncomingMessage, maxBytes: number) {
  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;

    req.on("data", (chunk: Buffer) => {
      size += chunk.length;

      if (size > maxBytes) {
        req.destroy();
        reject(new Error("payload_too_large"));
        return;
      }

      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

export function isPayloadTooLarge(error: unknown) {
  return error instanceof Error && error.message === "payload_too_large";
}

export async function sendResponse(res: ServerResponse, response: Response) {
  res.statusCode = response.status;
  applySecurityHeaders(res);
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  const buffer = Buffer.from(await response.arrayBuffer());
  res.end(buffer);
}
