/* DUE DILIGENCE SEED: accessory-structure rules for the cities ShedPro's
 * leads actually come from (ranked from potentia-shed submissions, 12 Dec 2026).
 *
 * EVERY fact carries the URL it came from. A fact with unverified: true was
 * not confirmed on an official page and must read "unverified – confirm with
 * the building dept" in the UI. Never fill a number in from memory: leave it
 * null and say so in text. This file is only the starting point; once the
 * dd_jurisdictions table exists the worker reads the table first and falls
 * back to this list, so what the team learns on each job outranks the seed.
 */
export const DD_VERIFIED = "2026-12-12";
export const UNVERIFIED = "unverified – confirm with the building dept";

/* Applies to every Utah city unless the city says otherwise. */
export const UTAH_DEFAULTS = {
  state: "UT",
  permit: { text: "Utah cities generally exempt one-story detached accessory buildings of 200 sq ft or less from a building permit (IRC R105.2 as adopted in Utah). Zoning setbacks still apply.", unverified: true },
  snow: { text: "Site-specific 50-year ground snow load from the Utah Snow Load tool (Utah statewide IRC amendment R301.2(5)).", src: "https://utahsnowload.usu.edu/" },
  hoa: { text: "HOA/CC&R rules are separate from city code and are often stricter (size, siding, color, placement). Ask the homeowner for HOA approval before plans." },
};

