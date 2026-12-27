import { LevelDots } from "@/components/cabin/ui";
import { useLevel } from "./useLevel";

/** Your voice, as five dots. */
export const Hearing = ({ read, on = true }: { read: () => number; on?: boolean }) => <LevelDots level={useLevel(read, on)} />;
