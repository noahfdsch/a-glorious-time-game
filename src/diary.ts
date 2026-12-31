// Remembers on this computer which journeys she has made, so that the evening
// at home is still there after closing the game.
const key = "a-glorious-time.reise";
export type Diary = { seen: number[]; watched: boolean };
export function read(): Diary {
  try {
    const d = JSON.parse(localStorage.getItem(key) ?? "null");
    return {
      seen: Array.isArray(d?.seen) ? d.seen : [],
      watched: d?.watched === true,
    };
  } catch {
    return { seen: [], watched: false };
  }
}
export function write(diary: Diary) {
  try {
    localStorage.setItem(key, JSON.stringify(diary));
  } catch {
    // Without storage the journeys last for this visit.
  }
}
