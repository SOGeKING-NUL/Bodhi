import { CODE } from "../_data";
import { Label, Sheet } from "../_ui";
import { KitSheet } from "./parts";

export function Paper() {
  return (
    <KitSheet id="paper" desk>
      <div className="kit-tray">
        <div data-span>
          <Sheet perforated="bottom" className="kit-pad"><Label hi="प्रवेश पत्र">Sheet, perforated below</Label><p className="mt-2">Sheets lie straight. The stub under this one tears off along the line.</p></Sheet>
          <Sheet perforated="top" className="kit-pad"><p className="typed">ADMIT ONE · <span lang="hi">प्रवेश</span></p></Sheet>
        </div>
        <Sheet punched size="narrow"><Label hi="पंजी">Punched</Label><p className="mt-2">Two holes at the left edge. For registers and lists that are filed.</p></Sheet>
        <Sheet size="narrow" clipped>
          <Label className="pl-10">Clipped, with a slip stapled on</Label>
          <Sheet tone="copy" size="slip" stapled tilt={-1.2} className="mt-5"><Label>A stronger answer</Label><p className="small mt-1">Because two customers could order the last item at the same moment.</p></Sheet>
        </Sheet>
        <Sheet tone="slip-paper" size="narrow" pinned tilt={0.8}><Label hi="सूचना">Notice, pinned</Label><p className="mt-2">The interviewers are AI, and so are their voices.</p></Sheet>
        <Sheet size="narrow"><Label>Ruled, for answers</Label><p className="typed ruled mt-2">Last summer I built the orders API for a logistics startup.</p></Sheet>
        <Sheet className="kit-pad" data-span><Label hi="कच्चा कार्य">Squared, for rough work</Label><pre className="typed squared kit-code mt-3">{CODE.split("\n").slice(0, 5).join("\n")}</pre></Sheet>
      </div>
    </KitSheet>
  );
}
