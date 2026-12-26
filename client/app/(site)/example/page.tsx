import type { Metadata } from "next";
import { INTERVIEW_REPORT, INTERVIEW_REPORT_DATE } from "@/app/lab/cabin/_data";
import { ButtonLink } from "@/app/lab/cabin/_ui";
import { Frame } from "@/components/Frame";
import { ReportView } from "@/components/report/ReportView";

export const metadata: Metadata = { title: "A specimen report" };

/** The whole of the specimen that lies on the landing page, for anyone who has not signed in. */
export default function Example() {
  return (
    <Frame>
      <ReportView report={INTERVIEW_REPORT} date={INTERVIEW_REPORT_DATE} aside="Specimen">
        <ButtonLink href="/home" wide>Start practising</ButtonLink>
        <p className="c-small c-muted">A made-up candidate, to show what a report looks like. Yours follows what you say.</p>
      </ReportView>
    </Frame>
  );
}
