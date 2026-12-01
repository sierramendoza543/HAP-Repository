import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvents, getPolicy, getProjects } from "@/lib/data";
import { findings } from "@/lib/findings";
import { PHASES } from "@/lib/phases";
import { funnel, isFinalPlans, isFullProcess } from "@/lib/stats";
import { getTown } from "@/lib/towns";
import { NotReady, PageHead } from "@/components/ui";
import { FunnelBand } from "@/components/viz";
import { Num, Sentence } from "@/components/Num";

export default async function Pipeline({ params }: { params: Promise<{ town: string }> }) {
  const { town } = await params;
  const t = getTown(town);
  if (!t) notFound();
  if (!t.pipeline) {
    return (
      <>
        <PageHead crumbs={[["Portfolio", "/"], [t.name, `/town/${town}`], ["Pipeline"]]} title="Housing pipeline" />
        <NotReady what={`The ${t.name} pipeline`} checkpoint="after the Shelton pilot"/>
      </>
    );
  }
  const projects = getProjects(town);
  const events = getEvents(town);
  const stages = funnel(projects, events);
  const fs = findings(town, projects, events);
  const cohort = projects.filter(isFullProcess);
  const dates = cohort.map((p) => p.firstDate).filter(Boolean) as string[];
  const first = dates.sort()[0];
  const last = dates[dates.length - 1];
  const adu = projects.filter((p) => p.type === "ADU / in-law").length;
  const finals = projects.filter(isFinalPlans).length;
  return (
    <>
      <PageHead
        crumbs={[["Portfolio", "/"], [t.name, `/town/${town}`], ["Pipeline"]]}
        title="Housing pipeline"
        sub={
          <>
            {t.name} Planning &amp; Zoning Commission and Zoning Board of Appeals · <Num town={town} id="set:cohort=full">{cohort.length}</Num> housing applications on record, {first} to {last}
          </>
        }
      />
      <div className="stp">
        {PHASES.map((p) => (
          <Link key={p.id} href={`/town/${town}/phase/${p.id}`} title={p.status === "live" ? "Data collected" : p.status === "partial" ? "Partly collected" : "Not collected yet"} style={p.status === "planned" ? { opacity: 0.55 } : undefined}>
            {p.name}
          </Link>
        ))}
      </div>
      <p className="sm mut" style={{ marginTop: -8 }}>
        Faded phases have no data collected yet. Click a phase for what is known and what is missing.
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="ch">
          Where applications stop <span className="r">Hearing and decision data come from the boards’ minutes</span>
        </div>
        <div className="cb">
          <FunnelBand stages={stages} town={town} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="ch">What the data says</div>
        <div className="cb" style={{ padding: "4px 16px" }}>
          {fs.map((f, i) => (
            <div className="li" key={i}>
              <Sentence town={town} parts={f.parts} />
              <div className="sm" style={{ marginTop: 3 }}>
                {f.strength === "small-sample" && <span className="chip c-amber">small sample</span>}{" "}
                {f.href && <Link href={f.href}>See the {f.keys.length} projects</Link>}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="sm mut">
        Not counted above: <Num town={town} id="set:cohort=adu">{adu}</Num> accessory-unit (in-law / ADU) requests (approved at commission meetings without a hearing), <Num town={town} id="set:cohort=final">{finals}</Num> final-plan records (second approvals for buildings the commission had already approved) and{" "}
        <Num town={town} id="set:cohort=policy">{getPolicy(town).length}</Num> zoning text amendments (see the Rules phase). After the decision: Appeal has no data; Permit and Built show town-wide totals (state permits, parcel records), not individual applications.
      </p>
    </>
  );
}
