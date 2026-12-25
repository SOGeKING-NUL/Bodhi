/**
 * The Admit pack. Everything a screen needs comes from here.
 *
 * Classes from theme.css that screens may use directly:
 *   type      sheet-title, sheet-title-hi, heading, label, small, muted, typed (+ typed--pen), hand (+ hand--marker, hand--pen), link,
 *             struck (struck out by the examiner), marked (underlined by the examiner), barcode (decorative, aria-hidden), sr (screen readers only)
 *   surfaces  ruled (ruled lines under text), squared (squared paper, for rough work)
 * A Tailwind utility on any pack element wins over the pack's own style.
 */
import "./pack.css";

export { cx } from "./cx";

// paper
export { Sheet, type SheetProps } from "./Sheet";
export { SectionBar } from "./SectionBar";
export { Label } from "./Label";
export { Stamp, type StampProps } from "./Stamp";
export { Seal, type SealProps } from "./Seal";
export { Signature, type SignatureProps } from "./Signature";
export { Remark } from "./Remark";
export { Highlight } from "./Highlight";
export * from "./Icons";

// controls
export { Button, type ButtonProps } from "./Button";
export { Field, type FieldProps } from "./Field";
export { Combobox } from "./Combobox";
export { Textarea, type TextareaProps } from "./Textarea";
export { CombField, type CombFieldProps } from "./CombField";
export { Attach, type AttachProps } from "./Attach";
export { Bubbles, Bubble, type BubblesProps, type BubbleProps } from "./Bubbles";
export { StrikeToggle, type StrikeToggleProps } from "./StrikeToggle";
export { Switch, type SwitchProps } from "./Switch";
export { Tabs, Tabs as Segmented, type TabsProps } from "./Tabs";
export { Menu, type MenuProps, type MenuItem } from "./Menu";
export { Tooltip } from "./Tooltip";
export { Dialog, type DialogProps } from "./Dialog";
export { Toast, type ToastProps } from "./Toast";
export { Leaders, Leaders as Skeleton, type LeadersProps } from "./Leaders";
export { Progress, useFakeProgress, type ProgressProps } from "./Progress";
export { HoldToStamp, type HoldToStampProps } from "./HoldToStamp";

// voice
export { Squiggle, type SquiggleProps } from "./Squiggle";
export { SpeakerLine, type SpeakerLineProps, type SpeakerState } from "./SpeakerLine";
export { TypedCaption, type TypedCaptionProps } from "./TypedCaption";
export { Clock } from "./Clock";
export { HoldStamp, type HoldStampProps } from "./HoldStamp";
export { PhotoBox, type PhotoBoxProps } from "./PhotoBox";

// data
export { Ledger, LedgerRow, type LedgerRowProps } from "./Ledger";
export { Marks, type MarksProps } from "./Marks";
export { CriteriaTable, type Criterion } from "./CriteriaTable";
export { PaceRuler } from "./PaceRuler";
export { Tally } from "./Tally";

// frame and lab
export { AppShell, type AppShellProps } from "./AppShell";
export { LabStates, useLabState } from "./LabStates";
export { setLabName, useLabName } from "./labName";

// house patterns that live only in the kit (3 is also the landing's stub)
export { Magnetic, type MagneticProps } from "./Magnetic";
export { SearchExpand, type SearchExpandProps } from "./SearchExpand";
export { TiltSlider, type TiltSliderProps } from "./TiltSlider";
export { StarMark } from "./StarMark";
