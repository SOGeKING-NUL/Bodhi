/** The sheets of the kit, in order. The contents on the cover, the index and each sheet's own bar are set from this. */
export const SHEETS = [
  { id: "colour", hi: "रंग", title: "Colour", holds: "One ink, one highlighter, two lights" },
  { id: "type", hi: "अक्षर", title: "Type", holds: "Four hands on one page, three languages" },
  { id: "paper", hi: "काग़ज़", title: "Paper", holds: "Sheets, slips and what holds them together" },
  { id: "panel", hi: "पैनल", title: "The panel", holds: "Seals, signatures and pen marks" },
  { id: "press", hi: "बटन", title: "Press", holds: "Four buttons, three sizes, every state" },
  { id: "fill", hi: "प्रपत्र", title: "Fill in", holds: "Ruled lines, comb boxes, the resume clip" },
  { id: "choose", hi: "विकल्प", title: "Choose", holds: "Circles, strike-outs, switches, tabs" },
  { id: "open", hi: "पर्चियाँ", title: "Open", holds: "Menu, tooltip, dialog, notice, search" },
  { id: "speak", hi: "आवाज़", title: "Speak", holds: "Who is talking, what they said, the hold key" },
  { id: "marks", hi: "अंक", title: "Be marked", holds: "Marks, grade stamps, remarks, the register" },
  { id: "patterns", hi: "दस तरीक़े", title: "Ten patterns", holds: "The house motions, each one working" },
  { id: "together", hi: "एक साथ", title: "Together", holds: "A form handed in, a question answered" },
] as const;

export type SheetId = (typeof SHEETS)[number]["id"];
