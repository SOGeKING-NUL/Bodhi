/* The Cabin pack. Screens import from here and nowhere else in this folder.
   Type and layout classes (.c-display, .c-title, .c-panel, .c-stage, .c-col ...) are listed at the top of ../theme/theme.css. */

// frame
export { Wordmark } from "./Wordmark";

// actions
export { Button, ButtonLink, FILL_MS, type ButtonKind, type ButtonProps, type ButtonSize } from "./Button";
export { HoldConfirm, type HoldConfirmProps } from "./HoldConfirm"; // pattern 2
export { Magnetic } from "./Magnetic"; // pattern 3
export { Menu, type MenuItem, type MenuProps } from "./Menu"; // pattern 7
export { Dialog, type DialogProps } from "./Dialog";
export { toast, Toaster } from "./Toast";

// forms
export { Combobox, Field, TextArea, TextField } from "./Field";
export { FileDrop, type FileDropProps } from "./FileDrop";
export { Segmented, type SegmentedProps } from "./Segmented"; // pattern 4
export { Toggle, type ToggleProps } from "./Toggle"; // pattern 1
export { Shelf, type ShelfProps } from "./Shelf";

// making room: what opens, closes or arrives slides the rest along
export { Glide, makeRoom } from "./Glide";

// waiting, failing, nothing yet
export { Skeleton, SkeletonBar, type SkeletonProps } from "./Skeleton"; // pattern 5
export { Progress } from "./Progress";
export { ErrorNote } from "./ErrorNote";
export { EmptyState } from "./EmptyState";

// people and voice
export { INTERVIEWERS, PEERS, PEOPLE, type InterviewerId, type PegId, type PegState } from "./people";
export { PAINT, SET, setOf } from "./paint"; // the drawn colours, for the 3D scene too
export { Peg, PegArt, type PegProps } from "./Peg";
export { PicturesReady, useNear } from "./Near";
export { Nameplate } from "./Nameplate";
export { Caption, type CaptionProps } from "./Caption";
export { LevelDots } from "./LevelDots";
export { clock, Timer } from "./Timer";
export { HoldKey, type HoldKeyProps } from "./HoldKey";
export { DeskLamp } from "./DeskLamp";
export { CodeEditor, type CodeEditorProps } from "./CodeEditor";

// scenes
export { DeskScene, type DeskSceneProps } from "./DeskScene";
export { TableScene, type TableSceneProps, type TableSpeaker } from "./TableScene";
