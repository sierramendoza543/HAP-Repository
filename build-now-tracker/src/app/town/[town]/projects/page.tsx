import { NotReady, PageHead } from "@/components/ui";

export default async function Page({ params }: { params: Promise<{ town: string }> }) {
  const { town } = await params;
  return (
    <>
      <PageHead crumbs={[["Portfolio", "/"], [town, `/town/${town}`], ["projects"]]} title="projects" />
      <NotReady what="This page" checkpoint="a later checkpoint" />
    </>
  );
}
