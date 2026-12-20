export const AUCTION_MAKES = [
  "BMW",
  "MERCEDES-BENZ",
] as const;

export const AUCTION_MAKE_LABELS: Record<string, string> = {
  BMW: "BMW",
  "MERCEDES-BENZ": "Mercedes-Benz",
};

export const AUCTION_MODELS: Record<string, string[]> = {
  BMW: [
    "1 Series", "2 Series", "3 Series", "4 Series",
    "5 Series", "6 Series", "7 Series", "8 Series",
    "i3", "i4", "i5", "i7", "i8", "iX",
    "M2", "M3", "M4", "M5", "M6", "M8",
    "X1", "X2", "X3", "X4", "X5", "X6", "X7",
    "XM", "Z3", "Z4", "Classic BMW",
  ],

  "MERCEDES-BENZ": [
    "A-Class", "B-Class", "C-Class", "E-Class",
    "S-Class", "CLA", "CLE", "CLS",
    "GLA", "GLB", "GLC", "GLE", "GLS",
    "G-Class", "GL", "GLK", "ML",
    "AMG GT", "SL", "SLC", "SLK",
    "CL", "CLK", "R-Class",
    "EQA", "EQB", "EQC", "EQE", "EQS",
    "SLS AMG", "Maybach",
  ],
};

export function isAuctionMake(make: string): boolean {
  return AUCTION_MAKES.some(value => value === make);
}
