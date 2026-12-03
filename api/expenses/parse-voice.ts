import type { IncomingMessage, ServerResponse } from "node:http";
import { handleApiRequest } from "../../server/api";
import { isPayloadTooLarge, nodeToRequest, sendResponse, applySecurityHeaders } from "../../server/http";

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    await sendResponse(res, await handleApiRequest(await nodeToRequest(req)));
  } catch (error) {
    if (isPayloadTooLarge(error)) {
      res.statusCode = 413;
      applySecurityHeaders(res);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "التسجيل كبير أوي (الحد 4 ميجا)." }));
      return;
    }

    res.statusCode = 500;
    applySecurityHeaders(res);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(
      JSON.stringify({
        error: error instanceof Error ? error.message : "تعذر تحليل التسجيل.",
      }),
    );
  }
}
