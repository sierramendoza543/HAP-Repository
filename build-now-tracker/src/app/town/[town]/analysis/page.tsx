import { redirect } from "next/navigation";

export default async function AnalysisIndex({ params }: { params: Promise<{ town: string }> }) {
  const { town } = await params;
  redirect(`/town/${town}/analysis/reasons`);
}
