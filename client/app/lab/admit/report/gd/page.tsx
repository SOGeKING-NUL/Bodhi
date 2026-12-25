import { GD_REPORT, GD_REPORT_DATE } from "../../_data";
import { Evaluation } from "../_Evaluation";

export default function DiscussionReport() {
  return <Evaluation report={GD_REPORT} date={GD_REPORT_DATE} />;
}
