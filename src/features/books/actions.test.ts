import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => ({ rpc }) }));

const { countBookDownloadAction } = await import("./actions");

describe("counting book downloads", () => {
  beforeEach(() => rpc.mockReset());

  it("counts a known book", async () => {
    rpc.mockResolvedValue({ error: null });
    await countBookDownloadAction("practice-mcqs");
    expect(rpc).toHaveBeenCalledWith("count_book_download", { p_book: "practice-mcqs" });
  });

  it("ignores anything else", async () => {
    for (const x of ["other", "", null, 1, {}]) await countBookDownloadAction(x);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("never throws when the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ error: new Error("down") });
    await expect(countBookDownloadAction("worked-solutions")).resolves.toBeUndefined();
  });
});
