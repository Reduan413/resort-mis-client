// Starter content. When the server starts with an EMPTY database,
// contentService.seedDatabase() copies this in. After that, staff edit everything from /admin.
//
// Photos are Unsplash photo ids (or a "/path" in the website's /public folder, or a full URL).

export const DEFAULT_CONTENT = {
  site: {
    resortName: "Nila Coral Resort",
    heroEyebrow: "Narikel Jinjira · Bay of Bengal",
    heroTitle: "Where Bangladesh meets the",
    heroAccent: "coral sea.",
    heroSubtitle:
      "Sea-facing rooms, barefoot cottages and slow sunsets on the country's only coral island. Twelve rooms. One shoreline. No rush.",
    heroPhoto: "photo-1585501296541-c2af5630245f",
    heroCaption: "Fishing boat off Saint Martin's Island",
    aboutText:
      "Nila means blue in Bangla. We built our cottages from local timber and bamboo, set them behind the dunes, and keep the beach dark at night so sea turtles can nest. You get the island as it should feel: quiet mornings, salt air, and fish caught that day.",
    checkInTime: "2 PM",
    checkOutTime: "12 PM",
    phone: "+880 1XXX-XXXXXX",
    email: "reservations@nilacoral.example",
    address: "West Beach, Saint Martin's Island, Teknaf, Cox's Bazar, Bangladesh",
  },

  pricing: {
    weekendPct: 20, // Fri & Sat cost 20% more
    peakPct: 30, // peak dates cost 30% more
    peakStart: "12-20", // MM-DD
    peakEnd: "01-05",
    depositPct: 30, // advance paid online
    seasonStartMonth: 11, // open November...
    seasonEndMonth: 3, // ...to March
  },

  rooms: [
    {
      id: "standard",
      name: "Sea Breeze Standard",
      tagline: "Simple, airy, a minute from the sand",
      description: "Bamboo-panelled garden rooms with cross-ventilation, a hammock porch and the sound of waves through the palms.",
      basePrice: 5500,
      capacity: 2,
      size: "24 m²",
      view: "Garden & palms",
      amenities: ["Queen bed", "Hammock porch", "Solar hot water", "Breakfast"],
      roomNumbers: ["101", "102", "103", "104"],
      photo: "photo-1759769191285-911604a5923a",
      photo2: "photo-1608922962250-66b89f5deb06",
    },
    {
      id: "deluxe",
      name: "Deluxe Ocean View",
      tagline: "Wake up to the Bay of Bengal",
      description: "First-floor rooms with a full-width balcony facing west — the best seats on the island for sunset.",
      basePrice: 8500,
      capacity: 3,
      size: "32 m²",
      view: "Sea-facing balcony",
      amenities: ["King bed + daybed", "Private balcony", "AC", "Breakfast"],
      roomNumbers: ["201", "202", "203", "204"],
      photo: "photo-1759299983523-d883f6ecf097",
      photo2: "photo-1743212443391-c1c16188fc7a",
    },
    {
      id: "cottage",
      name: "Barefoot Beach Cottage",
      tagline: "Your own patch of shoreline",
      description: "Free-standing timber cottages behind the dunes, with an outdoor rain shower and a veranda that opens onto the beach.",
      basePrice: 11000,
      capacity: 4,
      size: "45 m²",
      view: "Direct beach access",
      amenities: ["King + twin loft", "Outdoor shower", "Beach veranda", "Breakfast"],
      roomNumbers: ["C1", "C2"],
      photo: "photo-1605538032432-a9f0c8d9baac",
      photo2: "photo-1774815172431-4839cfceac00",
    },
    {
      id: "suite",
      name: "Coral Suite",
      tagline: "Space, privacy and a rooftop for stars",
      description: "Two-bedroom suites with a living room, private rooftop deck and telescope for clear winter nights. Ideal for families.",
      basePrice: 14000,
      capacity: 6,
      size: "70 m²",
      view: "Panoramic sea & sky",
      amenities: ["2 bedrooms", "Rooftop deck", "Telescope", "Breakfast"],
      roomNumbers: ["S1", "S2"],
      photo: "photo-1609602126247-4ab7188b4aa1",
      photo2: "photo-1612301988752-5a5b19021f45",
    },
  ],

  experiences: [
    { title: "Reef snorkelling", text: "Guided low-tide walks and snorkel trips over the coral flats on the west shore.", tag: "Half day · ৳1,200", photo: "photo-1682687981630-cefe9cd73072" },
    { title: "Chhera Dwip trip", text: "Boat or cycle to the tiny southern islet at low tide. Pack water, leave nothing behind.", tag: "3 hours · ৳900", photo: "photo-1684689799775-e77a87667188" },
    { title: "Sunset seafood BBQ", text: "The day's catch — coral fish, lobster, crab — grilled on the sand under the palms.", tag: "Evenings · ৳1,800", photo: "photo-1714500836728-06943a13755d" },
    { title: "Island cycling", text: "Loop the island in a morning: villages, coconut groves and the quiet north beach.", tag: "Free for guests", photo: "photo-1782126708794-0336af70727b" },
    { title: "Stargazing nights", text: "No city glow for miles. Blankets, a telescope and a guide to the winter sky.", tag: "Clear nights · ৳500", photo: "photo-1685027140987-b64d6968450b" },
    { title: "Dawn with fishermen", text: "Head out on a wooden trawler with local fishermen and watch the island wake up.", tag: "Early morning · ৳1,500", photo: "photo-1559036211-aac71e257f9c" },
  ],

  faqs: [
    { q: "What are check-in and check-out times?", a: "Check-in is from 2:00 PM and check-out is by 12:00 PM. If your ship arrives early, we'll store your bags and serve a welcome drink." },
    { q: "How do I pay?", a: "Pay at the resort (your booking stays Pending until we call to confirm), or pay a 30% advance by bKash, Nagad or card to confirm instantly." },
    { q: "What is the cancellation policy?", a: "Free cancellation up to 48 hours before check-in. Later cancellations and no-shows forfeit the advance. If ships are cancelled for weather, we move your dates free of charge." },
    {
      q: "Are you open all year?",
      a: "No. We open for the tourist season (usually November to March), when tourist ships run. In recent seasons the government has also limited daily visitor numbers and asked tourists to register for a travel pass, so we confirm the current rules with every booking.",
    },
    { q: "Is breakfast included?", a: "Yes, every room includes breakfast. Lunch and dinner are served at our beach kitchen." },
  ],
};