export const DD_JURISDICTIONS = [
  {
    key: "ut-salt-lake-salt-lake-city", city: "Salt Lake City", county: "Salt Lake", state: "UT",
    aliases: ["SLC", "SALT LAKE", "SALT LAKE CITY"],
    dept: { name: "SLC Building Services / Planning Division", phone: "(801) 535-7700 (Planning)", url: "https://www.slc.gov/buildingservices/building-permits/faqs/" },
    permit: { text: "A building permit is often required; see Building Services. All zoning standards apply even without a permit.", exempt_max_sqft: null, src: "http://www.slcdocs.com/Planning/Guides/accessory-buildings-residential-zoning.pdf" },
    setbacks: { side_ft: 1, rear_ft: 1, house_ft: 4, text: "Rear and side: at least 1 ft from the lot line and behind the house. Corner: 20 ft from the public sidewalk. At least 4 ft from any part of the house (eaves included) and 10 ft from a house on an adjacent lot. Not allowed in the required front yard.", src: "http://www.slcdocs.com/Planning/Guides/accessory-buildings-residential-zoning.pdf" },
    height: { max_ft: 17, text: "FR, R-1, R-2, SR zones: 17 ft pitched roof / 12 ft flat. SR-1A: 14 ft / 9 ft. Yalecrest overlay: 15 ft / 12 ft. Measured from existing grade to the highest point.", src: "http://www.slcdocs.com/Planning/Guides/accessory-buildings-residential-zoning.pdf" },
    size: { text: "No more than 50% of the area between the rear of the house and the rear lot line. FR/R-1/R-2/SR: footprint up to 50% of the house footprint or 480 sq ft, whichever is more. SR-1A: 480 sq ft plus 120 sq ft for a second structure.", src: "http://www.slcdocs.com/Planning/Guides/accessory-buildings-residential-zoning.pdf" },
    engineering: { text: UNVERIFIED, unverified: true },
    utilities: { text: "Rocky Mountain Power approval is required when the structure is within 10 ft of a power source or under a power line.", src: "http://www.slcdocs.com/Planning/Guides/accessory-buildings-residential-zoning.pdf" },
    special: [{ text: "Local Historic District: a Certificate of Appropriateness is always required.", src: "http://www.slcdocs.com/Planning/Guides/accessory-buildings-residential-zoning.pdf" }],
  },
  {
    key: "ut-salt-lake-sandy", city: "Sandy", county: "Salt Lake", state: "UT", aliases: ["SANDY"],
    dept: { name: "Sandy City Building & Safety", url: "https://www.municode.com/webcontent/15564/Sandy_City_UT_Title_21.pdf" },
    permit: { text: "Under 200 sq ft: no building permit, but setbacks must be met (Sandy building-permits page, as quoted in search results).", exempt_max_sqft: 200, exempt_rule: "lt", unverified: true, src: "https://content.civicplus.com/api/assets/7ee22fda-3993-4ba5-af2f-235216570fda" },
    setbacks: { side_ft: null, rear_ft: null, house_ft: null, text: "Minimum setback distances are set in Title 21 (numbers " + UNVERIFIED + "). Eaves may encroach no more than 4 in into the setback. A building 3 ft or less from a property line needs concrete, asphalt or another approved surface between it and the line. Roof runoff may not go onto the neighbor's lot.", src: "https://www.municode.com/webcontent/15564/Sandy_City_UT_Title_21.pdf" },
    height: { max_ft: null, text: "Ag (\"A\") zones of 40,000+ sq ft: front/side-yard animal or storage buildings up to 20 ft and 2,000 sq ft, 30 ft from neighboring homes. Other zones: " + UNVERIFIED + ".", src: "https://www.municode.com/webcontent/15564/Sandy_City_UT_Title_21.pdf" },
    size: { text: UNVERIFIED, unverified: true },
    engineering: { text: UNVERIFIED, unverified: true },
    utilities: { text: UNVERIFIED, unverified: true },
    special: [],
  },
  {
    key: "ut-salt-lake-south-jordan", city: "South Jordan", county: "Salt Lake", state: "UT", aliases: ["SOUTH JORDAN", "S JORDAN"],
    dept: { name: "South Jordan Building Department", email: "SJCbuildingdepartment@sjc.utah.gov", url: "https://www.sjc.utah.gov/266/Building-Department" },
    permit: { text: "Building permit required for a shed larger than 200 sq ft. Under 200 sq ft: no building permit, but a \"minor accessory building permit\" (planning) is required.", exempt_max_sqft: 200, exempt_rule: "lte", src: "https://sjc.utah.gov/m/faq?cat=37" },
    setbacks: { side_ft: null, rear_ft: null, house_ft: null, text: "Side yard: no closer than the main building's minimum side yard, except buildings under 10 ft tall with no habitable space may be 5 ft from the side line. Rear and house separation: " + UNVERIFIED + ". (Quoted from city code in a planning staff report.)", src: "https://mccmeetingspublic.blob.core.usgovcloudapi.net/sojordanut-meet-11c21e870794461089261d96e9b8c000/ITEM-Attachment-001-37e0a75e09fd4a35a9483c86885659ab.pdf" },
    height: { max_ft: 25, text: "Not higher than the main building without a conditional use permit, and never over 25 ft.", src: "https://mccmeetingspublic.blob.core.usgovcloudapi.net/sojordanut-meet-11c21e870794461089261d96e9b8c000/ITEM-Attachment-001-37e0a75e09fd4a35a9483c86885659ab.pdf" },
    size: { text: "R-1.8 zone: footprint may not exceed the main building's footprint without a CUP. Other zones: " + UNVERIFIED + ".", src: "https://mccmeetingspublic.blob.core.usgovcloudapi.net/sojordanut-meet-11c21e870794461089261d96e9b8c000/ITEM-Attachment-001-37e0a75e09fd4a35a9483c86885659ab.pdf" },
    engineering: { text: UNVERIFIED, unverified: true },
    utilities: { text: UNVERIFIED, unverified: true },
    special: [],
  },
  {
    key: "ut-davis-bountiful", city: "Bountiful", county: "Davis", state: "UT", aliases: ["BOUNTIFUL"],
    dept: { name: "Bountiful City Building", url: "https://www.bountiful.gov/177/Building" },
    permit: { text: UNVERIFIED, unverified: true },
    setbacks: { side_ft: 3, rear_ft: 3, house_ft: null, text: "Default: same setbacks as the house. Reduced: if at least 10 ft behind the front building line of the house, rear and side 3 ft and street side 20 ft (corner lots). Must have a primary structure on the lot first.", src: "https://www.bountiful.gov/DocumentCenter/View/637/Chapter-4-R---Single-Family-Residential-PDF" },
    height: { max_ft: 20, text: "Max 20 ft. Eave line max 15 ft, measured from the average slope of the ground.", src: "https://www.bountiful.gov/DocumentCenter/View/637/Chapter-4-R---Single-Family-Residential-PDF" },
    size: { text: UNVERIFIED, unverified: true },
    engineering: { text: UNVERIFIED, unverified: true },
    utilities: { text: UNVERIFIED, unverified: true },
    special: [],
  },
  {
    key: "ut-cache-logan", city: "Logan", county: "Cache", state: "UT", aliases: ["LOGAN"],
    dept: { name: "Logan City Building Department", email: "loganplanreview@loganutah.gov", url: "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf" },
    permit: { text: "Building permit required over 200 sq ft. Electrical, mechanical or plumbing in the shed requires a permit at any size. Detached buildings for non-shed uses (home business etc.) need a permit regardless of size.", exempt_max_sqft: 200, exempt_rule: "lte", src: "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf" },
    setbacks: { side_ft: 8, rear_ft: 10, house_ft: 6, small: { max_sqft: 120, max_peak_ft: 10, side_ft: 1, rear_ft: 1 }, text: "Over 120 sq ft: 8 ft from the side line and 10 ft from the rear line (residential), 6 ft from the house. Under 120 sq ft and under 10 ft to the peak: 1 ft side and rear (must be removable). Street-side yard 20 ft, street-rear 10 ft, and at least 10 ft behind the front wall plane of the house.", src: "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf" },
    height: { max_ft: 20, text: "Over 120 sq ft: max 20 ft measured to mid-gable. Under 120 sq ft: max 10 ft to the peak.", src: "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf" },
    size: { text: UNVERIFIED, unverified: true },
    engineering: { text: "Permit submittal needs application, proof of ownership and plat (Cache County Recorder), and a plot plan; full list in the guide. Stamped-plan trigger " + UNVERIFIED + ".", src: "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf" },
    utilities: { text: "Electrical, mechanical or plumbing work needs a building permit at any size.", src: "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf" },
    special: [],
  },
  {
    key: "ut-salt-lake-riverton", city: "Riverton", county: "Salt Lake", state: "UT", aliases: ["RIVERTON"],
    dept: { name: "Riverton City Building Inspections", url: "https://www.rivertonutah.gov/building/" },
    permit: { text: "Building permit required except one-story sheds 200 sq ft or less and not over 16 ft tall. Any plumbing, electrical or gas line needs a permit.", exempt_max_sqft: 200, exempt_rule: "lte", exempt_max_height_ft: 16, src: "https://www.rivertonutah.gov/building/accessory-structure-requirements.php" },
    setbacks: { side_ft: 5, rear_ft: 5, house_ft: 10, text: "Generally 5 ft from side and rear lines and 10 ft from the house. Sheds under 200 sq ft and under 16 ft may sit within 1 ft of the line.", src: "https://www.rivertonutah.gov/planning/faq.php" },
    height: { max_ft: 20, text: "Max 20 ft (finish grade to peak). Lots of 10,000+ sq ft: up to 25 ft if 15 ft from lot lines.", src: "https://www.rivertonutah.gov/building/accessory-structure-requirements.php" },
    size: { text: "Architecture tiers: 0-200, 201-1,200 and over 1,200 sq ft (18.225.040).", src: "https://www.rivertonutah.gov/building/accessory-structure-requirements.php" },
    engineering: { text: UNVERIFIED, unverified: true },
    utilities: { text: "Plumbing, electrical or gas line installation requires a building permit.", src: "https://www.rivertonutah.gov/building/accessory-structure-requirements.php" },
    special: [
      { level: "warn", text: "201-1,200 sq ft: exterior materials must be ones present on the main house. Wood or wood-product siding, exposed plywood/particle board and corrugated metal are prohibited (fiber cement or metal may substitute for vinyl if similar). Check siding choice before quoting.", src: "https://www.rivertonutah.gov/building/accessory-structure-requirements.php" },
      { text: "0-200 sq ft: appearance and color consistent with the house; exposed plywood, particle board and corrugated metal prohibited.", src: "https://www.rivertonutah.gov/building/accessory-structure-requirements.php" },
    ],
  },
  {
    key: "ut-weber-ogden", city: "Ogden", county: "Weber", state: "UT", aliases: ["OGDEN"],
    dept: { name: "Ogden City Building Services", url: "https://www.ogdencity.gov/183/Building-Permits-Inspections" },
    permit: { text: "Residential: under 200 sq ft needs a Land Use Permit + site plan; 200 sq ft and over needs a building permit with plans (onestop.ogdencity.com).", exempt_max_sqft: 200, exempt_rule: "lt", src: "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218" },
    setbacks: { side_ft: null, rear_ft: null, house_ft: null, text: "Zone-specific table (side/rear typically 1 ft or 6 ft depending on zone; street side 10-20 ft). Look up the lot's zone in the FAQ table.", src: "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218" },
    height: { max_ft: 25, text: "25 ft or 80% of the main building (per zone table).", src: "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218" },
    size: { text: "Max 3 accessory buildings, combined area within zone lot coverage; single-family zones cap rear-yard coverage at 25%. Metal buildings: rear yard only, max 400 sq ft. Doors max 80% of the front face.", src: "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218" },
    engineering: { text: UNVERIFIED, unverified: true },
    utilities: { text: UNVERIFIED, unverified: true },
    climate: { snow: "43-50 psf ground snow", wind: "115 or 120 mph (3-sec gust), exposure B or C", frost_in: 30, src: "https://www.ogdencity.gov/184/Design-Criteria" },
    special: [{ text: "No galvanized, bare or wet-painted metal surfaces; metal siding must be baked-enamel or vinyl coated.", src: "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218" }],
  },
  {
    key: "ut-box-elder-tremonton", city: "Tremonton", county: "Box Elder", state: "UT", aliases: ["TREMONTON"],
    dept: { name: "Tremonton City", url: "https://library.municode.com/ut/tremonton/codes/zoning_ordinance?nodeId=ZOORTRUT" },
    permit: { text: UNVERIFIED, unverified: true },
    setbacks: { side_ft: null, rear_ft: null, house_ft: null, text: "Ordinance 2610 (adopted late 2026) created a \"small accessory structure\" class under 200 sq ft with a 3 ft rear setback in specified residential zones (news summary, " + UNVERIFIED + ").", unverified: true, src: "https://citizenportal.ai/articles/12750852/utah/box-elder-county/tremonton/tremonton-adopts-code-changes-for-accessory-structures-and-residential-zones" },
    height: { max_ft: null, text: UNVERIFIED, unverified: true },
    size: { text: UNVERIFIED, unverified: true },
    engineering: { text: UNVERIFIED, unverified: true },
    utilities: { text: UNVERIFIED, unverified: true },
    special: [{ text: "A detached ADU is treated as an accessory structure for setback and size.", src: "https://library.municode.com/ut/tremonton/codes/zoning_ordinance?nodeId=TITIZOOR_CH1.21ACDWUN_1.21.035APST" }],
  },
  {
    key: "ut-salt-lake-murray", city: "Murray", county: "Salt Lake", state: "UT", aliases: ["MURRAY"],
    dept: { name: "Murray City Building Division", url: "https://murray.utah.gov/167/Building-Division" },
    permit: { text: UNVERIFIED, unverified: true },
    setbacks: { side_ft: 1, rear_ft: 1, house_ft: 6, text: "Rear yard: 6 ft or more behind the house, 10 ft from a house on an adjacent lot, at least 1 ft from all property lines, not on a utility easement. Side-yard buildings follow the house setbacks. Prohibited in the front yard.", src: "https://codelibrary.amlegal.com/codes/murrayut/latest/murray_ut/0-0-0-12124" },
    height: { max_ft: 20, text: "One story only, max 20 ft to the peak. Corner side yard: height tied to distance from the 6 ft fence line (8-12 ft).", src: "https://codelibrary.amlegal.com/codes/murrayut/latest/murray_ut/0-0-0-12124" },
    size: { text: "Max 30% of the rear yard area (plus the general lot coverage limit).", src: "https://codelibrary.amlegal.com/codes/murrayut/latest/murray_ut/0-0-0-12124" },
    engineering: { text: UNVERIFIED, unverified: true },
    utilities: { text: UNVERIFIED, unverified: true },
    special: [{ text: "Colors/materials compatible with the house or earth tones. Roof drainage must stay on the lot.", src: "https://codelibrary.amlegal.com/codes/murrayut/latest/murray_ut/0-0-0-12124" }],
  },
  {
    key: "ut-salt-lake-millcreek", city: "Millcreek", county: "Salt Lake", state: "UT", aliases: ["MILLCREEK", "MILL CREEK"],
    dept: { name: "Millcreek Building Department", url: "https://www.millcreekut.gov/165/Building-Department" },
    permit: { text: "Sheds not over 200 sq ft do not require a permit.", exempt_max_sqft: 200, exempt_rule: "lte", src: "https://www.millcreekut.gov/m/faq?cat=20" },
    setbacks: { side_ft: null, rear_ft: null, house_ft: null, text: "Rear yard only, or within the house's side/rear setbacks with the separation in MKZ 19.14.070(A)(2). Numbers " + UNVERIFIED + ".", src: "https://www.millcreekut.gov/m/faq?cat=20" },
    height: { max_ft: null, text: UNVERIFIED, unverified: true },
    size: { text: UNVERIFIED, unverified: true },
    engineering: { text: UNVERIFIED, unverified: true },
    utilities: { text: UNVERIFIED, unverified: true },
    special: [{ text: "Grade changes over 10 in need a land disturbance permit.", src: "https://www.millcreekut.gov/m/faq?cat=20" }],
  },
  {
    key: "ut-salt-lake-holladay", city: "Holladay", county: "Salt Lake", state: "UT", aliases: ["HOLLADAY"],
    dept: { name: "Holladay Building Division", phone: "801-527-3890", url: "https://www.cityofholladay.com/departments/community_development/building_division/faqs.php" },
    permit: { text: "Detached accessory structures over 200 sq ft need a building permit plus the city's accessory-building worksheet (completed by the designer).", exempt_max_sqft: 200, exempt_rule: "lte", src: "https://cms3.revize.com/revize/cityofholladay/Document%20Center/How%20Do%20I/Applications%20and%20Forms/Zoning/Holladay-Building-Permit-Submittal-worksheet_accessory-buildings.pdf" },
    setbacks: { side_ft: null, rear_ft: null, house_ft: null, text: "Not in the front setback or a street-side setback (20 ft). Rear/side setbacks and max footprint scale with lot size (chart 13.14.101).", src: "https://cms3.revize.com/revize/cityofholladay/Document%20Center/How%20Do%20I/Applications%20and%20Forms/Zoning/Holladay-Building-Permit-Submittal-worksheet_accessory-buildings.pdf" },
    height: { max_ft: null, text: "Set by lot area and dimensions (worksheet).", src: "https://cms3.revize.com/revize/cityofholladay/Document%20Center/How%20Do%20I/Applications%20and%20Forms/Zoning/Holladay-Building-Permit-Submittal-worksheet_accessory-buildings.pdf" },
    size: { text: "Max footprint by lot size, e.g. 54,201-60,800 sq ft lot: 1,200 sq ft; over 80,600: 1,400 sq ft. Smaller lots: see chart.", src: "https://cms3.revize.com/revize/cityofholladay/Document%20Center/How%20Do%20I/Applications%20and%20Forms/Zoning/Holladay-Building-Permit-Submittal-worksheet_accessory-buildings.pdf" },
    engineering: { text: "Worksheet must be completed by the architect/designer submitting plans.", src: "https://cms3.revize.com/revize/cityofholladay/Document%20Center/How%20Do%20I/Applications%20and%20Forms/Zoning/Holladay-Building-Permit-Submittal-worksheet_accessory-buildings.pdf" },
    utilities: { text: "No building in a public utility easement without consent of the easement holders.", src: "https://cms3.revize.com/revize/cityofholladay/Document%20Center/How%20Do%20I/Applications%20and%20Forms/Zoning/Holladay-Building-Permit-Submittal-worksheet_accessory-buildings.pdf" },
    special: [],
  },
  {
    key: "ut-davis-kaysville", city: "Kaysville", county: "Davis", state: "UT", aliases: ["KAYSVILLE"],
    dept: { name: "Kaysville Building", url: "https://www.kaysville.gov/207/Accessory-Buildings" },
    permit: { text: "Under 200 sq ft: no permit (zoning still applies). Electrical/plumbing needs a permit for that portion.", exempt_max_sqft: 200, exempt_rule: "lt", src: "https://www.kaysville.gov/207/Accessory-Buildings" },
    setbacks: { side_ft: 1, rear_ft: 1, house_ft: null, text: "200 sq ft or larger: not closer than 1 ft to the property line, no stormwater onto the neighbor.", src: "https://www.kaysville.gov/207/Accessory-Buildings" },
    height: { max_ft: null, text: "Must stay under a 45-degree plane starting 12 ft above grade at the property line, up to the zone max.", src: "https://www.kaysville.gov/207/Accessory-Buildings" },
    size: { text: "Max 10% of lot area or 3,000 sq ft, whichever is less (more by conditional use where allowed).", src: "https://www.kaysville.gov/207/Accessory-Buildings" },
    engineering: { text: "Permit plans must show the building inside the allowed envelope and height.", src: "https://kaysville.gov/DocumentCenter/View/5227/Accessory-BuildingAdditionCarport-Checklist" },
    utilities: { text: "Electrical and/or plumbing needs a permit.", src: "https://www.kaysville.gov/207/Accessory-Buildings" },
    special: [],
  },
  {
    key: "ut-rich-garden-city", city: "Garden City", county: "Rich", state: "UT", aliases: ["GARDEN CITY"],
    dept: { name: "Garden City (iWorQ permit portal)", url: "https://gardencityut.portal.iworq.net/portalhome/gardencityut" },
    permit: { text: "Online application for all building permits. Threshold " + UNVERIFIED + ".", unverified: true, src: "https://www.gardencityutah.gov/code" },
    setbacks: { side_ft: null, rear_ft: null, house_ft: null, text: UNVERIFIED, unverified: true },
    height: { max_ft: null, text: "R-1: no building over 35 ft (11C-1108, via third-party summary; " + UNVERIFIED + ").", unverified: true, src: "https://buildability.us/zoning/garden-city-ut/r-1" },
    size: { text: UNVERIFIED, unverified: true },
    engineering: { text: UNVERIFIED, unverified: true },
    utilities: { text: UNVERIFIED, unverified: true },
    special: [{ text: "Bear Lake elevation: check the site snow load before framing.", src: "https://utahsnowload.usu.edu/" }],
  },
  {
    key: "ut-utah-highland", city: "Highland", county: "Utah", state: "UT", aliases: ["HIGHLAND"],
    dept: { name: "Highland City Building (My City Inspect)", url: "https://highlandut.gov/DocumentCenter/View/9819/When-Do-I-Need-a-Building-Permit" },
    permit: { text: "Any accessory building larger than 200 sq ft requires a building permit.", exempt_max_sqft: 200, exempt_rule: "lte", src: "https://highlandut.gov/DocumentCenter/View/9823/Accessory-Structure-Help-Sheet" },
    setbacks: { side_ft: 10, rear_ft: 10, house_ft: 6, text: "Front 30 ft (or existing), rear 10 ft, side 10 ft, street side 20 ft, measured from the property line. At least 6 ft from the house (from the roof overhang). 3,000+ sq ft: rear 60 ft, side 20 ft.", src: "https://highlandut.gov/DocumentCenter/View/9823/Accessory-Structure-Help-Sheet" },
    height: { max_ft: 25, text: "Max 25 ft (35 ft on 2+ acres with larger setbacks).", src: "https://highlandut.gov/DocumentCenter/View/9823/Accessory-Structure-Help-Sheet" },
    size: { text: "R-1-20 and R-1-30: total accessory area max 7% of lot. R-1-40: 5% (2+ acres up to 7%, max 8,000 sq ft).", src: "https://highlandut.gov/DocumentCenter/View/9823/Accessory-Structure-Help-Sheet" },
    engineering: { text: "Plans prepared by an architect or engineer must be stamped and signed.", src: "https://highlandut.gov/DocumentCenter/View/9823/Accessory-Structure-Help-Sheet" },
    utilities: { text: UNVERIFIED, unverified: true },
    special: [],
  },
  {
    key: "ut-davis-west-point", city: "West Point", county: "Davis", state: "UT", aliases: ["WEST POINT"],
    dept: { name: "West Point City Building (City Inspect)", url: "https://www.westpointutah.gov/departments/building" },
    permit: { text: "City has an \"Accessory Building Permit (under 200 sq ft)\" application, so even small sheds file with the city; larger ones need a building permit.", exempt_max_sqft: null, src: "https://www.westpointutah.gov/how-do-i/applications-and-forms" },
    setbacks: { side_ft: 5, rear_ft: 3, house_ft: 5, text: "Rear setback by wall height: 0-10 ft wall = 3 ft, 10-18 ft = 5 ft, 18-25 ft = 10 ft. Side (rear-yard buildings): 5 ft. 5 ft from the house; 15 ft from a house on an adjacent lot.", src: "https://westpoint.municipal.codes/WPCC/17.70.030" },
    height: { max_ft: 18, text: "Lots under 1/2 acre: 18 ft or lower than the house, whichever is less. 1/2 acre+: 25 ft.", src: "https://westpoint.municipal.codes/WPCC/17.70.030" },
    size: { text: "Max 10% of lot area. Over 1,500 sq ft needs a conditional use permit.", src: "https://westpoint.municipal.codes/WPCC/17.70.030" },
    engineering: { text: UNVERIFIED, unverified: true },
    utilities: { text: "Separate electrical permit application.", src: "https://www.westpointutah.gov/how-do-i/applications-and-forms" },
    special: [],
  },
  {
    key: "ut-cache-smithfield", city: "Smithfield", county: "Cache", state: "UT", aliases: ["SMITHFIELD"],
    dept: { name: "Smithfield City zoning clearance, then Cache County Building Dept", url: "https://smithfieldutah.gov/228/Building-Inspection-Resources" },
    permit: { text: "City zoning clearance first, then a Cache County building permit. Cache County requires a permit for sheds over 200 sq ft.", exempt_max_sqft: 200, exempt_rule: "lte", src: "https://cachecounty.gov/building/faq.html" },
    setbacks: { side_ft: null, rear_ft: null, house_ft: null, text: UNVERIFIED, unverified: true },
    height: { max_ft: null, text: UNVERIFIED, unverified: true },
    size: { text: UNVERIFIED, unverified: true },
    engineering: { text: "Cache County: retaining walls over 4 ft need engineered, stamped plans. Shed trigger " + UNVERIFIED + ".", src: "https://cachecounty.gov/building/faq.html" },
    utilities: { text: "Utility permit from Cache County for panel work.", src: "https://cachecounty.gov/building/faq.html" },
    special: [{ text: "Parcel and zoning lookup: Cache County GIS viewer.", src: "https://gis.cachecounty.gov/Websites/Parcel%20and%20Zoning%20Viewer/" }],
  },
];

