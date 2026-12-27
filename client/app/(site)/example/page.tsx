"use client"; // not for the browser's sake: React forgets a tree level when the content of a server page is late, and every useId below then differs from the server's

import { INTERVIEW_REPORT, INTERVIEW_REPORT_DATE } from "@/components/cabin/data";
import { ButtonLink } from "@/components/cabin/ui";
import { Frame } from "@/components/Frame";
import { ReportView } from "@/components/report/ReportView";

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
