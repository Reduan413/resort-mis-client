// Photo library. Ids are Unsplash photos (free Unsplash License).
// The "stMartin*" shots are real photos of Saint Martin's Island; the room and
// experience shots are stand-ins until the resort's own photography is ready.

export const PHOTOS = {
  // Saint Martin's Island
  hero: { id: "photo-1585501296541-c2af5630245f", alt: "Traditional wooden fishing boat on turquoise water off Saint Martin's Island" },
  stMartinBeach: { id: "photo-1714026983557-0432ec9f00e5", alt: "Quiet sandy beach lined with screw pine on Saint Martin's Island" },
  stMartinBoats: { id: "photo-1714026983620-18088b76bdb5", alt: "Colourful fishing boats pulled up on the beach at Saint Martin's" },
  stMartinAerial: { id: "photo-1684689799775-e77a87667188", alt: "Aerial view of boats and shallow coral water at Saint Martin's" },
  stMartinShip: { id: "photo-1627044157573-a3aec126af43", alt: "Tourist ship crossing from Teknaf to Saint Martin's Island" },
  stMartinHaze: { id: "photo-1649997686002-bc6e9323c590", alt: "A lone boat on a calm, hazy sea in the Bay of Bengal" },
  stMartinRedBoat: { id: "photo-1516911594441-ab64c0d553f0", alt: "Red and black boat resting on the seashore" },

  // Mood (generic tropical stand-ins)
  beachPalm: { id: "photo-1608922962250-66b89f5deb06", alt: "Palm tree on a white sand beach" },
  palmsReflect: { id: "photo-1670811456186-e73d0ace9454", alt: "Palm trees reflected in still water at sunset" },
  palmSunset: { id: "photo-1552272492-3053fbacbf4b", alt: "Coconut palm silhouetted against an orange sunset" },
  breakfast: { id: "photo-1743212443391-c1c16188fc7a", alt: "Breakfast served on a balcony among palm trees" },

  // Rooms
  roomStandard: { id: "photo-1759769191285-911604a5923a", alt: "Thatched-roof garden room among lush trees" },
  roomDeluxe: { id: "photo-1759299983523-d883f6ecf097", alt: "Two chairs on a private balcony overlooking the sea" },
  roomCottage: { id: "photo-1605538032432-a9f0c8d9baac", alt: "Timber beach cottage surrounded by palm trees" },
  roomSuite: { id: "photo-1609602126247-4ab7188b4aa1", alt: "Suite living area opening onto a sea-view terrace" },
  bedroom: { id: "photo-1612301988752-5a5b19021f45", alt: "Bright bedroom with timber ceiling and garden view" },
  bungalow: { id: "photo-1774815172431-4839cfceac00", alt: "Tropical bungalow surrounded by palms" },

  // Experiences
  snorkel: { id: "photo-1682687981630-cefe9cd73072", alt: "Snorkeller swimming over a coral reef" },
  bbq: { id: "photo-1714500836728-06943a13755d", alt: "Grill fired up on the beach" },
  bonfire: { id: "photo-1656174867617-e486cad201e0", alt: "Bonfire on the beach at dusk" },
  cycle: { id: "photo-1782126708794-0336af70727b", alt: "Cycling along a palm-lined path" },
  stars: { id: "photo-1685027140987-b64d6968450b", alt: "Milky Way over palm trees on a dark beach" },
  fisher: { id: "photo-1559036211-aac71e257f9c", alt: "Fishing trawler heading out at sunrise" },
} as const;

export type PhotoKey = keyof typeof PHOTOS;
