import { describe, expect, it, vi } from "vitest";
import { uploadTransactionReceipt } from "@/lib/attachments/receipt-service";

function makeFile(type: string, size: number) {
  const blob = new Blob([new Uint8Array(size)], { type });
  return new File([blob], type.includes("pdf") ? "receipt.pdf" : "receipt.jpg", { type });
}

describe("uploadTransactionReceipt", () => {
  it("rejects unsupported mime types", async () => {
    await expect(
      uploadTransactionReceipt({} as never, "u1", "t1", makeFile("text/plain", 10)),
    ).rejects.toThrow("expenses.errReceiptType");
  });

  it("rejects oversized files", async () => {
    await expect(
      uploadTransactionReceipt(
        {} as never,
        "u1",
        "t1",
        makeFile("image/jpeg", 5 * 1024 * 1024 + 1),
      ),
    ).rejects.toThrow("expenses.errReceiptTooLarge");
  });

  it("uploads and inserts when valid", async () => {
    const upload = vi.fn().mockResolvedValue({ error: null });
    const insert = vi.fn().mockResolvedValue({ error: null });
    const createSignedUrl = vi.fn().mockResolvedValue({ data: { signedUrl: "https://x" } });
    const supabase = {
      storage: {
        from: () => ({ upload, createSignedUrl }),
      },
      from: () => ({ insert }),
    };

    const url = await uploadTransactionReceipt(
      supabase as never,
      "u1",
      "t1",
      makeFile("image/jpeg", 12),
    );

    expect(upload).toHaveBeenCalled();
    expect(insert).toHaveBeenCalled();
    expect(url).toBe("https://x");
  });
});
