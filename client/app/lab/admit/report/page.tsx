import { INTERVIEW_REPORT, INTERVIEW_REPORT_DATE } from "../_data";
import { Evaluation } from "./_Evaluation";

export default function InterviewReport() {
  return <Evaluation report={INTERVIEW_REPORT} date={INTERVIEW_REPORT_DATE} />;
}
