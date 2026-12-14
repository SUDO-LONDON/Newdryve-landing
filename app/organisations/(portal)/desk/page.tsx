import { redirect } from "next/navigation";

/** The desk is now Students (ADR-109). */
export default function DeskPage() {
  redirect("/organisations/students");
}
