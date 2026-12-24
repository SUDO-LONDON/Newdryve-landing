/**
 * A simplified coastline of Norfolk and north Suffolk, for the map on
 * /test-centres. It runs clockwise: from the south shore of the Wash, round
 * Hunstanton, along the north coast, then down the east coast to Aldeburgh.
 *
 * Where the points come from: the named towns and villages are Ordnance
 * Survey Open Names positions (looked up through postcodes.io on 24 December
 * 2026), moved to the shore where the village sits behind a beach or a marsh.
 * The points with no town (the Wash's marsh shore, Scolt Head, Covehithe) are
 * placed by hand between their neighbours.
 *
 * It is an outline for an illustration. Do not use it to measure anything:
 * distances on the page are worked out from the test centres' own postcodes
 * in driving-test-centres.ts.
 */

/** [latitude, longitude] */
export type CoastPoint = readonly [number, number];

export const norfolkCoast: readonly CoastPoint[] = [
  // The Wash, south shore (marsh, no towns on it)
  [52.88, 0.08],
  [52.853, 0.18], // sea bank by Gedney Drove End
  [52.825, 0.225], // River Nene outfall
  [52.815, 0.3],
  [52.805, 0.36], // Great Ouse outfall, north of King's Lynn
  // The Wash, east shore
  [52.835, 0.42],
  [52.878, 0.448], // Snettisham beach
  [52.908, 0.468], // Heacham beach
  [52.94, 0.484], // Hunstanton
  [52.972, 0.52], // Holme next the Sea
  // North coast
  [52.978, 0.637], // Brancaster beach
  [52.985, 0.74], // Scolt Head
  [52.975, 0.852], // Wells beach
  [52.972, 0.94],
  [52.978, 0.99], // Blakeney Point
  [52.965, 1.045], // Cley beach
  [52.95, 1.14], // Weybourne
  [52.947, 1.211], // Sheringham
  [52.934, 1.3], // Cromer
  [52.92, 1.345], // Overstrand
  [52.88, 1.438], // Mundesley
  [52.857, 1.482], // Bacton
  [52.826, 1.538], // Happisburgh
  [52.792, 1.607], // Sea Palling
  // East coast
  [52.72, 1.7], // Winterton-on-Sea
  [52.697, 1.712], // Hemsby beach
  [52.648, 1.738], // Caister-on-Sea
  [52.608, 1.74], // Great Yarmouth
  [52.571, 1.738], // Gorleston-on-Sea
  [52.539, 1.738], // Hopton on Sea
  [52.516, 1.752], // Corton
  [52.48, 1.763], // Lowestoft Ness
  [52.422, 1.73], // Kessingland beach
  [52.375, 1.712], // Covehithe
  [52.326, 1.686], // Southwold
  [52.312, 1.668], // Walberswick
  [52.275, 1.634], // Dunwich
  [52.207, 1.626], // Sizewell
  [52.179, 1.618], // Thorpeness
  [52.152, 1.606], // Aldeburgh
  [52.1, 1.59],
];
