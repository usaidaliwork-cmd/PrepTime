"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { books } from "@/lib/books";

/** Adds one to a book's download count. Public: needs no account and stores nothing about the visitor. */
export async function countBookDownloadAction(id: unknown): Promise<void> {
  const book = books.find((b) => b.id === id);
  if (!book) return;
  try {
    const { error } = await createSupabaseAdminClient().rpc("count_book_download", { p_book: book.id });
    if (error) throw error;
  } catch (e) {
    // a missed count must never get in the way of the download
    console.error("could not count a book download", (e as Error).message);
  }
}
