import { getCurrentUser } from "@/features/auth/session";
import { TabLinks } from "./TabLinks";

/** The bar at the bottom of the screen on phones, for logged-in students. The exam screen covers it. */
export async function TabBar() {
  return (await getCurrentUser()) ? <TabLinks /> : null;
}
