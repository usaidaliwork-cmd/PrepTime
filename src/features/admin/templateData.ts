import "server-only";
import { listProducts, listSubjects, listTopics } from "./queries";

/** Subjects with their topics and weights, for the template builder. */
export async function builderOptions() {
  const [subjects, topics, products] = await Promise.all([listSubjects(), listTopics(), listProducts()]);
  return {
    products,
    subjects: subjects
      .filter((s) => s.is_active)
      .map((s) => ({
        slug: s.slug,
        name: s.name,
        topics: topics.filter((t) => t.subject_id === s.id).map((t) => ({ name: t.name, weight: t.default_weight })),
      })),
  };
}
