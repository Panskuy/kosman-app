import { redirect } from "next/navigation";

// Pengunjung umum langsung melihat daftar kamar (Deliverable 3.2).
export default function Home() {
  redirect("/kamar");
}