/* BEGIN RESEARCH PATCHES (generated from due-diligence-research/patches/*.json) */
/* Entry with an existing key: listed fields replace the seed's. New key: appended as a new jurisdiction.
   New optional keys: climate{snow,wind,frost_in,src}, setbacks.neighbor_ft, process{apply,zoning_step,docs,fees,review,inspections}. */
const DD_PATCHES = [
 {
  "key": "ut-salt-lake-salt-lake-city",
  "permit": {
   "text": "No building permit for an accessory structure of 200 sq ft or less (zoning standards still apply). Over 200 sq ft: construction permit required. Exemption list also covers sheds and similar under 200 sq ft for residential use.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.slcdocs.com/building/Accessory_Bldgs_SingleFamily_Dist_7-16.pdf"
  },
  "engineering": {
   "text": "City says a licensed architect's or structural engineer's stamp is required 'when required by law' and lists structural calculations and framing/foundation detail in the residential submittal; a specific shed size trigger is unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.slc.gov/buildingservices/residential-one-or-two-family-irc-login-checklist/"
  },
  "climate": {
   "snow": "28 psf minimum ground snow load at or below 4,239 ft elevation; above that use the Utah Snow Load Study site value",
   "wind": "115 mph (3-sec gust), residential; exposure site specific, typically B or C",
   "frost_in": 30,
   "src": "https://www.slc.gov/buildingservices/wp-content/uploads/sites/9/2026/07/SLC-Design-Criteria-2024-IBC_IRC.pdf"
  },
  "dept": {
   "name": "SLC Building Services",
   "phone": "(801) 535-6000 (plan review 801-535-7155, inspections 801-535-7224)",
   "email": "slcbuildingcode@slc.gov",
   "address": "451 S State St, Room 215, Salt Lake City, UT 84111",
   "url": "https://www.slc.gov/buildingservices/building-permits/faqs/"
  },
  "process": {
   "apply": {
    "text": "All permit applications can be submitted electronically through the Citizen Access Portal (Accela). Instructions on the self-help page.",
    "url": "https://aca-prod.accela.com/SLCREF/Default.aspx",
    "src": "https://www.slc.gov/buildingservices/building-permits/faqs/"
   },
   "zoning_step": {
    "text": "Zoning standards apply even with no permit. Local Historic District: a Certificate of Appropriateness from Planning is required before the building permit. Other city reviews (e.g., conditional use) can delay a permit.",
    "src": "https://www.slc.gov/buildingservices/building-permits/faqs/"
   },
   "docs": {
    "list": [
     "Site plan to scale (north arrow, lot size, structure dimensions, setbacks and overhang setbacks, easements, property lines, hard surfaces, utilities, street names, nearest hydrant)",
     "Floor plan with doors, windows, egress",
     "Foundation, structural and framing detail",
     "Electrical, mechanical, plumbing design",
     "Architect/structural engineer stamp when required by law",
     "Structural calculations (except trusses)",
     "Energy code compliance documentation",
     "Owner/Builder Certification if the owner pulls the permit on their own primary residence"
    ],
    "src": "https://www.slc.gov/buildingservices/residential-one-or-two-family-irc-login-checklist/"
   },
   "fees": {
    "text": "Permit fees are based on project value (fee and valuation tables are on the Building Services site). Plan review fee is paid at log-in. Other departments' fees may be due before issuance. Dollar amounts: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.slc.gov/buildingservices/building-permits/faqs/"
   },
   "review": {
    "text": "Minor plan reviews (fences, re-roofs, minor repairs) go through the quick-turnaround queue: 1-3 business days. Larger plans are first come, first served. Time for a shed permit specifically: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.slc.gov/buildingservices/building-permits/faqs/"
   },
   "inspections": {
    "text": "Inspections at stages of the project. Schedule by calling 801-535-6000 (permit number and inspection code needed) or through the Citizen Access Portal. Specific shed inspection list: unverified – confirm with the building dept.",
    "src": "https://www.slc.gov/buildingservices/building-permits/faqs/"
   }
  },
  "setbacks": {
   "side_ft": 1,
   "rear_ft": 1,
   "house_ft": 4,
   "neighbor_ft": 10,
   "text": "Rear and side: at least 1 ft from the lot line and behind the house. Corner: 20 ft from the public sidewalk. At least 4 ft from any part of the house (eaves included) and 10 ft from a house on an adjacent lot. Not allowed in the required front yard.",
   "src": "http://www.slcdocs.com/Planning/Guides/accessory-buildings-residential-zoning.pdf"
  }
 },
 {
  "key": "ut-salt-lake-sandy",
  "dept": {
   "name": "Sandy City Building & Code Compliance",
   "phone": "(801) 568-7251 (permits/inspections); Planning (801) 568-6058",
   "email": "swhetman@sandy.utah.gov",
   "address": "10000 S Centennial Pkwy, Room 210, Sandy, UT 84070",
   "url": "https://www.sandy.utah.gov/building-permits"
  },
  "permit": {
   "text": "No building permit for a one-story detached shed with floor area 200 sq ft or less. Planning requirements (setbacks etc.) still apply. Over 200 sq ft: Residential Accessory Building permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.sandy.utah.gov/building-permits"
  },
  "setbacks": {
   "side_ft": 2,
   "rear_ft": 2,
   "house_ft": 6,
   "neighbor_ft": 10,
   "text": "Sandy Code 21-11-2(a): 2 ft from side line (rear yard) and 2 ft from rear line (3 ft clear access to the rear yard required; within 5 ft of a line must meet the IRC). 6 ft from the main dwelling, 10 ft from a dwelling on an adjacent lot, 30 ft from the front line. Detached structures 240 sq ft or larger must sit in the rear yard. Corner-lot and multi-frontage rules apply.",
   "src": "https://www.municode.com/webcontent/15564/Sandy_City_UT_Title_21.pdf"
  },
  "height": {
   "max_ft": 15,
   "text": "Code 21-11-2(c): in R-1-12 or smaller zones, max 10 ft to peak in the side yard and 15 ft in the rear yard; R-1-15 and larger: 10 ft side yard, 20 ft rear yard. A structure that meets the main dwelling's setbacks may go to the rear-yard height. Taller by conditional use permit.",
   "src": "https://www.municode.com/webcontent/15564/Sandy_City_UT_Title_21.pdf"
  },
  "size": {
   "text": "Code 21-11-2(b): total of all accessory buildings is the lesser of 25% of the rear yard or 750 sq ft (lot 14,999 sq ft or smaller), 1,000 (15,000-19,999), 1,500 (20,000-39,999), 2,000 (40,000+). No single accessory building over 1,500 sq ft without a conditional use permit. Max two accessory buildings (not in A zones). Conditional use can add up to 25% more.",
   "src": "https://www.municode.com/webcontent/15564/Sandy_City_UT_Title_21.pdf"
  },
  "engineering": {
   "text": "City permit sheet: structural plans stamped by a Utah-licensed engineer if the structure exceeds 750 sq ft or walls exceed 10 ft, as determined by the Building Official. ShedPro policy is stricter: over 200 sq ft needs engineer-stamped plans.",
   "src": "https://content.civicplus.com/api/assets/7ee22fda-3993-4ba5-af2f-235216570fda"
  },
  "utilities": {
   "text": "Electrical schematic is part of the accessory building plan set. Separate residential electrical permit type exists. Written release from utility companies is required for any building on an easement (code 21-11-2).",
   "src": "https://www.sandy.utah.gov/building-permits"
  },
  "climate": {
   "snow": "site-specific (Utah Snow Load Study); city design values unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.sandy.utah.gov/building-permits"
  },
  "special": [
   {
    "text": "Sensitive Area Overlay (30%+ slope): extra grading plan rules. Easement encroachment needs written release from every utility.",
    "src": "https://content.civicplus.com/api/assets/7ee22fda-3993-4ba5-af2f-235216570fda"
   }
  ],
  "process": {
   "apply": {
    "text": "Online only through the Sandy Cityworks portal (building and planning applications submitted online).",
    "url": "https://www.sandy.utah.gov/building-permits",
    "src": "https://www.sandy.utah.gov/building-permits"
   },
   "zoning_step": {
    "text": "Planning handles zoning compliance (setbacks, size, height); call Planning (801) 568-6058 before building anything not needing a permit. Conditional use permit (Planning Commission) if over size/height limits.",
    "src": "https://www.sandy.utah.gov/building-permits"
   },
   "docs": {
    "list": [
     "Combined plan set (structure details, layout, elevations, electrical schematic)",
     "Scaled, dimensioned site plan (property lines, house, proposed structure, distances to lines and house)",
     "Stamped Utah engineer plans if over 750 sq ft or walls over 10 ft",
     "Sensitive Area Overlay grading plan if slopes 30%+",
     "Owner Builder form if acting as own contractor",
     "Utility release for any easement"
    ],
    "src": "https://content.civicplus.com/api/assets/7ee22fda-3993-4ba5-af2f-235216570fda"
   },
   "fees": {
    "text": "Planning fee schedule is linked from the applications page; building permit fee amounts not confirmed. unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://sandy.utah.gov/applications-forms"
   },
   "review": {
    "text": "Staff reviews the submission and contacts the applicant about deficiencies and payment due. unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.sandy.utah.gov/building-permits"
   },
   "inspections": {
    "text": "Schedule in Sandy Cityworks at least 24 hours ahead. State law gives the city 3 business days to perform a requested inspection. Required inspection list for a shed: unverified – confirm with the building dept.",
    "src": "https://www.sandy.utah.gov/building-inspections"
   }
  }
 },
 {
  "key": "ut-cache-logan",
  "dept": {
   "name": "Logan City Building Department",
   "phone": "435-716-9030",
   "email": "loganplanreview@loganutah.gov",
   "address": "Logan City Hall, 290 N 100 W, Logan, UT 84321 (Mon-Fri 8-5)",
   "url": "https://www.loganutah.gov/government/departments/community_development/building_department/formsapps.php"
  },
  "setbacks": {
   "side_ft": 8,
   "rear_ft": 10,
   "house_ft": 6,
   "neighbor_ft": null,
   "small": {
    "max_sqft": 200,
    "max_peak_ft": 10,
    "side_ft": 1,
    "rear_ft": 1
   },
   "text": "CONFLICT between city documents. Land Development Code 17.09.030(C)(4) (through Oct 2025): 1 ft side and rear setbacks allowed if the structure is 200 sq ft or less AND 10 ft or less high; otherwise standard setbacks. The 2025 Shed & Detached Garage Guide says the 1 ft setback applies under 120 sq ft and under 10 ft. Over that: 8 ft side and 10 ft rear (residential), 6 ft from the house (LDC 17.09.030(C)(2): 6 ft from any other structure; carports 200 sq ft or less excepted). Street-side yard 20 ft, street-rear 10 ft, 10 ft behind the front wall plane (guide). Distance to a neighbor's house: unverified – confirm with the building dept. Confirm the 120 vs 200 sq ft line with the building dept.",
   "src": "https://cms9files.revize.com/loganut/departments/comdev/Land%20Development%20Code/2026%20LDC%20Document%202.25.26.pdf"
  },
  "size": {
   "text": "LDC 17.09.030(C)(1): no individual garage or other accessory structure may exceed 100% of the primary structure's ground floor area. Number of buildings / lot coverage cap: unverified – confirm with the building dept. Shipping containers and semi-trailers are prohibited on residential lots (17.09.030(D)).",
   "src": "https://cms9files.revize.com/loganut/departments/comdev/Land%20Development%20Code/2026%20LDC%20Document%202.25.26.pdf"
  },
  "engineering": {
   "text": "Submittal list says plans must include 'Engineering, if required by code'; the size/height trigger for stamped plans is unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf"
  },
  "climate": {
   "snow": "43 psf ground snow load (varies with elevation; check utahsnowload.usu.edu)",
   "wind": "104 mph, exposure C, 3-second gust; seismic D1",
   "frost_in": 30,
   "src": "https://cms9files.revize.com/loganut/departments/comdev/building/Current%20Building%20Codes%202026.pdf"
  },
  "process": {
   "apply": {
    "text": "Digital submittal: email the application and PDF plans to loganplanreview@loganutah.gov (city says it speeds review). Work in the public right of way (driveway approach, curb) needs a separate permit from Public Works.",
    "url": "https://www.loganutah.gov/government/departments/community_development/building_department/formsapps.php",
    "src": "https://www.loganutah.gov/government/departments/community_development/building_department/formsapps.php"
   },
   "zoning_step": {
    "text": "Planning & Zoning staff review the permit alongside the Building Dept (no separate zoning clearance step is described for sheds). Other departments that may review: Fire, GIS, Light & Power, Water/Sewer, Storm Water, Public Works.",
    "src": "https://www.loganutah.gov/government/departments/community_development/building_department/faqs.php"
   },
   "docs": {
    "list": [
     "Residential permit application",
     "Proof of ownership (Cache County Recorder, 179 N Main)",
     "Plat map (Cache County Recorder)",
     "Plot plan: property lines, house, shed, easements, rights-of-way, measurements between them",
     "Plans: footings/foundation with steel and hold-downs, floor plan, electrical layout, framing/roof details, anchoring, cross sections, elevations",
     "Engineering if required by code",
     "Heating/plumbing details if any"
    ],
    "src": "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf"
   },
   "fees": {
    "text": "Fees are assessed per department and combined; due at permit issuance. Dollar amounts are in the Building Permit Fees and Fee Valuation Table documents on the city's fees page (not read here).",
    "unverified": true,
    "src": "https://www.loganutah.gov/government/departments/community_development/building_department/fees.php"
   },
   "review": {
    "text": "Some permits are issued over the counter; permits needing plans take up to two weeks for plan review.",
    "src": "https://www.loganutah.gov/government/departments/community_development/building_department/faqs.php"
   },
   "inspections": {
    "text": "Applicant or contractor schedules inspections; required inspection list per project type is on the city's Building Inspections page. Shed-specific list: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.loganutah.gov/government/departments/community_development/building_department/faqs.php"
   }
  }
 },
 {
  "key": "ut-salt-lake-riverton",
  "dept": {
   "name": "Riverton City Building Inspections",
   "phone": "801-208-3138 (inspections: call before 1 p.m. the day before)",
   "email": "building@rivertonutah.gov",
   "address": "Riverton City Hall, Room 105, 12830 S Redwood Rd, Riverton, UT 84065 (Mon-Fri 8-5)",
   "url": "https://www.rivertonutah.gov/building/"
  },
  "engineering": {
   "text": "No stamped-plan rule for sheds found. City says: a detached garage/shed up to 600 sq ft, wall height 10 ft or less and 30 ft max length/width may use the city's approved monolithic slab drawing; over 600 sq ft or walls over 10 ft must use standard footing and foundation. Whether those need an engineer's stamp is unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.rivertonutah.gov/building/accessory-structure-requirements.php"
  },
  "climate": {
   "snow": "site-specific, from the USU Utah Snow Load site",
   "wind": "105 mph, Exposure C; seismic zone D",
   "frost_in": 30,
   "src": "https://www.rivertonutah.gov/building/code.php"
  },
  "special": [
   {
    "text": "Exterior materials (18.225.040): 0-200 sq ft: consistent in color/design with the house, no exposed plywood/particle board or corrugated metal. 201-1,200 sq ft: only materials present on the house, wood siding not allowed. Over 1,200 sq ft: at least 20% masonry on the front walls. Accessory structures may not sit on easements.",
    "src": "https://www.rivertonutah.gov/building/accessory-structure-requirements.php"
   }
  ],
  "process": {
   "apply": {
    "text": "Permit technician at Building Dept (call 801-208-3138). Whether Riverton takes online applications: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.rivertonutah.gov/building/"
   },
   "zoning_step": {
    "text": "Accessory structures are permitted uses in single-family zones; check Planning & Zoning (801-208-3149) for easements and zone-specific setbacks. Other zones may need Planning Commission site plan review.",
    "src": "https://www.rivertonutah.gov/building/accessory-structure-requirements.php"
   },
   "docs": {
    "list": [
     "Site plan showing lot dimensions and existing/proposed structures",
     "Floor plan with outside dimensions, interior walls, footing/slab/joist/rafter/header sizes and spacing",
     "Cross sections and/or elevations: footing and foundation depth/type, wall/roof/floor materials, manner of construction"
    ],
    "src": "https://www.rivertonutah.gov/building/accessory-structure-requirements.php"
   },
   "fees": {
    "text": "Fee amounts unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.rivertonutah.gov/building/"
   },
   "review": {
    "text": "Review time unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.rivertonutah.gov/building/"
   },
   "inspections": {
    "text": "Call 801-208-3138 before 1 p.m. the day before with the permit number. Required inspections for sheds are listed on the city's inspections page (list not read here).",
    "unverified": true,
    "src": "https://www.rivertonutah.gov/building/accessory-structure-requirements.php"
   }
  }
 },
 {
  "key": "ut-salt-lake-south-jordan",
  "dept": {
   "name": "South Jordan Building Department",
   "phone": "801-446-4357",
   "email": "SJCbuildingdepartment@sjc.utah.gov",
   "address": "1600 W Towne Center Dr, South Jordan, UT 84095",
   "url": "https://www.sjc.utah.gov/266/Building-Department"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 3,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "City Code 17.30.020.F.2 / 17.40.020.F.2 (text quoted in the Sept 15, 2026 council staff report; an amendment was proposed there, but it keeps these setbacks): rear yard 3 ft from side/rear line (5 ft next to a right-of-way); side yard 5 ft if under 10 ft tall with no habitable space, otherwise the main building's side setback. Add 1 ft of setback for each foot of height over 16 ft. Not allowed between the house and the street. Windows/doors on a floor over 4 ft above grade within 20 ft of a line are restricted. Distance from the house and from a neighbor's house: unverified – confirm with the building dept.",
   "src": "https://mccmeetingspublic.blob.core.usgovcloudapi.net/sojordanut-meet-23a31deb33014f56be1d5bc7be91a005/ITEM-Attachment-001-def25d8188234552bcc6b37196d4abb3.pdf"
  },
  "height": {
   "max_ft": 25,
   "text": "Current: not taller than the main building, 25 ft absolute max (17.30.020.F.3.a); a Planning Commission conditional use can allow taller than the house, never over 25 ft. Proposed Sept 2026: up to 5 ft taller than the house, max 25 ft. Average wall height within 20 ft of a line: 16 ft max.",
   "src": "https://mccmeetingspublic.blob.core.usgovcloudapi.net/sojordanut-meet-23a31deb33014f56be1d5bc7be91a005/ITEM-Attachment-001-def25d8188234552bcc6b37196d4abb3.pdf"
  },
  "size": {
   "text": "R-2.5/R-3/R-4/R-5/R-M zones: accessory footprint max 60% of the main building footprint (incl. attached garage), up to 100% by conditional use. Agricultural zones: not more than the house footprint. R-1.8 limit: cut off in the source, unverified – confirm with the building dept. Over 200 sq ft needs at least a 1:12 roof pitch (3:12 in most residential zones other than R-1.8). The Sept 2026 proposal removes footprint limits and pitch rules; whether it was adopted: unverified – confirm with the building dept.",
   "src": "https://mccmeetingspublic.blob.core.usgovcloudapi.net/sojordanut-meet-23a31deb33014f56be1d5bc7be91a005/ITEM-Attachment-001-def25d8188234552bcc6b37196d4abb3.pdf"
  },
  "engineering": {
   "text": "City's accessory building permit list asks for elevations, wall section and truss details; an engineer's stamp is not mentioned, size trigger unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://sjc.utah.gov/DocumentCenter/View/3956/Detached-Accessory-Building-Permit-Application-Requirements"
  },
  "utilities": {
   "text": "Framing, electrical, mechanical and plumbing plans are submitted with the permit if the shed has them. A separate electrical permit rule: unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://sjc.utah.gov/DocumentCenter/View/3956/Detached-Accessory-Building-Permit-Application-Requirements"
  },
  "climate": {
   "snow": "per ASCE 7 Chapter 7 (site-specific; Utah Snow Load Study)",
   "wind": "per ASCE 7 Chapters 26-30, Exposure C; seismic zone D",
   "frost_in": 30,
   "src": "https://www.sjc.utah.gov/266/Building-Department"
  },
  "process": {
   "apply": {
    "text": "City Online Portal for permits and inspection requests. Sheds under 200 sq ft file a minor accessory building permit (Planning) with a scaled site plan through the portal.",
    "url": "https://www.sjc.utah.gov/266/Building-Department",
    "src": "https://www.sjc.utah.gov/266/Building-Department"
   },
   "zoning_step": {
    "text": "Planning & Zoning gives the accessory building requirements for under-200 sq ft structures (flyer 'Accessory Building Requirements' on the Planning page). In Daybreak, HOA architectural committee approval is required with the permit.",
    "src": "https://sjc.utah.gov/DocumentCenter/View/3956/Detached-Accessory-Building-Permit-Application-Requirements"
   },
   "docs": {
    "list": [
     "Architectural and structural plans: elevations, wall section, truss details, framing/electrical/mechanical/plumbing plans if applicable, elevations at roof peak and side walls, exterior materials",
     "HOA architectural committee approval if applicable (required in Daybreak)",
     "Owner Builder Certification if the owner does the work; contractor's state license if hired",
     "Scaled site plan: house and garage size, accessory building size, distance to property lines, easements, existing structures, drainage (how water stays on the lot)"
    ],
    "src": "https://sjc.utah.gov/DocumentCenter/View/3956/Detached-Accessory-Building-Permit-Application-Requirements"
   },
   "fees": {
    "text": "City FY 2026-27 fee schedule (Building & Engineering Fees section) lists permit fees; double fee if work starts without a permit. Shed-specific amount: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.sjc.utah.gov/DocumentCenter/View/5594/FY-26-27-Fee-Schedule-PDF"
   },
   "review": {
    "text": "Review time unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.sjc.utah.gov/266/Building-Department"
   },
   "inspections": {
    "text": "Request through the Online Portal. Required inspections for a shed: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.sjc.utah.gov/266/Building-Department"
   }
  }
 },
 {
  "key": "ut-davis-bountiful",
  "dept": {
   "name": "Bountiful City Building Department",
   "phone": "801-298-6125",
   "address": "795 S Main St, Bountiful, UT 84010 (Mon-Thu 7-6)",
   "url": "https://www.bountiful.gov/177/Building"
  },
  "permit": {
   "text": "City Code 4-2-101 adopts the Utah State Construction Code (Title 15A), whose IRC exempts one-story detached sheds of 200 sq ft or less from a building permit. The city's building page does not restate the shed threshold, so confirm. Zoning rules below apply regardless. unverified – confirm with the building dept.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "unverified": true,
   "src": "https://www.bountiful.gov/DocumentCenter/View/849/City-Code-2026-2026-22-06"
  },
  "setbacks": {
   "side_ft": 3,
   "rear_ft": 3,
   "house_ft": 5,
   "neighbor_ft": 12,
   "text": "City Code 14-4-105(J)(1): standard = same setbacks as the house. Reduced: if the structure sits at least 10 ft behind the house's front building line, 3 ft rear and side (20 ft street side on corner lots). No accessory structure in a required side-yard setback unless the reduced option is used. At least 5 ft from the house (eaves, bay windows, chimneys included); no closer than 12 ft to a neighbor's house (eaves excepted); eaves at least 1 ft from any property line; no easement encroachment.",
   "src": "https://www.bountiful.gov/DocumentCenter/View/637/Chapter-4-R---Single-Family-Residential-PDF"
  },
  "height": {
   "max_ft": 20,
   "text": "14-4-105(J)(1)(b)(i)(A): max 20 ft overall and 15 ft to the eave line (measured from average ground slope). Flat roof: sidewall measured to the highest point.",
   "src": "https://www.bountiful.gov/DocumentCenter/View/637/Chapter-4-R---Single-Family-Residential-PDF"
  },
  "size": {
   "text": "14-4-105(J)(1)(a): total footprint of all accessory structures may not exceed 10% of the lot area. Accessory structures in the R zone are permitted or conditional uses; an accessory structure needs a primary structure on the lot first (14-4-105(J)).",
   "src": "https://www.bountiful.gov/DocumentCenter/View/637/Chapter-4-R---Single-Family-Residential-PDF"
  },
  "engineering": {
   "text": "Plan-stamp trigger for sheds not stated on the city's building page; code 14-4-105(J)(1)(i) requires the structure to meet the IBC. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.bountiful.gov/DocumentCenter/View/637/Chapter-4-R---Single-Family-Residential-PDF"
  },
  "utilities": {
   "text": "Separate electrical permit rule for sheds not found; electrical and solar permit policies are on the Building page. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.bountiful.gov/177/Building"
  },
  "climate": {
   "snow": "site-specific; city points to the USU Utah Snow Load site",
   "wind": "unverified – confirm with the building dept",
   "frost_in": 30,
   "src": "https://www.bountifulutah.gov/file/50226337-bf26-4dec-a9a1-d5aefecb28d5"
  },
  "process": {
   "apply": {
    "text": "All permits through CityInspect, the city's online portal (create an account and apply online).",
    "url": "https://www.bountiful.gov/177/Building",
    "src": "https://www.bountiful.gov/177/Building"
   },
   "zoning_step": {
    "text": "Zoning compliance per 14-4-105(J) is checked with the permit; some accessory structures are conditional uses reviewed by Planning. Planning Dept handles land use questions.",
    "src": "https://www.bountiful.gov/DocumentCenter/View/637/Chapter-4-R---Single-Family-Residential-PDF"
   },
   "docs": {
    "list": [
     "Owner Builder form if the owner does the work",
     "Project-specific requirements are posted on the Building page; a shed-specific checklist was not found"
    ],
    "src": "https://www.bountiful.gov/177/Building",
    "unverified": true
   },
   "fees": {
    "text": "Fee schedule not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.bountiful.gov/177/Building"
   },
   "review": {
    "text": "Plan review time not stated. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.bountiful.gov/177/Building"
   },
   "inspections": {
    "text": "Inspections are scheduled via the city's 'Schedule Building Inspections' sheet; required shed inspections not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.bountiful.gov/177/Building"
   }
  }
 },
 {
  "key": "ut-salt-lake-murray",
  "dept": {
   "name": "Murray City Building Division",
   "phone": "(801) 270-2431",
   "email": "permits@murray.utah.gov",
   "address": "10 E 4800 S, Suite 260, Murray, UT 84107",
   "url": "https://murray.utah.gov/167/Building-Division"
  },
  "permit": {
   "text": "Murray enforces the state-adopted codes (2021 IRC for residential), which exempt a one-story detached shed of 200 sq ft or less, but no Murray page stating the shed threshold was found. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.murray.utah.gov/168/Design-Criteria"
  },
  "engineering": {
   "text": "No stamped-plan rule for sheds found; the city requires a paper copy of approved stamped plans on site for inspections of permits issued in eProcess 360. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://murray.utah.gov/167/Building-Division"
  },
  "utilities": {
   "text": "Electrical permit rule for sheds not found (2023 NEC adopted). unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.murray.utah.gov/168/Design-Criteria"
  },
  "climate": {
   "snow": "28 psf ground snow load",
   "wind": "per IBC 1609 (no mph value on the page: unverified – confirm with the building dept); seismic design category D2",
   "frost_in": 30,
   "src": "https://www.murray.utah.gov/168/Design-Criteria"
  },
  "process": {
   "apply": {
    "text": "Online through eProcess 360 (link on the Building Division page). Permits from the older system are handled by phone or in person.",
    "url": "https://murray.utah.gov/167/Building-Division",
    "src": "https://murray.utah.gov/167/Building-Division"
   },
   "zoning_step": {
    "text": "Zoning standards (setbacks, size, height) are in Title 17 of City Code (accessory buildings, e.g. 17.92.130 for A-1); a separate zoning clearance step is unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/murrayut/latest/murray_ut/0-0-0-12124"
   },
   "docs": {
    "text": "A shed document checklist was not found. Approved stamped plans must be kept on site for inspections. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://murray.utah.gov/167/Building-Division"
   },
   "fees": {
    "text": "Fees are in the 'Building Permit Fees (Eff. July 1, 2026)' document on the city's Fees page. Credit cards accepted up to $5,000. Shed amount: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.murray.utah.gov/169/Building-Permit-Fees"
   },
   "review": {
    "text": "Review time not stated. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://murray.utah.gov/167/Building-Division"
   },
   "inspections": {
    "text": "Inspections can be scheduled online for permits issued in eProcess 360; older-system permits require a phone message. Required shed inspections: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://murray.utah.gov/167/Building-Division"
   }
  }
 },
 {
  "key": "ut-box-elder-tremonton",
  "dept": {
   "name": "Tremonton City Building Department",
   "address": "102 S Tremont St, Tremonton, UT 84337",
   "url": "https://www.tremontoncity.com/"
  },
  "permit": {
   "text": "No shed size threshold found on a Tremonton page. Chapter 1.28 'Building Permits' requires permits for structures covered by the adopted state codes. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://siterepository.s3.amazonaws.com/63/chapter_128.pdf"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 5,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "Zoning Ordinance 1.07.015 as amended by Ordinance 26-25 (adopted Nov 17, 2026): accessory structures and garages with no openings on the side facing the line: rear 5 ft and side 5 ft in R1-12, R1-10, R1-8 and RM zones; 10 ft in RR-1 and R1-20. 'Small accessory structures' have smaller setbacks (about 1-3 ft by zone; the size that counts as 'small' and the per-zone numbers are unverified – confirm with the building dept). Corner lot side yards are a combined total. Accessory structures forward of the main structure's rear need the house's front yard setback, else 8-10 ft behind the rear of the house. Distance to house and neighbor's house: unverified – confirm with the building dept.",
   "src": "https://www.utah.gov/pmn/files/1520173.pdf"
  },
  "height": {
   "text": "Accessory building height cap not read. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.utah.gov/pmn/files/1520173.pdf"
  },
  "size": {
   "text": "Lot coverage / accessory size cap not read. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.utah.gov/pmn/files/1520173.pdf"
  },
  "engineering": {
   "text": "CONFLICT: the city's Building Design Criteria sheet says all plans submitted must be stamped by a Utah structural engineer or architect, but the plan-submittal sheet says residential plans need not be professionally drawn (only legible, to scale, minimum 11x17). Both documents appear dated (the criteria sheet lists 2012 I-Codes). Shed trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://siterepository.s3.amazonaws.com/63/building_design_criteria.pdf"
  },
  "utilities": {
   "text": "Electrical permit rule for sheds not found (plans for electrical, plumbing, mechanical are all submitted to the Building Dept). unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://siterepository.s3.amazonaws.com/00063200904290412019941.pdf"
  },
  "climate": {
   "snow": "43 psf ground, 30 psf roof",
   "wind": "90 mph, Exposure C (criteria sheet appears dated: lists 2012 I-Codes)",
   "frost_in": 30,
   "src": "https://siterepository.s3.amazonaws.com/63/building_design_criteria.pdf"
  },
  "process": {
   "apply": {
    "text": "Submit plans to the Building Department at 102 S Tremont St. Online option unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://siterepository.s3.amazonaws.com/00063200904290412019941.pdf"
   },
   "zoning_step": {
    "text": "Zoning Administrator/Planning Commission handle zoning; whether a separate zoning clearance is required for sheds: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1520173.pdf"
   },
   "docs": {
    "list": [
     "Two sets of plans, legible, to scale, minimum 11x17 (residential)",
     "Floor plans, elevations, dimensions, room uses, beam and lumber sizes",
     "Site plan",
     "Structural calculations wet stamped by a Utah structural engineer when engineered (see conflict above)"
    ],
    "src": "https://siterepository.s3.amazonaws.com/00063200904290412019941.pdf"
   },
   "fees": {
    "text": "Fee schedule not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://siterepository.s3.amazonaws.com/00063200904290412019941.pdf"
   },
   "review": {
    "text": "Review time not stated. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://siterepository.s3.amazonaws.com/00063200904290412019941.pdf"
   },
   "inspections": {
    "text": "Required inspections not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://siterepository.s3.amazonaws.com/00063200904290412019941.pdf"
   }
  }
 }
];
for (const p of DD_PATCHES) { const j = DD_JURISDICTIONS.find((x) => x.key === p.key); if (j) Object.assign(j, p); else DD_JURISDICTIONS.push(p); }
/* END RESEARCH PATCHES */

/* ZIP -> city for the leads' ZIPs, so a blank or misspelled city still
   lands. ZIPs cross city lines, so a ZIP match is always reported as a guess. */
export const DD_ZIPS = {
  "84321": "Logan", "84065": "Riverton", "84092": "Sandy", "84070": "Sandy", "84095": "South Jordan", "84009": "South Jordan",
  "84010": "Bountiful", "84037": "Kaysville", "84003": "Highland", "84404": "Ogden", "84414": "Ogden", "84337": "Tremonton",
  "84015": "West Point", "84335": "Smithfield", "84115": "Salt Lake City", "84104": "Salt Lake City",
};
