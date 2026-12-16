/* The venue photos on extonsports.com/epl (/tcl until 2026-12-15), 2026-12-11.

   Aniket, 11 Dec: "attaching some pictures. See if you can do a collage of these and put it up
   extonsports.com/tcl page as the venue pics." Eight phone photos of the cricket lanes (his
   17.jpg-24.jpg; no people in any of them), re-encoded into public/epl/venue/ as two JPEGs
   each: -lg (long edge 1440, for the lightbox) and -sm (long edge 800, for the mosaic tiles).
   1440, not 1600: the netting and the turf grain are all fine detail, and at 1600 they only
   fitted ~250 KB below quality 60. Every -lg is under 250,000 bytes and every -sm under
   110,000; sRGB, no metadata (lib/epl-venue.test.mjs checks all of it).
   They moved here from public/tcl/venue/ with the page, 2026-12-15 (each tile is a link, and
   Aniket wants the page's links at the page's address, 11 Dec); next.config.ts sends the old
   addresses on.

   No imports, so node:test reads this file directly.

   THE MOSAIC (VenueGallery.tsx, venue.module.css). The grid's unit cell is 4:3, so a
   landscape photo fills 1x1 (or 2x2, the lead) exactly, and a portrait one fills 1 column by
   2 rows, which is a little narrower than 3:4: the photo is scaled to the cell's height and
   about 13% of its WIDTH is trimmed off the sides. No cell is ever wider for its height than
   its photo (the 2x2 is a hair narrower than 4:3, for the gap), so `focus` (object-position)
   only has a horizontal choice to make, and its vertical value is always 50%. Placement is
   [column, column span, row, row span], 1-based: `phone` on a 2-column grid of 8 rows,
   `wide` (768 px up) on 4x4. The order here is the reading order on both (and the
   lightbox's order):

       wide              phone
       A A B C           A A
       A A B C           A A
       D F G H           B C
       E F G H           B C
                         D F
                         E F
                         G H
                         G H

   A, the lead, is the establishing shot: the three lanes side by side from the badminton
   floor. */

export type Placement = readonly [col: number, colSpan: number, row: number, rowSpan: number];

export type VenuePhoto = {
  id: string;
  /** The short line under the photo in the lightbox. */
  caption: string;
  /** What the photo shows, for screen readers and when it fails to load. */
  alt: string;
  lg: { src: string; w: number; h: number };
  sm: { src: string; w: number; h: number };
  /** object-position for the tile's cover crop. Only the horizontal value matters (the sides
   *  are what is trimmed); the vertical one is always 50%. */
  focus: string;
  phone: Placement;
  wide: Placement;
};

const L = (name: string) => ({
  lg: { src: `/epl/venue/${name}-lg.jpg`, w: 1440, h: 1080 },
  sm: { src: `/epl/venue/${name}-sm.jpg`, w: 800, h: 600 },
});
const P = (name: string) => ({
  lg: { src: `/epl/venue/${name}-lg.jpg`, w: 1080, h: 1440 },
  sm: { src: `/epl/venue/${name}-sm.jpg`, w: 600, h: 800 },
});

export const VENUE_PHOTOS: readonly VenuePhoto[] = [
  {
    // 23.jpg
    id: "lanes-overview",
    caption: "The three lanes, from the badminton floor",
    alt: "The indoor cricket lanes seen from the badminton floor: three netted lanes side by side on green turf, cricket academy banners on the nets, an orange padded barrier in front and the glass squash courts on the right.",
    ...L("venue-lanes-overview"),
    focus: "50% 50%",
    phone: [1, 2, 1, 2],
    wide: [1, 2, 1, 2],
  },
  {
    // 18.jpg
    id: "lane-to-reception",
    caption: "Down a lane toward reception",
    alt: "Looking down a lane toward the reception end of the building, its orange walls and TVs at the far end, with green turf underfoot and the next lane's netting to the right.",
    ...P("venue-lane-to-reception"),
    focus: "30% 50%", // keep the reception end, at the left
    phone: [1, 1, 3, 2],
    wide: [3, 1, 1, 2],
  },
  {
    // 21.jpg
    id: "overhead-nets",
    caption: "Netting overhead",
    alt: "Looking up from inside a lane: netting overhead and along the sides, the steel roof beams and lights above it, and the reception area's orange walls and TVs beyond.",
    ...P("venue-overhead-nets"),
    focus: "35% 50%", // keep reception, low on the left
    phone: [2, 1, 3, 2],
    wide: [4, 1, 1, 2],
  },
  {
    // 24.jpg
    id: "lanes-side",
    caption: "Along the outside of the lanes",
    alt: "Along the outside of the lanes: green turf behind full-height black netting, a cricket academy banner hung on the net, and the edge of a glass squash court on the right.",
    ...L("venue-lanes-side"),
    focus: "50% 50%",
    phone: [1, 1, 5, 1],
    wide: [1, 1, 3, 1],
  },
  {
    // 17.jpg
    id: "lane-length",
    caption: "The length of a lane",
    alt: "Looking down the length of one netted lane: a green turf runway with full-height black netting on both sides and overhead, under the hall's steel roof beams and lights.",
    ...L("venue-lane-length"),
    focus: "50% 50%",
    phone: [1, 1, 6, 1],
    wide: [1, 1, 4, 1],
  },
  {
    // 20.jpg
    id: "lane-backstop",
    caption: "The far end of a lane",
    alt: "Inside a lane, looking toward the far end: green turf, netting down the side, and brown backstop curtains at the end.",
    ...P("venue-lane-backstop"),
    focus: "60% 50%", // keep both backstop curtains, toward the right
    phone: [2, 1, 5, 2],
    wide: [2, 1, 3, 2],
  },
  {
    // 22.jpg
    id: "nets-and-courts",
    caption: "Squash and badminton beyond the nets",
    alt: "Netting along a lane, with a squash court's white walls and orange lines and the badminton courts beyond it, under the roof beams and a ceiling fan.",
    ...P("venue-nets-and-courts"),
    focus: "70% 50%", // keep the badminton nets, at the right
    phone: [1, 1, 7, 2],
    wide: [3, 1, 3, 2],
  },
  {
    // 19.jpg
    id: "turf-close",
    caption: "The turf",
    alt: "Close on the green turf of a lane, with the foot of the netting lying along it on the right.",
    ...P("venue-turf-close"),
    focus: "50% 50%",
    phone: [2, 1, 7, 2],
    wide: [4, 1, 3, 2],
  },
];

/** The mosaic's grids: columns x rows of 4:3 cells. */
export const VENUE_GRID = { phone: { cols: 2, rows: 8 }, wide: { cols: 4, rows: 4 } } as const;

/** "1 / span 2": a Placement's column or row as CSS grid-column / grid-row. */
export function gridLine(start: number, span: number): string {
  return span > 1 ? `${start} / span ${span}` : String(start);
}
