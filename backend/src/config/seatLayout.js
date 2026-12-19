export const ROW_DEFS = [
  { id: "A", sections: [31] },
  ...["B","C","D","E","F","G","H","I"].map((id) => ({ id, sections: [9, 10, 9] })),
  { id: "J", sections: [10] },
  ...["K","L","M","N","O","P","Q","R","S","T"].map((id) => ({ id, sections: [9, 10, 9] })),
  { id: "U", sections: [7, 10, 7] },
  ...["V","W","X","Y","Z"].map((id) => ({ id, sections: [9, 10, 9] })),
  ...["WW","XX","YY","ZZ"].map((id) => ({ id, sections: [9, 10, 9] })),
];

export function getAllSeatIds() {
  const ids = [];
  for (const row of ROW_DEFS) {
    const total = row.sections.reduce((a, b) => a + b, 0);
    for (let i = 1; i <= total; i++) ids.push(row.id + i);
  }
  return ids;
}

export const ALL_SEAT_IDS = getAllSeatIds();
export const VALID_SEAT_SET = new Set(ALL_SEAT_IDS);
export const TOTAL_SEATS = ALL_SEAT_IDS.length;   // 821

export function sortSeatIds(ids) {
  return [...new Set(ids)].sort((a, b) => {
    const ra = a.match(/^([A-Z]+)(\d+)$/);
    const rb = b.match(/^([A-Z]+)(\d+)$/);
    if (ra[1] !== rb[1]) return ra[1].localeCompare(rb[1]);
    return parseInt(ra[2]) - parseInt(rb[2]);
  });
}