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
   "url": "https://siterepository.s3.amazonaws.com/00063200904290412019941.pdf"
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
 },
 {
  "key": "ut-weber-ogden",
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "text": "Ogden FAQ zone table (OMC 15-13-33, 15-15-4 etc.): no accessory building between the front of the main building and the street. R-1-10: side 10 ft, rear 10 ft; R-1-8 and R-1-6: side 8 ft, rear 8 ft; R-1-5: side 5 ft, rear 6 ft. Exception (footnote 1) in R-1-10/R-1-8/R-1-6: 1 ft side and rear if the building is at least 6 ft behind the rear of the main building and 60 ft from the front lot line, but not closer than 10 ft (R-1-10) or 8 ft (R-1-8, R-1-6) to a dwelling on the adjacent lot (R-1-5 has its own footnote). Corner lot street side 20 ft (R-1 zones). Other zones (R-2, R-3, etc.): read the zone column in the FAQ.",
   "src": "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218",
   "neighbor_ft": null
  },
  "height": {
   "max_ft": 25,
   "text": "25 ft or 80% of the main building (per zone table).",
   "src": "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218"
  },
  "process": {
   "apply": {
    "text": "Online at onestop.ogdencity.com (create an account; pick 'residential accessory building permit') or at the Ogden Municipal Building 2nd floor counter.",
    "url": "https://onestop.ogdencity.com",
    "src": "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218"
   },
   "zoning_step": {
    "text": "Under 200 sq ft (residential): Land Use Permit application plus site plan, reviewed by Planning and Building. 200 sq ft and over: building permit with building plans and site plan. (Commercial zones: under 120 sq ft land use permit; 120 and over commercial new build permit.)",
    "src": "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218"
   },
   "docs": {
    "list": [
     "Land Use Permit application + site plan (under 200 sq ft)",
     "Building plans + site plan (200 sq ft and over)",
     "Account on onestop.ogdencity.com"
    ],
    "src": "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218"
   },
   "fees": {
    "text": "Fee schedule not read. unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218"
   },
   "review": {
    "text": "Review time not stated. unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218"
   },
   "inspections": {
    "text": "Required inspection list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.ogdencity.gov/DocumentCenter/View/27506/Accessory-Building-FAQs-2023-1218"
   }
  }
 },
 {
  "key": "ut-salt-lake-millcreek",
  "permit": {
   "text": "Building permit required for all construction except one-story detached accessory structures with floor area not over 200 sq ft (residential) or 120 sq ft (commercial). ALL accessory structures need Planning & Zoning approval.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.millcreekut.gov/165/Building-Department"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.millcreekut.gov/165/Building-Department"
  },
  "process": {
   "apply": {
    "text": "Online: documents submitted as PDFs through the city's online permit link on the Building Department page.",
    "url": "https://www.millcreekut.gov/165/Building-Department",
    "src": "https://www.millcreekut.gov/165/Building-Department"
   },
   "zoning_step": {
    "text": "Prior Planning & Zoning approval is needed for all accessory structures (Planner@millcreekut.gov).",
    "src": "https://www.millcreekut.gov/165/Building-Department"
   },
   "docs": {
    "list": [
     "Existing & proposed plans (PDF)",
     "Owner/Builder Form (if owner pulls permit) or Contractor Information Sheet",
     "Accessory Structure Requirements checklist (PDF)"
    ],
    "src": "https://www.millcreekut.gov/165/Building-Department"
   },
   "fees": {
    "text": "Fee schedule not read. unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.millcreekut.gov/165/Building-Department"
   },
   "review": {
    "text": "It may take 14 business days before an initial plan review can be completed.",
    "src": "https://www.millcreekut.gov/165/Building-Department"
   },
   "inspections": {
    "text": "Request inspections online by 4:00 PM the business day before; none same-day, Fridays, weekends or holidays; concrete inspections need a specific time. Required list for sheds: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.millcreekut.gov/165/Building-Department"
   }
  }
 },
 {
  "key": "ut-salt-lake-holladay",
  "climate": {
   "snow": "site specific by elevation: min roof snow load 30 psf; ground 43 psf at 4,500 ft (46 at 4,750 ft; 54 at 5,000 ft)",
   "wind": "90 mph (3-sec); mostly Exposure B; Seismic Design Category D (E on some sites); (FAQ cites older IBC 2009 / ASCE 7-02 text - confirm current)",
   "frost_in": null,
   "src": "https://www.cityofholladay.com/departments/community_development/building_division/faqs.php"
  },
  "process": {
   "apply": {
    "text": "Submit plans through the Building Department permit technician (801-527-3890); plans are logged in and out through the technician.",
    "url": "https://www.cityofholladay.com/departments/community_development/building_division/faqs.php",
    "src": "https://www.cityofholladay.com/departments/community_development/building_division/faqs.php"
   },
   "zoning_step": {
    "text": "Plans are reviewed in order by Zoning, Engineering/Public Works, Building, then Fire.",
    "src": "https://www.cityofholladay.com/departments/community_development/building_division/faqs.php"
   },
   "docs": {
    "list": [
     "Plans per the Holladay Building Permit Submittal worksheet for accessory buildings"
    ],
    "src": "https://cms3.revize.com/revize/cityofholladay/Document%20Center/How%20Do%20I/Applications%20and%20Forms/Zoning/Holladay-Building-Permit-Submittal-worksheet_accessory-buildings.pdf"
   },
   "fees": {
    "text": "Based on project valuation (1997 Uniform Administrative Code Table 3-A); call the building department for fees.",
    "unverified": true,
    "src": "https://www.cityofholladay.com/departments/community_development/building_division/faqs.php"
   },
   "review": {
    "text": "First review takes a day or two up to ten working days.",
    "src": "https://www.cityofholladay.com/departments/community_development/building_division/faqs.php"
   },
   "inspections": {
    "text": "Required inspection list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.cityofholladay.com/departments/community_development/building_division/faqs.php"
   }
  }
 },
 {
  "key": "ut-davis-kaysville",
  "setbacks": {
   "side_ft": 1,
   "rear_ft": 1,
   "house_ft": null,
   "text": "17-31-2: no accessory building in any front yard or required side yard (so rear yard / outside required side yard). One-story detached under 200 sq ft: runoff may not drain to the neighbor. 200 sq ft or larger: permits required and at least 1 ft from the adjacent property line. Distance from the house and from a neighbor's house: unverified – confirm with the building dept",
   "src": "https://www.kaysville.gov/207/Accessory-Buildings",
   "neighbor_ft": null
  },
  "size": {
   "text": "17-31-2: accessory buildings together max 20% of lot area less the main building footprint; and no single accessory building over 10% of lot area or 3,000 sq ft, whichever is more restrictive; over 3,000 sq ft only by conditional use where allowed.",
   "src": "https://www.kaysville.gov/207/Accessory-Buildings"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.kaysville.gov/207/Accessory-Buildings"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.kaysville.gov/207/Accessory-Buildings"
   },
   "zoning_step": {
    "text": "Under 200 sq ft: no permit but zoning regulations (17-31-2) still apply. 200 sq ft and over: permit plus zoning compliance.",
    "src": "https://www.kaysville.gov/207/Accessory-Buildings"
   },
   "docs": {
    "list": [
     "Accessory Building/Addition/Carport checklist (see https://kaysville.gov/DocumentCenter/View/5227/Accessory-BuildingAdditionCarport-Checklist - contents not read)"
    ],
    "unverified": true,
    "src": "https://kaysville.gov/DocumentCenter/View/5227/Accessory-BuildingAdditionCarport-Checklist"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.kaysville.gov/207/Accessory-Buildings"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.kaysville.gov/207/Accessory-Buildings"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.kaysville.gov/207/Accessory-Buildings"
   }
  }
 },
 {
  "key": "ut-utah-highland",
  "permit": {
   "text": "Permit required for storage sheds over 200 sq ft and for sheds under 200 sq ft with more than one story. No permit: one-story detached storage-type shed 200 sq ft or smaller, not attached to a foundation and with no electrical, gas or plumbing running to it. Page dated 4/30/2026.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://highlandut.gov/DocumentCenter/View/9819/When-Do-I-Need-a-Building-Permit"
  },
  "setbacks": {
   "side_ft": 10,
   "rear_ft": 10,
   "house_ft": 6,
   "text": "Front 30 ft (or existing), rear 10 ft, side 10 ft, street side 20 ft, measured from the property line. At least 6 ft from the house (from the roof overhang). 3,000+ sq ft: rear 60 ft, side 20 ft.",
   "src": "https://highlandut.gov/DocumentCenter/View/9823/Accessory-Structure-Help-Sheet",
   "neighbor_ft": null
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://highlandut.gov/DocumentCenter/View/9819/When-Do-I-Need-a-Building-Permit"
  },
  "utilities": {
   "text": "Electrical, plumbing and mechanical work requires a permit; a shed with utilities is not exempt.",
   "src": "https://highlandut.gov/DocumentCenter/View/9819/When-Do-I-Need-a-Building-Permit"
  },
  "process": {
   "apply": {
    "text": "Online through My City Inspect (per Highland building page).",
    "url": "https://highlandut.gov/DocumentCenter/View/9819/When-Do-I-Need-a-Building-Permit",
    "src": "https://highlandut.gov/DocumentCenter/View/9819/When-Do-I-Need-a-Building-Permit"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://highlandut.gov/DocumentCenter/View/9819/When-Do-I-Need-a-Building-Permit"
   },
   "docs": {
    "list": [
     "Accessory Structure Help Sheet requirements (plans stamped and signed if prepared by architect/engineer)"
    ],
    "src": "https://highlandut.gov/DocumentCenter/View/9823/Accessory-Structure-Help-Sheet"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://highlandut.gov/DocumentCenter/View/9819/When-Do-I-Need-a-Building-Permit"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://highlandut.gov/DocumentCenter/View/9819/When-Do-I-Need-a-Building-Permit"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://highlandut.gov/DocumentCenter/View/9819/When-Do-I-Need-a-Building-Permit"
   }
  }
 },
 {
  "key": "ut-davis-west-point",
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 3,
   "house_ft": 5,
   "text": "Rear setback by wall height: 0-10 ft wall = 3 ft, 10-18 ft = 5 ft, 18-25 ft = 10 ft. Side (rear-yard buildings): 5 ft. 5 ft from the house; 15 ft from a house on an adjacent lot.",
   "src": "https://westpoint.municipal.codes/WPCC/17.70.030",
   "neighbor_ft": 15
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.westpointutah.gov/departments/building"
  },
  "process": {
   "apply": {
    "text": "Online through City Inspect: create an account, then use the online permit application; instructions in the Building Portal Process PDF. Questions: 801-776-0970. Accessory buildings under 200 sq ft use a separate (smaller) application.",
    "url": "https://www.westpointutah.gov/departments/building",
    "src": "https://www.westpointutah.gov/departments/building"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.westpointutah.gov/departments/building"
   },
   "docs": {
    "list": [
     "City Inspect account and online permit application",
     "Plans: unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.westpointutah.gov/departments/building"
   },
   "fees": {
    "text": "Permit fees vary (valuation, square footage, size or number of inspections); call 801-776-0970 for an estimate. Pay on the online portal after invoice (card incurs a 3% service charge; e-check allowed). North Davis Fire District impact fees are paid directly to NDFD before submitting.",
    "src": "https://www.westpointutah.gov/departments/building"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.westpointutah.gov/departments/building"
   },
   "inspections": {
    "text": "Request inspections through City Inspect (Inspection Request link). Required list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.westpointutah.gov/departments/building"
   }
  }
 },
 {
  "key": "ut-rich-garden-city",
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.gardencityutah.gov/code"
  },
  "process": {
   "apply": {
    "text": "Garden City permit portal (iWorQ): https://gardencityut.portal.iworq.net/portalhome/gardencityut. Town office (435) 946-2901, 69 N Paradise Parkway.",
    "url": "https://gardencityut.portal.iworq.net/portalhome/gardencityut",
    "src": "https://gardencityut.portal.iworq.net/portalhome/gardencityut"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.gardencityutah.gov/code"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.gardencityutah.gov/code"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://gardencityut.portal.iworq.net/portalhome/gardencityut"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://gardencityut.portal.iworq.net/portalhome/gardencityut"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://gardencityut.portal.iworq.net/portalhome/gardencityut"
   }
  }
 },
 {
  "key": "ut-salt-lake-west-valley-city",
  "city": "West Valley City",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "WEST VALLEY CITY",
   "WEST VALLEY",
   "WVC"
  ],
  "dept": {
   "name": "West Valley City Building Inspection Division",
   "phone": "801-963-3283 (Planning & Zoning 801-963-3312)",
   "address": "3600 S Constitution Blvd, West Valley City, UT 84119 (Mon-Thu 7-6)",
   "url": "https://www.wvc-ut.gov/government/department_list/community_development/building_inspections/index.php"
  },
  "permit": {
   "text": "Building permit required for a detached structure over 200 sq ft of floor area. One-story detached accessory structure of 200 sq ft or less: no building permit, but Planning & Zoning (801-963-3312) must approve the location. Any fixed electrical, gas or plumbing work needs a permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.wvc-ut.gov/government/department_list/community_development/building_inspections/repairs_not_requiring_permits.php"
  },
  "setbacks": {
   "side_ft": 1,
   "rear_ft": 1,
   "house_ft": 3,
   "neighbor_ft": null,
   "text": "Code 7-6-204(2): in the rear yard, within 1 ft of side and rear lines if: 3 ft from the rear of the dwelling, not on an easement, max 25% of the rear yard; on corner/double-frontage lots not within 20 ft of a street unless a sound wall separates it. Height-based: 14 ft tall at the minimum setback, plus 1 ft of setback per extra foot of height. Side yard (7-6-204(3)): normal side setback from 7-6-202 (8-10 ft typical), except one building per lot under 120 sq ft may be 1 ft from the side line and the dwelling (not street side; no metal exterior). Distance to a neighbor's house: unverified – confirm with the building dept.",
   "src": "https://westvalleycity.municipal.codes/Code/7-6-204"
  },
  "height": {
   "max_ft": 20,
   "text": "7-6-202 table: accessory buildings max 20 ft and one story (12 ft in the RMH zone). 7-6-204(2)(e): 14 ft at minimum setback, +1 ft setback for each foot above, max 20 ft.",
   "src": "https://westvalleycity.municipal.codes/Code/7-6-202"
  },
  "size": {
   "text": "7-6-204(2)(c): accessory buildings may cover at most 25% of the rear yard (in the 1-ft-setback option). Other caps: unverified – confirm with the building dept.",
   "src": "https://westvalleycity.municipal.codes/Code/7-6-204"
  },
  "engineering": {
   "text": "City plan-review pages do not state a stamped-plan trigger for sheds. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.wvc-ut.gov/government/department_list/community_development/building_inspections/index.php"
  },
  "utilities": {
   "text": "Adding electrical circuits, outlets, gas or plumbing requires a permit with inspection even for a shed otherwise exempt.",
   "src": "https://www.wvc-ut.gov/government/department_list/community_development/building_inspections/permit_requirements/index.php"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.wvc-ut.gov/government/department_list/community_development/building_inspections/index.php"
  },
  "special": [
   {
    "text": "Approval from utility companies is required for any accessory building that encroaches on a utility easement.",
    "src": "https://www.wvc-ut.gov/government/department_list/community_development/planning_zoning/planning_zoning_faqs.php"
   }
  ],
  "process": {
   "apply": {
    "text": "Permit purchased from the Building Inspection Division at City Hall (online option unverified – confirm with the building dept).",
    "unverified": true,
    "src": "https://www.wvc-ut.gov/government/department_list/community_development/building_inspections/permit_requirements/index.php"
   },
   "zoning_step": {
    "text": "Planning & Zoning (801-963-3312) approves the location even when no building permit is needed; zoning is looked up on the city's interactive map; setbacks/heights in Zoning Ordinance 7-6-202 to 7-6-204.",
    "src": "https://www.wvc-ut.gov/government/department_list/community_development/planning_zoning/planning_zoning_faqs.php"
   },
   "docs": {
    "text": "Shed submittal checklist not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.wvc-ut.gov/government/department_list/community_development/building_inspections/index.php"
   },
   "fees": {
    "text": "Fee schedule not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.wvc-ut.gov/government/department_list/community_development/building_inspections/index.php"
   },
   "review": {
    "text": "Plan review time for residential remodel, garage and shed plans: 3 to 5 days.",
    "src": "https://www.wvc-ut.gov/government/department_list/community_development/building_inspections/index.php"
   },
   "inspections": {
    "text": "Inspection requests can usually be accommodated within 24 hours. Field inspections Mon-Thu, first 8 AM, last 4:30 PM. Required shed inspections: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.wvc-ut.gov/government/department_list/community_development/building_inspections/index.php"
   }
  }
 },
 {
  "key": "ut-salt-lake-taylorsville",
  "city": "Taylorsville",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "TAYLORSVILLE"
  ],
  "dept": {
   "name": "Taylorsville Building Department",
   "phone": "801-955-2030 (Building Official line per city handout); coordinator 801-918-6414",
   "url": "https://www.taylorsvilleut.gov/government/building-department"
  },
  "permit": {
   "text": "Building permit required for a residential accessory structure with more than 200 sq ft of floor area or more than one story (City Code 13.11.020(B)). 200 sq ft or less and one story: no building permit; zoning rules still apply. Any electrical, gas, mechanical or plumbing work needs a permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://codelibrary.amlegal.com/codes/taylorsvilleut/latest/taylorsville_ut/0-0-0-5935"
  },
  "setbacks": {
   "side_ft": 3,
   "rear_ft": 3,
   "house_ft": 6,
   "neighbor_ft": 6,
   "text": "Code 13.11.020, lots under 15,000 sq ft: 3 ft from side and rear lines (fire-rated walls needed under 5 ft); at least 6 ft from the main building and from any other building on the same or adjacent property; side-yard structures must be 10 ft behind the front of the house. Larger lots: unverified – confirm with the building dept. Eaves may not encroach more than 4 in into the setback.",
   "src": "https://codelibrary.amlegal.com/codes/taylorsvilleut/latest/taylorsville_ut/0-0-0-5935"
  },
  "height": {
   "max_ft": 16,
   "text": "Lots under 15,000 sq ft: permitted use max 16 ft in the rear yard and 12 ft in a side yard; up to 20 ft (rear) / 16 ft (side) as an administrative conditional use with design review. Measured to the roof peak.",
   "src": "https://codelibrary.amlegal.com/codes/taylorsvilleut/latest/taylorsville_ut/0-0-0-5935"
  },
  "size": {
   "text": "Lots under 15,000 sq ft: all accessory structures combined max 25% of the rear (or side) yard area; one rear-yard structure max 576 sq ft and one side-yard structure max 200 sq ft as permitted uses (larger by administrative conditional use). No separate utility meters for accessory structures.",
   "src": "https://codelibrary.amlegal.com/codes/taylorsvilleut/latest/taylorsville_ut/0-0-0-5935"
  },
  "engineering": {
   "text": "City says anyone competent may prepare plans for most residential projects up to 3,000 sq ft, but 'some designs, sizes or types of buildings will require a design professional'; shed trigger not stated. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.taylorsvilleut.gov/government/building-department"
  },
  "utilities": {
   "text": "Separate utility meters (electric, water, sewer, gas) are not permitted for accessory structures (13.11.020(D)(10)). Electrical work needs a building permit.",
   "src": "https://codelibrary.amlegal.com/codes/taylorsvilleut/latest/taylorsville_ut/0-0-0-5935"
  },
  "climate": {
   "snow": "28 psf ground snow load",
   "wind": "115 mph, Exposure B; seismic D2",
   "frost_in": 30,
   "src": "https://www.taylorsvilleut.gov/government/building-department"
  },
  "special": [
   {
    "text": "Exterior materials: at minimum aluminum or vinyl siding/fascia/soffit; brick, stone, stucco, fiber cement, exterior-grade wood are also acceptable; colors compatible with the house. Easement encroachment needs written release from utilities.",
    "src": "https://codelibrary.amlegal.com/codes/taylorsvilleut/latest/taylorsville_ut/0-0-0-5935"
   }
  ],
  "process": {
   "apply": {
    "text": "Submit a building permit application to the Taylorsville Building Department (online portal unverified – confirm with the building dept).",
    "unverified": true,
    "src": "https://www.taylorsvilleut.gov/government/building-department"
   },
   "zoning_step": {
    "text": "Community Development Department answers allowable size, location and height questions; an administrative conditional use (design review) applies to taller/larger sheds.",
    "src": "https://codelibrary.amlegal.com/codes/taylorsvilleut/latest/taylorsville_ut/0-0-0-5935"
   },
   "docs": {
    "list": [
     "Plans showing structural details, floor plan, plumbing/electrical devices (examples on the city's standard details page)",
     "Written easement release from utility holders if the structure encroaches an easement"
    ],
    "src": "https://www.taylorsvilleut.gov/government/building-department"
   },
   "fees": {
    "text": "Fee schedule not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.taylorsvilleut.gov/government/building-department"
   },
   "review": {
    "text": "Expect at most 10 business days for plan review; resubmitting plans resets the clock.",
    "src": "https://www.taylorsvilleut.gov/government/building-department"
   },
   "inspections": {
    "text": "Inspections run 9 a.m. to 4 p.m. Mon-Fri. Required shed inspections: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.taylorsvilleut.gov/government/building-department"
   }
  }
 },
 {
  "key": "ut-salt-lake-west-jordan",
  "city": "West Jordan",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "WEST JORDAN"
  ],
  "dept": {
   "name": "West Jordan Building & Safety Division",
   "phone": "801-569-5050 (Planning & Zoning 801-569-5060)",
   "address": "8000 S Redwood Rd, West Jordan, UT 84088 (Mon-Fri 8-5)",
   "url": "https://www.westjordan.utah.gov/community-development/building-and-safety/"
  },
  "permit": {
   "text": "Building permit required if the accessory structure has more than 200 sq ft of floor area, OR is 17 ft tall or taller, OR has utilities (water, power, gas) hooked up. Smaller, shorter, no-utility sheds need no permit but must still meet the placement rules.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "exempt_max_height_ft": 17,
   "src": "https://www.westjordan.utah.gov/accessory-structure-brochure/"
  },
  "setbacks": {
   "side_ft": 8,
   "rear_ft": 3,
   "house_ft": 6,
   "neighbor_ft": null,
   "text": "Structures needing a permit: 6 ft from the house; rear yard 3 ft from side and rear lines; interior side yard 8 ft from the side line; corner side yard 20 ft (and 3 ft rear). Add 1 ft of setback per foot of height over 17 ft. No structure in a front yard. Structures NOT needing a permit: no setback from rear/interior side lines or the house, 8 ft from a corner side line, and 3 ft clear path from front to rear yard in side yards. No building over a platted easement without a recorded release. Distance to a neighbor's house: unverified – confirm with the building dept (only animal shelters, 40 ft).",
   "src": "https://www.westjordan.utah.gov/accessory-structure-brochure/"
  },
  "height": {
   "max_ft": 20,
   "text": "Accessory structures may not be taller than 20 ft, measured from the underside of the highest point under the soffit to finished grade.",
   "src": "https://www.westjordan.utah.gov/accessory-structure-brochure/"
  },
  "size": {
   "text": "An accessory structure may not occupy more than 20% of the yard it is in (interior side-yard-only structures excepted). House + garage + decks + accessory buildings combined: no more than 35-40% of the lot (see zoning map). Accessory structure must be smaller than the house footprint (non-agricultural zones). A house must exist first.",
   "src": "https://www.westjordan.utah.gov/accessory-structure-brochure/"
  },
  "engineering": {
   "text": "Application needs a site plan and construction drawings; a stamped-plan size trigger is not stated in the brochure. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.westjordan.utah.gov/accessory-structure-brochure/"
  },
  "utilities": {
   "text": "Any structure with utility services (water, power, gas) hooked up needs a building permit regardless of size.",
   "src": "https://www.westjordan.utah.gov/accessory-structure-brochure/"
  },
  "climate": {
   "snow": "site-specific ground snow load from utahsnowload.usu.edu (residential)",
   "wind": "105 mph (3-sec gust), residential; exposure assumed C",
   "frost_in": 30,
   "src": "https://www.westjordan.utah.gov/community-development/building-and-safety/design-criteria/"
  },
  "process": {
   "apply": {
    "text": "City permit portal: create an account, '+ New Application', choose Building & Safety, attach plans and submit. Also available at the Development office at City Hall.",
    "url": "https://www.westjordan.utah.gov/permit-portal-guide/",
    "src": "https://www.westjordan.utah.gov/permit-portal-guide/"
   },
   "zoning_step": {
    "text": "Planning & Zoning (801-569-5060) reviews placement together with the building permit (Building and Planning reviews run in the same initial review).",
    "src": "https://www.westjordan.utah.gov/permit-portal-guide/"
   },
   "docs": {
    "list": [
     "Building permit application",
     "Site plan",
     "Construction drawings for the structure",
     "Recorded easement release if building over a platted easement"
    ],
    "src": "https://www.westjordan.utah.gov/accessory-structure-brochure/"
   },
   "fees": {
    "text": "Fee schedule not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.westjordan.utah.gov/permit-portal-guide/"
   },
   "review": {
    "text": "Residential projects: allow up to 10 business days for the initial review by Building and Planning; corrections come back by email through the portal.",
    "src": "https://www.westjordan.utah.gov/permit-portal-guide/"
   },
   "inspections": {
    "text": "Inspection scheduling and required shed inspections not read; call 801-569-5050. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.westjordan.utah.gov/permit-portal-guide/"
   }
  }
 },
 {
  "key": "ut-salt-lake-draper",
  "city": "Draper",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "DRAPER"
  ],
  "dept": {
   "name": "Draper City Building Division",
   "phone": "(801) 576-6399",
   "email": "building@draperutah.gov",
   "address": "1020 E Pioneer Rd, Draper, UT 84020 (Mon-Fri 8-5)",
   "url": "https://www.draperutah.gov/business-development/building-and-renovating/building-permits/"
  },
  "permit": {
   "text": "Building permit threshold for sheds not stated on the city's permit page. City Code 9-10-040(A)(2) sorts accessory buildings at 200 sq ft of floor area (stricter zoning rules over 200), which matches the state 200 sq ft exemption, but the permit rule itself is unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://codelibrary.amlegal.com/codes/draperut/latest/draper_ut/0-0-0-31324"
  },
  "setbacks": {
   "side_ft": 10,
   "rear_ft": 10,
   "house_ft": 6,
   "neighbor_ft": 10,
   "text": "City Code 9-10-040(A) (residential zones): accessory buildings at least 6 ft from the main building and at least 10 ft from any dwelling or building on an adjoining lot; never in the required front yard; not forward of the main building's front wall plane. Over 200 sq ft: at least 10 ft from all property lines. 200 sq ft or under: no property-line setback is stated in this section (unverified – confirm with the building dept for any zone-specific rule). Corner lots use the main building's front yard setbacks.",
   "src": "https://codelibrary.amlegal.com/codes/draperut/latest/draper_ut/0-0-0-31324"
  },
  "height": {
   "max_ft": 12,
   "text": "9-10-040(A)(2): 200 sq ft or under: max 12 ft to the peak. Over 200 sq ft: walls max 15 ft, roof pitch max 12:12, max 25 ft to the peak from average finished grade.",
   "src": "https://codelibrary.amlegal.com/codes/draperut/latest/draper_ut/0-0-0-31324"
  },
  "size": {
   "text": "9-10-040(A)(1)(b): combined square footage of all detached accessory buildings max 8% of the total lot area. No separate water, sewer or gas meters for accessory buildings.",
   "src": "https://codelibrary.amlegal.com/codes/draperut/latest/draper_ut/0-0-0-31324"
  },
  "engineering": {
   "text": "No stamped-plan trigger for sheds found; the Building Division reviews plans submitted digitally. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.draperutah.gov/business-development/building-and-renovating/building-permits/"
  },
  "utilities": {
   "text": "Electrical permit rule for sheds not found (separate utility meters are prohibited). unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://codelibrary.amlegal.com/codes/draperut/latest/draper_ut/0-0-0-31324"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.draperutah.gov/business-development/building-and-renovating/building-permits/"
  },
  "process": {
   "apply": {
    "text": "Online through the city Building Services Portal (create an account; follow the checklist that appears when starting an application).",
    "url": "https://www.draperutah.gov/business-development/building-and-renovating/building-permits/",
    "src": "https://www.draperutah.gov/business-development/building-and-renovating/building-permits/"
   },
   "zoning_step": {
    "text": "Planning Office (801-576-6399, planning@draperutah.gov) confirms zoning; approvals from outside agencies and city departments are required at application.",
    "src": "https://www.draperutah.gov/business-development/building-and-renovating/building-permits/"
   },
   "docs": {
    "list": [
     "Digital plans unlocked for commenting (locked files are returned unreviewed)",
     "All required approvals from outside agencies and Draper departments",
     "Checklist items shown in the portal at application"
    ],
    "src": "https://www.draperutah.gov/business-development/building-and-renovating/building-permits/"
   },
   "fees": {
    "text": "Fee schedule not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.draperutah.gov/business-development/building-and-renovating/building-permits/"
   },
   "review": {
    "text": "Review time not stated. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.draperutah.gov/business-development/building-and-renovating/building-permits/"
   },
   "inspections": {
    "text": "Look up and request inspections in the online portal. Required shed inspections: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.draperutah.gov/business-development/building-and-renovating/building-permits/"
   }
  }
 },
 {
  "key": "ut-salt-lake-herriman",
  "city": "Herriman",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "HERRIMAN"
  ],
  "dept": {
   "name": "Herriman City Building Department",
   "phone": "801-446-5327 (Planning 801-446-5323 / 801-727-0914)",
   "email": "planning@herriman.gov",
   "address": "5355 W Herriman Main St, Herriman, UT 84096 (Mon-Fri 7:30-5:30)",
   "url": "https://www.herriman.gov/building"
  },
  "permit": {
   "text": "No building permit for a one-story detached garage, shed, playhouse or pergola of 200 sq ft or less (electrical, heating or plumbing added still needs its own permit). Over 200 sq ft: building permit and inspections required. Contact Planning for a conceptual plan review before buying plans or materials.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.herriman.gov/detached-structures"
  },
  "setbacks": {
   "side_ft": 1,
   "rear_ft": 1,
   "house_ft": 0,
   "neighbor_ft": 2,
   "text": "Code 10-34 chart: up to 200 sq ft: 1 ft min from side/rear lines in the rear yard, 0 ft from the house, 0 ft from another accessory building, 2 ft from a neighbor's building over 200 sq ft if under 8 ft tall (4 ft if taller). 201-400 sq ft: 3 ft side/rear if 16 ft or lower, 5 ft from the house, 6 ft from other buildings. Add 1 ft of side/rear setback per foot of height over 16 ft. Street side yard: 1 ft if 8 ft or lower, else match the house. In front, at least 5 ft behind the house's front. CONFLICT: the city Building page says no structure of any size may be closer than 3 ft to a property line or 6 ft to another structure including the house; confirm which applies to a shed of 200 sq ft or less.",
   "src": "https://herriman.municipalcodeonline.com/book/print?name=CHAPTER_10-34_ACCESSORY_BUILDINGS_AND_STRUCTURES&type=ordinances"
  },
  "height": {
   "max_ft": 16,
   "text": "Code 10-34 chart: 16 ft max on lots up to 10,000 sq ft (and for sheds up to 200 sq ft on all lots); 401+ sq ft buildings on lots 10,001-21,780 sq ft: 25 ft or the house height, whichever is less; lots 21,781+ sq ft: up to 30 ft.",
   "src": "https://herriman.municipalcodeonline.com/book/print?name=CHAPTER_10-34_ACCESSORY_BUILDINGS_AND_STRUCTURES&type=ordinances"
  },
  "size": {
   "text": "Max total accessory coverage by lot size: up to 6,000 sq ft lot: 15% of rear yard or 75% of house footprint (lesser); 6,001-11,000: 25% / 75%; 11,001-21,780: 25% / 80%; 21,781-43,560: 40% / 125%; over 43,560: 40% of side and rear yards. Rear yard is measured from the rear wall plane of the house.",
   "src": "https://herriman.municipalcodeonline.com/book/print?name=CHAPTER_10-34_ACCESSORY_BUILDINGS_AND_STRUCTURES&type=ordinances"
  },
  "engineering": {
   "text": "If the structure is larger than 800 sq ft, stamped engineering from a Utah licensed Structural Engineer is required with the plans. 800 sq ft or smaller: no stamp stated by the city. ShedPro policy is stricter: over 200 sq ft needs engineer-stamped plans.",
   "src": "https://www.herriman.gov/detached-structures"
  },
  "utilities": {
   "text": "A shed of 200 sq ft or less that gets electrical, heating or plumbing needs an Electrical/Mechanical/Plumbing permit.",
   "src": "https://www.herriman.gov/detached-structures"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.herriman.gov/detached-structures"
  },
  "special": [
   {
    "text": "Appearance (10-34-4): structures 200 sq ft or larger need street-facing facades to match the house or use stucco, fiber cement siding, brick, cedar shake or stone; other sides may be prefinished painted metal. Galvanized/reflective roofing, exposed plywood or particle board and canvas are prohibited. At least one window, door or skylight on each street-visible elevation.",
    "src": "https://herriman.municipalcodeonline.com/book/print?name=CHAPTER_10-34_ACCESSORY_BUILDINGS_AND_STRUCTURES&type=ordinances"
   }
  ],
  "process": {
   "apply": {
    "text": "Fill out the online Permit Application Form and attach site plan and construction plans (Building Department 801-446-5327).",
    "url": "https://www.herriman.gov/detached-structures",
    "src": "https://www.herriman.gov/detached-structures"
   },
   "zoning_step": {
    "text": "Contact Planning (planning@herriman.gov, 801-727-0914) for conceptual plan review before purchasing plans; comply with zoning on setbacks, height, size and utility easements.",
    "src": "https://www.herriman.gov/detached-structures"
   },
   "docs": {
    "list": [
     "Online permit application",
     "Site plan",
     "Floor plan with outlets, lights, switches, dimensions",
     "Elevations of each side with height from lowest ground to the peak, plus a picture of the house and the colors/materials planned",
     "Section drawings of roof, trusses, walls, footings (fire-resistive wall detail if closer than 5 ft to a line)",
     "Stamped Utah structural engineer plans if over 800 sq ft"
    ],
    "src": "https://www.herriman.gov/detached-structures"
   },
   "fees": {
    "text": "Permit fees are based on the square footage (Detached Structures calculation form); call 801-446-5327 for an estimate. New Master Fee Schedule effective July 1, 2026. Dollar amount: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.herriman.gov/detached-structures"
   },
   "review": {
    "text": "Plan review takes approximately 10-15 working days, then corrections if needed; permit issues after approval and payment.",
    "src": "https://www.herriman.gov/detached-structures"
   },
   "inspections": {
    "text": "Call 801-446-5327 at least one business day ahead (before 4:00 p.m.); the city has a Required Inspections list for detached structures (not read here).",
    "src": "https://www.herriman.gov/detached-structures"
   }
  }
 },
 {
  "key": "ut-salt-lake-cottonwood-heights",
  "city": "Cottonwood Heights",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "COTTONWOOD HEIGHTS"
  ],
  "dept": {
   "name": "Cottonwood Heights Community & Economic Development (Building)",
   "phone": "(801) 944-7000 (permit costs 801-944-7062)",
   "address": "2277 Bengal Blvd, Cottonwood Heights, UT 84121 (Mon-Thu 7-5)",
   "url": "https://www.cottonwoodheights.utah.gov/city-services/building-permits"
  },
  "permit": {
   "text": "Building permit required for all construction except one-story detached accessory buildings LESS than 200 sq ft that meet setback and height requirements (note: 'less than', not 'up to'). Zoning review applies to all.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://www.cottonwoodheights.utah.gov/city-services/building-permits"
  },
  "setbacks": {
   "side_ft": 3,
   "rear_ft": 3,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "Code 19.76.030: accessory buildings only in the rear yard (not in front, side or corner-side yards unless the zone allows). Setback from property lines by height: up to 14 ft = 3 ft; 15 ft = 4; 16 ft = 5; 17 ft = 6; 18 ft = 7; 19 ft = 8; 20 ft = 9. Distance from the house and from a neighbor's house: unverified – confirm with the building dept (6 ft is required only for a detached ADU).",
   "src": "https://cottonwoodheights.municipalcodeonline.com/book/print?name=19.76_Supplementary_And_Qualifying_Rules_And_Regulations&type=ordinances"
  },
  "height": {
   "max_ft": 20,
   "text": "19.76.030: no accessory building over 20 ft; each foot over 14 ft adds 1 ft of setback.",
   "src": "https://cottonwoodheights.municipalcodeonline.com/book/print?name=19.76_Supplementary_And_Qualifying_Rules_And_Regulations&type=ordinances"
  },
  "size": {
   "text": "19.76.030: all accessory buildings combined max 25% of the rear yard; each accessory building's floor area max 70% of the primary structure's floor area (non-rural residential zones). Accessory building may not be built before the main building.",
   "src": "https://cottonwoodheights.municipalcodeonline.com/book/print?name=19.76_Supplementary_And_Qualifying_Rules_And_Regulations&type=ordinances"
  },
  "engineering": {
   "text": "City plan pages for accessory buildings not read; stamped-plan trigger for sheds not found. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.cottonwoodheights.utah.gov/city-services/building-permits"
  },
  "utilities": {
   "text": "Separate electrical permit rule not found. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.cottonwoodheights.utah.gov/city-services/building-permits"
  },
  "climate": {
   "snow": "USU snow load study values; 43-57 psf ground snow cited for drifting",
   "wind": "unverified – confirm with the building dept",
   "frost_in": 30,
   "src": "https://www.cottonwoodheights.utah.gov/city-services/building/codes-and-standards"
  },
  "process": {
   "apply": {
    "text": "Online applications only (Building Permit Application on the city's permit page). Plans must be uploaded with the application; oversized plans can be emailed to the permits team.",
    "url": "https://www.cottonwoodheights.utah.gov/city-services/building-permits",
    "src": "https://www.cottonwoodheights.utah.gov/city-services/building-permits"
   },
   "zoning_step": {
    "text": "Zoning review is part of the permit; zoning review fees and impact fees may apply. Check the zone's setbacks in the zoning ordinance.",
    "src": "https://www.cottonwoodheights.utah.gov/city-services/building-permits"
   },
   "docs": {
    "list": [
     "Online building permit application with plans uploaded",
     "Plans per the city's 'Accessory buildings' plan requirement sheet (not read)",
     "Owner-Builder Certification if the owner builds",
     "Storm water review checklist and construction mitigation plan (listed for most permits)"
    ],
    "src": "https://www.cottonwoodheights.utah.gov/city-services/building-permits"
   },
   "fees": {
    "text": "Permit fee is set by construction cost valuation (call 801-944-7062 for an estimate); extra zoning review and impact fees per the fee schedule. Initial fees are paid online by emailed link, phone or in person.",
    "src": "https://www.cottonwoodheights.utah.gov/city-services/building-permits"
   },
   "review": {
    "text": "After payment, 5 to 7 business days to process and distribute; first plan review targeted within 7 business days (state code allows 14 business days per review).",
    "src": "https://www.cottonwoodheights.utah.gov/city-services/building-permits"
   },
   "inspections": {
    "text": "Inspection requests Mon-Thu only; Monday requests due by 3 p.m. the preceding Thursday. Details on the city's Inspection Requests page.",
    "src": "https://www.cottonwoodheights.utah.gov/city-services/building-permits"
   }
  }
 },
 {
  "key": "ut-salt-lake-midvale",
  "city": "Midvale",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "MIDVALE"
  ],
  "dept": {
   "name": "Midvale City Building & Safety",
   "phone": "801-567-7200 ext. 1016",
   "address": "7505 S Holden St, Midvale, UT (Mon-Thu 8-6)",
   "url": "https://midvale.utah.gov/government/departments/community_development/building___safety.php"
  },
  "permit": {
   "text": "Permit required to construct any structure except accessory structures of 200 sq ft or less that have no utilities. A shed with utilities needs a permit at any size.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://midvale.utah.gov/government/departments/community_development/building_and_safety_-_frequently_asked_questions.php"
  },
  "setbacks": {
   "side_ft": 2,
   "rear_ft": 2,
   "house_ft": 6,
   "neighbor_ft": null,
   "text": "Code 17-7-1.8: at least 6 ft from the main building; rear or side yard only (corner-lot exception exists); 2 ft from rear and side lot lines including eaves. No minimum setback if: no openings on the side facing the line, roof drainage stays on the lot, 1-hour fire-rated walls, and not on a utility easement. Distance from a neighbor's house: unverified – confirm with the building dept.",
   "src": "https://midvale.municipal.codes/Code/17-7-1.8"
  },
  "height": {
   "max_ft": 20,
   "text": "17-7-1.8(D)-(E): max 20 ft for a pitched roof, 16 ft for a flat roof; one to one and one-half stories.",
   "src": "https://midvale.municipal.codes/Code/17-7-1.8"
  },
  "size": {
   "text": "17-7-1.8(F): cumulative area of all unoccupied accessory structures (and any external ADU) max is the larger of 900 sq ft or 13% of the lot area.",
   "src": "https://midvale.municipal.codes/Code/17-7-1.8"
  },
  "engineering": {
   "text": "No stamped-plan trigger for sheds found; all construction must meet the building code. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://midvale.municipal.codes/Code/17-7-1.8"
  },
  "utilities": {
   "text": "A separate electrical, gas, sewer or water service is not allowed for an unoccupied accessory structure (17-7-1.8(G)). A shed with utilities is not exempt from a building permit.",
   "src": "https://midvale.municipal.codes/Code/17-7-1.8"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://midvale.utah.gov/government/departments/community_development/building___safety.php"
  },
  "process": {
   "apply": {
    "text": "All building permit requests must be submitted online (one universal building permit application). Note: the city's page says the online application system was temporarily unavailable when checked; call 801-567-7200 ext. 1016.",
    "url": "https://midvale.utah.gov/government/departments/community_development/building___safety.php",
    "src": "https://midvale.utah.gov/government/departments/community_development/building___safety.php"
   },
   "zoning_step": {
    "text": "Size, location and height rules are in the zoning code (17-7-1.8); questions to the department at 801-567-7200 ext. 1016.",
    "src": "https://midvale.utah.gov/government/departments/community_development/building_and_safety_-_frequently_asked_questions.php"
   },
   "docs": {
    "text": "Document checklist not read (there is a 'Building Permit Helpful Information' sheet on the city page). unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://midvale.utah.gov/government/departments/community_development/building___safety.php"
   },
   "fees": {
    "text": "Fees vary with project type and scope; see the city's fee schedule. Shed amount: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://midvale.utah.gov/government/departments/community_development/building_and_safety_-_frequently_asked_questions.php"
   },
   "review": {
    "text": "Review time not stated. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://midvale.utah.gov/government/departments/community_development/building___safety.php"
   },
   "inspections": {
    "text": "Inspection requests online, Mon-Thu 8 a.m.-3 p.m., at least 24 hours ahead; inspections occur between 8:00 a.m. and 3:00 p.m. Required shed inspections: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://midvale.utah.gov/government/departments/community_development/building___safety.php"
   }
  }
 },
 {
  "key": "ut-salt-lake-south-salt-lake",
  "city": "South Salt Lake",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "SOUTH SALT LAKE",
   "S SALT LAKE"
  ],
  "dept": {
   "name": "South Salt Lake Community Development (Building Permits)",
   "phone": "801-483-6032 (inspections)",
   "address": "220 E Morris Ave, South Salt Lake, UT",
   "url": "https://sslc.gov/640/Apply-for-a-Building-Permit"
  },
  "permit": {
   "text": "City says 'All construction projects require a building permit' and most projects, including new construction and electrical/plumbing/mechanical work. No shed exemption stated on the pages read; the state IRC exempts one-story sheds of 200 sq ft or less, but unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://sslc.gov/640/Apply-for-a-Building-Permit"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (zoning code is on Municode, Title 17; not readable by our tools).",
   "unverified": true,
   "src": "https://library.municode.com/ut/south_salt_lake"
  },
  "height": {
   "text": "Zoning height cap for accessory buildings not read. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://library.municode.com/ut/south_salt_lake"
  },
  "size": {
   "text": "Accessory size/lot coverage not read. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://library.municode.com/ut/south_salt_lake"
  },
  "engineering": {
   "text": "City may ask for plans printed 12x36 for wet stamps during permit review; stamp trigger for sheds not stated. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://sslc.gov/640/Apply-for-a-Building-Permit"
  },
  "utilities": {
   "text": "Electrical permit rule for sheds not read. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.sslc.gov/m/faq?cat=25"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://sslc.gov/640/Apply-for-a-Building-Permit"
  },
  "process": {
   "apply": {
    "text": "Online Building Permit Portal (account required); gather documents first.",
    "url": "https://sslc.gov/640/Apply-for-a-Building-Permit",
    "src": "https://sslc.gov/640/Apply-for-a-Building-Permit"
   },
   "zoning_step": {
    "text": "Planning & Zoning reviews land-use compliance; the city starts larger entitlements with a pre-development consultation. Shed-specific zoning step: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.sslc.gov/216/Planning-Zoning"
   },
   "docs": {
    "list": [
     "Property Owner Affidavit, signed and notarized (required)",
     "Digital design drawings (required)",
     "Site plans (required)",
     "Civil plans, DOPL contractor license, other related documents (recommended)",
     "Owner Builder form if needed"
    ],
    "src": "https://sslc.gov/640/Apply-for-a-Building-Permit"
   },
   "fees": {
    "text": "Plan check fee invoice paid after intake acceptance; remaining permit fees invoiced after reviews and paid before issuance. Amounts: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://sslc.gov/640/Apply-for-a-Building-Permit"
   },
   "review": {
    "text": "Complete applications are reviewed with comments within 15 business days; applications are valid for 180 days.",
    "src": "https://www.sslc.gov/m/faq?cat=25"
   },
   "inspections": {
    "text": "All building permits require an inspection; call 801-483-6032 to schedule.",
    "src": "https://www.sslc.gov/m/faq?cat=25"
   }
  }
 },
 {
  "key": "ut-salt-lake-bluffdale",
  "city": "Bluffdale",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "BLUFFDALE"
  ],
  "dept": {
   "name": "Bluffdale City Building Department",
   "phone": "801-849-9425 / 801-849-9414 / 801-849-9424 (inspections: call by 3:30 pm the business day before)",
   "email": "buildingpermitsubmittal@bluffdale.com",
   "address": "2222 W 14400 S, Bluffdale, UT 84065",
   "url": "https://www.bluffdale.gov/526/Building-Permits"
  },
  "permit": {
   "text": "The city's page on what is exempt was not readable; the state IRC exempts one-story detached accessory structures of 200 sq ft or less, but a Bluffdale source for it was not found. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.bluffdale.gov/526/Building-Permits"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Bluffdale City Code Title 11, chapter 11.160 and the zone chapters; not readable by our tools).",
   "unverified": true,
   "src": "https://bluffdale.gov/271/Land-Use-Ordinances"
  },
  "height": {
   "text": "unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://bluffdale.gov/271/Land-Use-Ordinances"
  },
  "size": {
   "text": "unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://bluffdale.gov/271/Land-Use-Ordinances"
  },
  "engineering": {
   "text": "City's residential plan review list requires structural calculations and plans stamped by a structural engineer for dwellings; for a shed it is not stated. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.bluffdale.gov/526/Building-Permits"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.bluffdale.gov/526/Building-Permits"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.bluffdale.gov/526/Building-Permits"
  },
  "process": {
   "apply": {
    "text": "Electronic only: email the application, plans and documents as separate PDFs, all in one email, to buildingpermitsubmittal@bluffdale.com.",
    "url": "https://www.bluffdale.gov/526/Building-Permits",
    "src": "https://www.bluffdale.gov/526/Building-Permits"
   },
   "zoning_step": {
    "text": "Architectural Review Committee letter if applicable; zoning check by Planning. Shed-specific: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.bluffdale.gov/526/Building-Permits"
   },
   "docs": {
    "list": [
     "Permit application",
     "Architectural Review Committee letter (if applicable)",
     "Utility Billing Service Agreement",
     "Public Improvement Bond / Landscape Agreement / Driveway Approach Standards",
     "Grading and Drainage Plan stamped by a civil engineer (residential plan review list)",
     "Construction plans including structural engineer's stamped plans, and stamped structural calculations (residential list; shed-specific list unverified – confirm with the building dept)",
     "SWPPP and Land Disturbance Permit before issuance"
    ],
    "src": "https://www.bluffdale.gov/526/Building-Permits"
   },
   "fees": {
    "text": "Fee schedule not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.bluffdale.gov/526/Building-Permits"
   },
   "review": {
    "text": "The page says a series of emails follows submission; time not stated. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.bluffdale.gov/526/Building-Permits"
   },
   "inspections": {
    "text": "Call 801-849-9425, 801-849-9414 or 801-849-9424 no later than 3:30 pm the business day before, with name, phone, inspection type, date, permit number and address.",
    "src": "https://www.bluffdale.gov/152/Building"
   }
  }
 },
 {
  "key": "ut-salt-lake-msd-unincorporated",
  "city": "Salt Lake County (MSD: Magna, Kearns, White City, Copperton, Emigration Canyon, unincorporated)",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "MAGNA",
   "KEARNS",
   "WHITE CITY",
   "COPPERTON",
   "EMIGRATION CANYON",
   "BRIGHTON",
   "UNINCORPORATED SALT LAKE COUNTY"
  ],
  "dept": {
   "name": "Greater Salt Lake Municipal Services District (MSD) Building Services",
   "phone": "(801) 927-0914; inspection hotline (385) 910-5830; Planning/Zoning 385-468-6700",
   "email": "inspections@msd.utah.gov (inspections)",
   "url": "https://www.msd.utah.gov/205/Building-Services"
  },
  "permit": {
   "text": "No building permit for a detached accessory structure LESS than 200 sq ft of floor area (120 sq ft commercial), one story, with no plumbing, mechanical or electrical; the location still needs Planning/Zoning approval. Permit required if over 200 sq ft, or any size if plumbing, mechanical or electrical is added.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://www.msd.utah.gov/373/Do-I-Need-a-Building-Permit"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (each community has its own zoning ordinance, linked from the MSD Zoning Ordinances page; Salt Lake County Title 19 is on Municode, not readable by our tools). Ask Planning/Zoning at 385-468-6700.",
   "unverified": true,
   "src": "https://www.msd.utah.gov/284/Zoning-Ordinances"
  },
  "height": {
   "text": "unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.msd.utah.gov/284/Zoning-Ordinances"
  },
  "size": {
   "text": "Salt Lake County R-1 zones cap the total square footage of accessory buildings (limit text cut off in our source). unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.msd.utah.gov/284/Zoning-Ordinances"
  },
  "engineering": {
   "text": "MSD requires stamped plans to be on site, printed full size, for inspections; the stamp trigger for sheds is not stated. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept.",
   "unverified": true,
   "src": "https://www.msd.utah.gov/205/Building-Services"
  },
  "utilities": {
   "text": "Adding or modifying plumbing, mechanical or electrical on any structure, regardless of size, requires a permit.",
   "src": "https://www.msd.utah.gov/373/Do-I-Need-a-Building-Permit"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.msd.utah.gov/205/Building-Services"
  },
  "process": {
   "apply": {
    "text": "Apply through the MSD 'Apply for a Permit' link on the Building Services page.",
    "url": "https://www.msd.utah.gov/205/Building-Services",
    "src": "https://www.msd.utah.gov/205/Building-Services"
   },
   "zoning_step": {
    "text": "Planning/Zoning (385-468-6700) must approve the location even for exempt structures; zoning is found on the MSD interactive map.",
    "src": "https://www.msd.utah.gov/373/Do-I-Need-a-Building-Permit"
   },
   "docs": {
    "text": "Document checklist not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.msd.utah.gov/205/Building-Services"
   },
   "fees": {
    "text": "Fee schedule not read. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.msd.utah.gov/205/Building-Services"
   },
   "review": {
    "text": "Review time not stated. unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://www.msd.utah.gov/205/Building-Services"
   },
   "inspections": {
    "text": "Call the Building Inspection Hotline (385) 910-5830 or email inspections@msd.utah.gov before 3:00 pm for next-business-day inspection; footing/foundation inspections can request a time between 8:30 and 3:00. Stamped plans must be on site printed full size.",
    "src": "https://www.msd.utah.gov/205/Building-Services"
   }
  }
 },
 {
  "key": "ut-cache-smithfield",
  "dept": {
   "name": "Smithfield City (zoning clearance) + Cache County Building Division (permit)",
   "phone": "Smithfield (435) 563-6226; Cache County Building (435) 755-1650 press 1",
   "email": "info@smithfieldutah.gov; cachecountyplanreview@gmail.com",
   "address": "Smithfield City, 96 S Main; Cache County Building, 179 N Main St Suite 305, Logan, UT 84321",
   "url": "https://smithfieldutah.gov/228/Building-Inspection-Resources"
  },
  "permit": {
   "text": "Smithfield Code 17.12.245: zoning clearance and building permit required for detached accessory structures, but neither is required for a detached accessory structure of LESS than 200 sq ft unless utilities are added (setbacks and other codes still apply). Cache County: shed over 200 sq ft needs a building permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://smithfield.municipalcodeonline.com/book/print?name=17.12_SUPPLEMENTARY_AND_QUALIFYING_REGULATIONS&type=ordinances"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 5,
   "house_ft": 10,
   "neighbor_ft": null,
   "text": "Code 17.56.050 (R-1): an accessory building located at least 10 ft behind the main building may have a 5 ft side yard and 5 ft rear yard; otherwise the normal side yard is 10 ft (R-1-10/12/20) and rear 30 ft. Corner lot street side 20 ft; corner lot rearing on the side yard of another lot: 10 ft rear. Accessory buildings may be in the rear yard. Distance from a neighbor's house: unverified – confirm with the building dept. Other zones (R-2, RM etc.) have their own rules.",
   "src": "https://smithfield.municipalcodeonline.com/book/print?name=17.56_R-1_SINGLE-FAMILY_RESIDENTIAL_ZONE&type=ordinances"
  },
  "height": {
   "max_ft": 20,
   "text": "17.56.040: accessory buildings may not be taller than the dwelling and never over 20 ft (R-1 zone).",
   "src": "https://smithfield.municipalcodeonline.com/book/print?name=17.56_R-1_SINGLE-FAMILY_RESIDENTIAL_ZONE&type=ordinances"
  },
  "size": {
   "text": "17.12.090: all accessory buildings in a residential zone combined may cover at most 25% of the rear yard. 17.12.150: a building with its accessory buildings may not cover more than 60% of the lot.",
   "src": "https://smithfield.municipalcodeonline.com/book/print?name=17.12_SUPPLEMENTARY_AND_QUALIFYING_REGULATIONS&type=ordinances"
  },
  "engineering": {
   "text": "Cache County (which issues Smithfield's building permits): building plans must include engineering calculations and an engineer's stamp (Electronic Plan Submission page). Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
   "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
  },
  "utilities": {
   "text": "Adding utilities removes the under-200 sq ft exemption from zoning clearance and permit (17.12.245). Cache County issues utility permits for panel work.",
   "src": "https://smithfield.municipalcodeonline.com/book/print?name=17.12_SUPPLEMENTARY_AND_QUALIFYING_REGULATIONS&type=ordinances"
  },
  "climate": {
   "snow": "roof snow load at least 35 psf in valley areas (100 psf canyons/mountains); check utahsnowload.usu.edu",
   "wind": "90 mph; seismic D",
   "frost_in": 30,
   "src": "https://www.cachecounty.gov/building/building-inspectors.html"
  },
  "process": {
   "apply": {
    "text": "Two steps. (1) Zoning clearance from Smithfield Planning. (2) Building permit from Cache County Building Division: email one PDF packet to cachecountyplanreview@gmail.com (no paper or partial applications).",
    "url": "https://cachecounty.gov/building/electronic-plan-submission.html",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "zoning_step": {
    "text": "Zoning clearance approved by Smithfield first; the approval letter goes with the county building permit application.",
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "docs": {
    "list": [
     "Completed Building Permit Application (parcel number, contractor license numbers, signed)",
     "Approved city zoning clearance and site plan",
     "Building plans (floor plan with dimensions, elevations of all four sides, electrical/plumbing/heating plans as applicable) - plans must include engineering calculations and an engineer's stamp (Electronic Plan Submission page)",
     "Owner/Builder Certification if the owner does the work",
     "Manual J&D only for dwellings with a furnace"
    ],
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "fees": {
    "text": "Permit cost depends on square footage and value, set after plan review; see the Building Fee Schedule adopted Nov 6, 2024 on the county FAQ page (amounts not read).",
    "unverified": true,
    "src": "https://cachecounty.gov/building/faq.html"
   },
   "review": {
    "text": "Review time not stated on the pages read.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "inspections": {
    "text": "Schedule at (435) 755-1650 press 1 at least 24 hours ahead (cut-off 4:00 PM prior business day; no same-day); project ready by 8:00 AM; concrete inspections must be flagged. Inspections only after the permit is paid. Required inspection list for sheds: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-inspections.html"
   }
  }
 },
 {
  "key": "ut-cache-hyde-park",
  "city": "Hyde Park",
  "county": "Cache",
  "state": "UT",
  "aliases": [
   "HYDE PARK"
  ],
  "dept": {
   "name": "Hyde Park City (zoning clearance) + Cache County Building Division (permit)",
   "phone": "Hyde Park: unverified – confirm with the building dept; Cache County Building (435) 755-1650 press 1",
   "email": "cachecountyplanreview@gmail.com",
   "address": "Hyde Park city office: unverified – confirm with the building dept",
   "url": "https://hosting.civiclinq.com/hydeparkut/books/municipal-code/12.110.050"
  },
  "permit": {
   "text": "Cache County: building permit for sheds over 200 sq ft. Hyde Park code classes accessory buildings: Standard under 200 sq ft; Class A 200 to under 450 sq ft; Class B 450 sq ft or more, or height 14 ft or more. City zoning clearance step: unverified – confirm with the building dept",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://hosting.civiclinq.com/hydeparkut/books/municipal-code/12.110.050"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 5,
   "house_ft": null,
   "neighbor_ft": 10,
   "text": "Hyde Park 12.110.050 accessory setbacks (A, R-2, R-1 zones): side 5 ft (2 ft with a firewall); rear 5 ft (2 ft with firewall) if the building is 6 ft or more behind the main building, Class B (450 sq ft+ or 14 ft+ tall) rear 10 ft at height 14 ft or more; if less than 6 ft behind the main building, same as main building; all: not closer than 10 ft to any dwelling on an adjacent lot. Front 30 ft. Corner lots: street side 20 ft. Distance from own house: unverified – confirm with the building dept. NOTE: text read from the Zoneomics mirror of Hyde Park's code; confirm against the official civiclinq code.",
   "src": "https://hosting.civiclinq.com/hydeparkut/books/municipal-code/12.110.050"
  },
  "height": {
   "max_ft": 25,
   "text": "12.110.050: accessory building max 25 ft (measured to average roof height, midpoint ridge to eave); Class B at 14 ft or more has bigger rear setback.",
   "src": "https://hosting.civiclinq.com/hydeparkut/books/municipal-code/12.110.050"
  },
  "size": {
   "text": "12.110.050: accessory buildings may cover at most 25% of the rear lot; lot coverage includes main and accessory buildings together. No other size cap read.",
   "src": "https://hosting.civiclinq.com/hydeparkut/books/municipal-code/12.110.050"
  },
  "engineering": {
   "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
   "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://cachecounty.gov/building/building-permit-applications.html"
  },
  "climate": {
   "snow": "roof snow load at least 35 psf in valley areas (100 psf canyons/mountains); check utahsnowload.usu.edu",
   "wind": "90 mph (IRC) / 115 mph ultimate (IBC); seismic D",
   "frost_in": 30,
   "src": "https://www.cachecounty.gov/building/building-inspectors.html"
  },
  "process": {
   "apply": {
    "text": "Two steps. (1) Zoning clearance from Hyde Park City. (2) Building permit from Cache County Building Division: email one PDF packet to cachecountyplanreview@gmail.com (no paper or partial applications).",
    "url": "https://cachecounty.gov/building/electronic-plan-submission.html",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "zoning_step": {
    "text": "Hyde Park city zoning clearance before the county permit (exact city steps: unverified – confirm with the building dept).",
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "docs": {
    "list": [
     "Completed Building Permit Application (parcel number, contractor license numbers, signed)",
     "Approved city zoning clearance and site plan",
     "Building plans (floor plan with dimensions, elevations, electrical/plumbing/heating plans as applicable) with engineering calculations and an engineer's stamp (Electronic Plan Submission page)",
     "Owner/Builder Certification if the owner does the work"
    ],
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "fees": {
    "text": "Permit cost depends on square footage and value, set after plan review; see the Building Fee Schedule adopted Nov 6, 2024 on the county FAQ page (amounts not read).",
    "unverified": true,
    "src": "https://cachecounty.gov/building/faq.html"
   },
   "review": {
    "text": "Review time not stated on the pages read.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "inspections": {
    "text": "Schedule at (435) 755-1650 press 1 at least 24 hours ahead (cut-off 4:00 PM prior business day; no same-day); project ready by 8:00 AM. Required inspection list for sheds: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-inspections.html"
   }
  }
 },
 {
  "key": "ut-cache-nibley",
  "city": "Nibley",
  "county": "Cache",
  "state": "UT",
  "aliases": [
   "NIBLEY"
  ],
  "dept": {
   "name": "Nibley City Planning (zoning clearance) + Cache County Building Division (permit)",
   "phone": "Nibley (435) 752-0431; Cache County Building (435) 755-1650 press 1",
   "email": "cachecountyplanreview@gmail.com",
   "address": "455 W 3200 S, Nibley, UT 84321",
   "url": "https://www.nibleycity.gov/planning-zoning"
  },
  "permit": {
   "text": "NCC 19.24.060(B)(1): zoning clearance permit AND building permit required for accessory buildings over 200 sq ft in residential zones (over 120 sq ft in industrial/commercial/neighborhood commercial) and any accessory building over 15 ft tall. A permit may be required below those sizes if utilities are added.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://nibley.municipalcodeonline.com/book/print?name=19.24.060_Accessory_Buildings&type=ordinances"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": 1,
   "text": "NCC 19.24.060 (as amended Ord. 26-04, 5/28/2026): buildings needing a permit must meet the zone setbacks in NCC 19.22.010 (not read; the May 2025 planning agenda chart lists accessory-use side 3 ft, rear 1 ft, front 20 ft, street side 20 ft, max height 15 ft) and never within 1 ft of an adjacent lot; must sit outside public utility and other restrictive easements; roof may not drain onto the neighbor. Buildings that do NOT need a permit have no side/rear setback but cannot be in the front yard setback and cannot drain onto the neighbor. Distance from the house: unverified – confirm with the building dept",
   "src": "https://nibley.municipalcodeonline.com/book/print?name=19.24.060_Accessory_Buildings&type=ordinances"
  },
  "height": {
   "max_ft": 20,
   "text": "NCC 19.24.060(C): lots up to 0.49 ac: 20 ft; 0.5-0.74 ac: 20 ft; 0.75 ac and larger: 30 ft.",
   "src": "https://nibley.municipalcodeonline.com/book/print?name=19.24.060_Accessory_Buildings&type=ordinances"
  },
  "size": {
   "text": "NCC 19.24.060(C) max total accessory sq ft by lot size: 0-14,000 sq ft 1,000; 0.33-0.49 ac 1,200; 0.5-0.74 ac 1,500; 0.75-0.99 ac 3,000; 1.00-1.99 ac 5,000; 2+ ac no limit. All accessory buildings together max 25% of the rear yard. No living space in accessory buildings except permitted ADUs.",
   "src": "https://nibley.municipalcodeonline.com/book/print?name=19.24.060_Accessory_Buildings&type=ordinances"
  },
  "engineering": {
   "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
   "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
  },
  "utilities": {
   "text": "A permit may be required for accessory buildings under 200 sq ft if utilities are provided (NCC 19.24.060(B)(1)).",
   "src": "https://nibley.municipalcodeonline.com/book/print?name=19.24.060_Accessory_Buildings&type=ordinances"
  },
  "climate": {
   "snow": "roof snow load at least 35 psf in valley areas (100 psf canyons/mountains); check utahsnowload.usu.edu",
   "wind": "90 mph (IRC) / 115 mph ultimate (IBC); seismic D",
   "frost_in": 30,
   "src": "https://www.cachecounty.gov/building/building-inspectors.html"
  },
  "process": {
   "apply": {
    "text": "Two steps. (1) Zoning clearance from Nibley City. (2) Building permit from Cache County Building Division: email one PDF packet to cachecountyplanreview@gmail.com (no paper or partial applications).",
    "url": "https://cachecounty.gov/building/electronic-plan-submission.html",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "zoning_step": {
    "text": "Zoning clearance permit from Nibley City first (NCC 19.24.060(B)(1)); then the county building permit. Nibley does not charge impact fees on accessory buildings.",
    "src": "https://nibley.municipalcodeonline.com/book/print?name=19.24.060_Accessory_Buildings&type=ordinances"
   },
   "docs": {
    "list": [
     "Completed Building Permit Application (parcel number, contractor license numbers, signed)",
     "Approved city zoning clearance and site plan",
     "Building plans (floor plan with dimensions, elevations, electrical/plumbing/heating plans as applicable) with engineering calculations and an engineer's stamp (Electronic Plan Submission page)",
     "Owner/Builder Certification if the owner does the work"
    ],
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "fees": {
    "text": "Permit cost depends on square footage and value, set after plan review; see the Building Fee Schedule adopted Nov 6, 2024 on the county FAQ page (amounts not read).",
    "unverified": true,
    "src": "https://cachecounty.gov/building/faq.html"
   },
   "review": {
    "text": "Review time not stated on the pages read.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "inspections": {
    "text": "Schedule at (435) 755-1650 press 1 at least 24 hours ahead (cut-off 4:00 PM prior business day; no same-day); project ready by 8:00 AM. Required inspection list for sheds: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-inspections.html"
   }
  }
 },
 {
  "key": "ut-cache-north-logan",
  "city": "North Logan",
  "county": "Cache",
  "state": "UT",
  "aliases": [
   "NORTH LOGAN"
  ],
  "dept": {
   "name": "North Logan City Building Department",
   "phone": "City (435) 752-1310; CBO Darrin Hancey (435) 563-6507 ext 13; Inspections (435) 563-6507 ext 25",
   "email": "darrin.h@hpcutah.gov",
   "address": "North Logan City offices, 2525 North 600 East (per building page)",
   "url": "https://www.northlogancity.gov/building"
  },
  "permit": {
   "text": "Zoning Clearance first for ANY permanent structure including accessory structures. Any structure over 200 sq ft also requires a building permit after zoning approval.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.northlogancity.gov/building"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (North Logan zoning code 12C not readable online during research).",
   "src": "https://northlogan.municipalcodeonline.com/"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://northlogan.municipalcodeonline.com/"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://northlogan.municipalcodeonline.com/"
  },
  "engineering": {
   "text": "No local stamped-plan trigger found on the city page; no local amendments to the state codes. Plans go through the city building department (separate from Cache County). ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.northlogancity.gov/building"
  },
  "utilities": {
   "text": "Electrical, GenerLink, Mechanical, Plumbing and Repair permits are exempt from Zoning Clearance (permits still required).",
   "src": "https://www.northlogancity.gov/building"
  },
  "climate": {
   "snow": "ground snow load 53 psf",
   "wind": "115 mph ultimate (IBC), 90 mph (IRC), Exposure C assumed; seismic site class D",
   "frost_in": null,
   "src": "https://www.northlogancity.gov/building"
  },
  "process": {
   "apply": {
    "text": "Two-step online/city process: Zoning Clearance first, then upload the zoning clearance approval letter with building plans for the building permit. Submit via the city building page.",
    "url": "https://www.northlogancity.gov/building",
    "src": "https://www.northlogancity.gov/building"
   },
   "zoning_step": {
    "text": "Zoning Clearance required for all permanent structures (primary, accessory, agricultural, signs, fences, pools, retaining walls over 3 ft); must be granted before a building permit can be requested.",
    "src": "https://www.northlogancity.gov/building"
   },
   "docs": {
    "list": [
     "Zoning clearance approval letter",
     "Applicable building plans",
     "Owner/Builder Certification Form (if owner is own contractor)"
    ],
    "src": "https://www.northlogancity.gov/building"
   },
   "fees": {
    "text": "Fee schedule not read. unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.northlogancity.gov/building"
   },
   "review": {
    "text": "Review time not stated. unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.northlogancity.gov/building"
   },
   "inspections": {
    "text": "Building inspections (435) 563-6507 ext 25. Concrete inspection required on curb, gutter and sidewalk for all permits: call Ryan Vanweerd (435) 752-1310 with at least 24 hours' notice before pouring. Other required inspections: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.northlogancity.gov/building"
   }
  }
 },
 {
  "key": "ut-cache-providence",
  "city": "Providence",
  "county": "Cache",
  "state": "UT",
  "aliases": [
   "PROVIDENCE"
  ],
  "dept": {
   "name": "Providence City (zoning clearance) + Cache County Building Division (permit)",
   "phone": "Providence (435) 752-9441; Cache County Building (435) 755-1650 press 1",
   "email": "cachecountyplanreview@gmail.com",
   "address": "164 N Gateway Dr, Providence, UT 84332",
   "url": "https://providence.municipalcodeonline.com/"
  },
  "permit": {
   "text": "Zoning clearance and building permit required for accessory buildings that need a permit; permit threshold per Cache County is over 200 sq ft. City code 10-12-2 also treats small accessory buildings separately (definition not read).",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://providence.municipalcodeonline.com/book/print?name=10-12-2_Accessory_Buildings_And_Structures&type=ordinances"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 5,
   "house_ft": 5,
   "neighbor_ft": null,
   "text": "PCC 10-8-1 space chart (R-1-xx zones): detached accessory building side yard 5 ft, rear yard 5 ft, front 30 ft (R-1-8/R-1-6: 25 ft), street side 20 ft; AGR zone: side 10, rear 10, front 25. PCC 10-12-2: an accessory building that needs a building permit must be at least 5 ft from the principal structure. 'Small' accessory buildings: roof runoff must not spill onto the neighbor and no fixed side/rear distance (footnote refs to 10-8-3 not read). Distance from a neighbor's house: unverified – confirm with the building dept.",
   "src": "https://providence.municipalcodeonline.com/book/print?name=10-8-1_Area_Regulations&type=ordinances"
  },
  "height": {
   "max_ft": 35,
   "text": "PCC 10-8-1 chart: accessory use max height 35 ft; 'Accessory Building (Small)' max 15 ft.",
   "src": "https://providence.municipalcodeonline.com/book/print?name=10-8-1_Area_Regulations&type=ordinances"
  },
  "size": {
   "text": "PCC 10-12-2: all accessory buildings combined may not occupy more than 25% of the lot area not covered by the primary dwelling. No other size cap read.",
   "src": "https://providence.municipalcodeonline.com/book/print?name=10-12-2_Accessory_Buildings_And_Structures&type=ordinances"
  },
  "engineering": {
   "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
   "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://cachecounty.gov/building/building-permit-applications.html"
  },
  "climate": {
   "snow": "roof snow load at least 35 psf in valley areas (100 psf canyons/mountains); check utahsnowload.usu.edu",
   "wind": "90 mph (IRC) / 115 mph ultimate (IBC); seismic D",
   "frost_in": 30,
   "src": "https://www.cachecounty.gov/building/building-inspectors.html"
  },
  "process": {
   "apply": {
    "text": "Two steps. (1) Zoning clearance from Providence City. (2) Building permit from Cache County Building Division: email one PDF packet to cachecountyplanreview@gmail.com (no paper or partial applications).",
    "url": "https://cachecounty.gov/building/electronic-plan-submission.html",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "zoning_step": {
    "text": "Zoning clearance from Providence City first (PCC 10-12-2 requires a zoning clearance and building permit for permitted accessory structures); approval letter goes with the county application.",
    "src": "https://providence.municipalcodeonline.com/book/print?name=10-12-2_Accessory_Buildings_And_Structures&type=ordinances"
   },
   "docs": {
    "list": [
     "Completed Building Permit Application (parcel number, contractor license numbers, signed)",
     "Approved city zoning clearance and site plan",
     "Building plans (floor plan with dimensions, elevations, electrical/plumbing/heating plans as applicable) with engineering calculations and an engineer's stamp (Electronic Plan Submission page)",
     "Owner/Builder Certification if the owner does the work"
    ],
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "fees": {
    "text": "Permit cost depends on square footage and value, set after plan review; see the Building Fee Schedule adopted Nov 6, 2024 on the county FAQ page (amounts not read).",
    "unverified": true,
    "src": "https://cachecounty.gov/building/faq.html"
   },
   "review": {
    "text": "Review time not stated on the pages read.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "inspections": {
    "text": "Schedule at (435) 755-1650 press 1 at least 24 hours ahead (cut-off 4:00 PM prior business day; no same-day); project ready by 8:00 AM. Required inspection list for sheds: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-inspections.html"
   }
  }
 },
 {
  "key": "ut-cache-hyrum",
  "city": "Hyrum",
  "county": "Cache",
  "state": "UT",
  "aliases": [
   "HYRUM"
  ],
  "dept": {
   "name": "Hyrum City Building/Zoning + Cache County Building Division (permit)",
   "phone": "Hyrum: unverified – confirm with the building dept; Cache County Building (435) 755-1650 press 1",
   "email": "cachecountyplanreview@gmail.com",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.hyrumcity.gov/building/page/building-permits"
  },
  "permit": {
   "text": "Hyrum 17.04.070 definition: building permits required as per State law and city zoning clearance required for accessory buildings (storage pods max 140 sq ft). Cache County: permit for sheds over 200 sq ft.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.utah.gov/pmn/files/473661.pdf"
  },
  "setbacks": {
   "side_ft": 1,
   "rear_ft": 1,
   "house_ft": 10,
   "neighbor_ft": null,
   "text": "Hyrum zoning text in Ord. 19-04: sheds/barns and other accessory buildings (not garages) must be at least 10 ft to the rear of the main building with side and rear lot-line setbacks of 1 ft; detached garages elsewhere on the lot: 1 ft side/rear; deviation by Planning Commission review. Text read from the ordinance posted on the Utah Public Notice site - confirm it is still the current code. Distance from a neighbor's house: unverified – confirm with the building dept",
   "src": "https://www.utah.gov/pmn/files/473661.pdf"
  },
  "height": {
   "max_ft": 25,
   "text": "17.04.070 definition: accessory buildings have a height limit of 25 ft.",
   "src": "https://www.utah.gov/pmn/files/473661.pdf"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.utah.gov/pmn/files/473661.pdf"
  },
  "engineering": {
   "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
   "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://cachecounty.gov/building/building-permit-applications.html"
  },
  "climate": {
   "snow": "roof snow load at least 35 psf in valley areas (100 psf canyons/mountains); check utahsnowload.usu.edu",
   "wind": "90 mph (IRC) / 115 mph ultimate (IBC); seismic D",
   "frost_in": 30,
   "src": "https://www.cachecounty.gov/building/building-inspectors.html"
  },
  "process": {
   "apply": {
    "text": "Two steps. (1) Zoning clearance from Hyrum City. (2) Building permit from Cache County Building Division: email one PDF packet to cachecountyplanreview@gmail.com (no paper or partial applications).",
    "url": "https://cachecounty.gov/building/electronic-plan-submission.html",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "zoning_step": {
    "text": "City zoning clearance required before the county permit (17.04.070 definition of accessory building).",
    "src": "https://www.utah.gov/pmn/files/473661.pdf"
   },
   "docs": {
    "list": [
     "Completed Building Permit Application (parcel number, contractor license numbers, signed)",
     "Approved city zoning clearance and site plan",
     "Building plans (floor plan with dimensions, elevations, electrical/plumbing/heating plans as applicable) with engineering calculations and an engineer's stamp (Electronic Plan Submission page)",
     "Owner/Builder Certification if the owner does the work"
    ],
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "fees": {
    "text": "Permit cost depends on square footage and value, set after plan review; see the Building Fee Schedule adopted Nov 6, 2024 on the county FAQ page (amounts not read).",
    "unverified": true,
    "src": "https://cachecounty.gov/building/faq.html"
   },
   "review": {
    "text": "Review time not stated on the pages read.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "inspections": {
    "text": "Schedule at (435) 755-1650 press 1 at least 24 hours ahead (cut-off 4:00 PM prior business day; no same-day); project ready by 8:00 AM. Required inspection list for sheds: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-inspections.html"
   }
  }
 },
 {
  "key": "ut-cache-millville",
  "city": "Millville",
  "county": "Cache",
  "state": "UT",
  "aliases": [
   "MILLVILLE"
  ],
  "dept": {
   "name": "Millville City (zoning clearance) + Cache County Building Division (permit)",
   "phone": "Millville: unverified – confirm with the building dept; Cache County Building (435) 755-1650 press 1",
   "email": "cachecountyplanreview@gmail.com",
   "address": "unverified – confirm with the building dept",
   "url": "https://millvilleut.gov/city-government/citycode/"
  },
  "permit": {
   "text": "R-1 chapter 17.20A.050: no building permit required for an accessory structure up to and including 200 sq ft unless state law requires one. Over 200 sq ft: Cache County building permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://millvilleut.gov/wp-content/uploads/2023/05/Chapter-17.20A-Single-Family-and-Two-Family-Residential-R-1.pdf"
  },
  "setbacks": {
   "side_ft": 0,
   "rear_ft": 0,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "17.20A.040 (R-1): accessory buildings need no side or rear setback at an interior lot line, but the roof drip line must stay on the lot; street side of a corner lot 20 ft. NOTE: this is the 2023 chapter PDF; Ord. 2025-7 updated Title 17 residential zoning (setbacks), so confirm current text. Distance from the house/neighbor's house: unverified – confirm with the building dept",
   "src": "https://millvilleut.gov/wp-content/uploads/2023/05/Chapter-17.20A-Single-Family-and-Two-Family-Residential-R-1.pdf"
  },
  "height": {
   "max_ft": 35,
   "text": "17.20A.040(F): max building height 35 ft (R-1), measured from the highest point of the roof to the main entrance threshold. Accessory-specific cap: unverified – confirm with the building dept",
   "src": "https://millvilleut.gov/wp-content/uploads/2023/05/Chapter-17.20A-Single-Family-and-Two-Family-Residential-R-1.pdf"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://millvilleut.gov/city-government/citycode/"
  },
  "engineering": {
   "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
   "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://cachecounty.gov/building/building-permit-applications.html"
  },
  "climate": {
   "snow": "roof snow load at least 35 psf in valley areas (100 psf canyons/mountains); check utahsnowload.usu.edu",
   "wind": "90 mph (IRC) / 115 mph ultimate (IBC); seismic D",
   "frost_in": 30,
   "src": "https://www.cachecounty.gov/building/building-inspectors.html"
  },
  "process": {
   "apply": {
    "text": "Two steps. (1) Zoning clearance from Millville City. (2) Building permit from Cache County Building Division: email one PDF packet to cachecountyplanreview@gmail.com (no paper or partial applications).",
    "url": "https://cachecounty.gov/building/electronic-plan-submission.html",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "zoning_step": {
    "text": "City zoning clearance before the county permit (exact city steps: unverified – confirm with the building dept).",
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "docs": {
    "list": [
     "Completed Building Permit Application (parcel number, contractor license numbers, signed)",
     "Approved city zoning clearance and site plan",
     "Building plans (floor plan with dimensions, elevations, electrical/plumbing/heating plans as applicable) with engineering calculations and an engineer's stamp (Electronic Plan Submission page)",
     "Owner/Builder Certification if the owner does the work"
    ],
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "fees": {
    "text": "Permit cost depends on square footage and value, set after plan review; see the Building Fee Schedule adopted Nov 6, 2024 on the county FAQ page (amounts not read).",
    "unverified": true,
    "src": "https://cachecounty.gov/building/faq.html"
   },
   "review": {
    "text": "Review time not stated on the pages read.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "inspections": {
    "text": "Schedule at (435) 755-1650 press 1 at least 24 hours ahead (cut-off 4:00 PM prior business day; no same-day); project ready by 8:00 AM. Required inspection list for sheds: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-inspections.html"
   }
  }
 },
 {
  "key": "ut-cache-richmond",
  "city": "Richmond",
  "county": "Cache",
  "state": "UT",
  "aliases": [
   "RICHMOND"
  ],
  "dept": {
   "name": "Richmond City (zoning clearance) + Cache County Building Division (permit)",
   "phone": "Richmond (435) 258-2092; Cache County Building (435) 755-1650 press 1",
   "email": "cachecountyplanreview@gmail.com",
   "address": "90 South 100 West, Richmond, UT 84333",
   "url": "https://richmond.municipalcodeonline.com/"
  },
  "permit": {
   "text": "Cache County: building permit for sheds over 200 sq ft; Richmond city zoning clearance step: unverified – confirm with the building dept",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://cachecounty.gov/building/building-permit-applications.html"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Richmond 12-805 location section not readable).",
   "src": "https://richmond.municipalcodeonline.com/book/print?name=12-805-6_Area_Of_Accessory_Buildings&type=ordinances"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://richmond.municipalcodeonline.com/book/print?name=12-805-7_Height_Of_Accessory_Buildings&type=ordinances"
  },
  "size": {
   "text": "12-805-6 (amended Ord. 2026-10, 8/19/2026): accessory buildings in a residential zone combined may not cover more than 25% of the rear yard (detached ADUs excluded).",
   "src": "https://richmond.municipalcodeonline.com/book/print?name=12-805-6_Area_Of_Accessory_Buildings&type=ordinances"
  },
  "engineering": {
   "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
   "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://cachecounty.gov/building/building-permit-applications.html"
  },
  "climate": {
   "snow": "roof snow load at least 35 psf in valley areas (100 psf canyons/mountains); check utahsnowload.usu.edu",
   "wind": "90 mph (IRC) / 115 mph ultimate (IBC); seismic D",
   "frost_in": 30,
   "src": "https://www.cachecounty.gov/building/building-inspectors.html"
  },
  "process": {
   "apply": {
    "text": "Two steps. (1) Zoning clearance from Richmond City. (2) Building permit from Cache County Building Division: email one PDF packet to cachecountyplanreview@gmail.com (no paper or partial applications).",
    "url": "https://cachecounty.gov/building/electronic-plan-submission.html",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "zoning_step": {
    "text": "Richmond city zoning clearance before the county permit (exact city steps: unverified – confirm with the building dept).",
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "docs": {
    "list": [
     "Completed Building Permit Application (parcel number, contractor license numbers, signed)",
     "Approved city zoning clearance and site plan",
     "Building plans (floor plan with dimensions, elevations, electrical/plumbing/heating plans as applicable) with engineering calculations and an engineer's stamp (Electronic Plan Submission page)",
     "Owner/Builder Certification if the owner does the work"
    ],
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "fees": {
    "text": "Permit cost depends on square footage and value, set after plan review; see the Building Fee Schedule adopted Nov 6, 2024 on the county FAQ page (amounts not read).",
    "unverified": true,
    "src": "https://cachecounty.gov/building/faq.html"
   },
   "review": {
    "text": "Review time not stated on the pages read.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "inspections": {
    "text": "Schedule at (435) 755-1650 press 1 at least 24 hours ahead (cut-off 4:00 PM prior business day; no same-day); project ready by 8:00 AM. Required inspection list for sheds: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-inspections.html"
   }
  }
 },
 {
  "key": "ut-cache-river-heights",
  "city": "River Heights",
  "county": "Cache",
  "state": "UT",
  "aliases": [
   "RIVER HEIGHTS"
  ],
  "dept": {
   "name": "River Heights City (zoning clearance permit) + Cache County Building Division (permit)",
   "phone": "River Heights: unverified – confirm with the building dept; Cache County Building (435) 755-1650 press 1",
   "email": "cachecountyplanreview@gmail.com",
   "address": "unverified – confirm with the building dept",
   "url": "https://riverheights.gov/river-heights-city-code/"
  },
  "permit": {
   "text": "Cache County: building permit for sheds over 200 sq ft. River Heights publishes a Zoning Clearance Permit form (riverheights.gov Zoning-Clearance-Permit.pdf, not read). City threshold: unverified – confirm with the building dept",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://cachecounty.gov/building/building-permit-applications.html"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (River Heights code page not readable during research).",
   "src": "https://riverheights.gov/river-heights-city-code/"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://riverheights.gov/river-heights-city-code/"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://riverheights.gov/river-heights-city-code/"
  },
  "engineering": {
   "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
   "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://cachecounty.gov/building/building-permit-applications.html"
  },
  "climate": {
   "snow": "roof snow load at least 35 psf in valley areas (100 psf canyons/mountains); check utahsnowload.usu.edu",
   "wind": "90 mph (IRC) / 115 mph ultimate (IBC); seismic D",
   "frost_in": 30,
   "src": "https://www.cachecounty.gov/building/building-inspectors.html"
  },
  "process": {
   "apply": {
    "text": "Two steps. (1) Zoning clearance from River Heights City. (2) Building permit from Cache County Building Division: email one PDF packet to cachecountyplanreview@gmail.com (no paper or partial applications).",
    "url": "https://cachecounty.gov/building/electronic-plan-submission.html",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "zoning_step": {
    "text": "Zoning Clearance Permit from River Heights before the county permit (form: https://riverheights.gov/wp-content/uploads/2026/08/Zoning-Clearance-Permit.pdf, not read).",
    "src": "https://riverheights.gov/wp-content/uploads/2026/08/Zoning-Clearance-Permit.pdf"
   },
   "docs": {
    "list": [
     "Completed Building Permit Application (parcel number, contractor license numbers, signed)",
     "Approved city zoning clearance and site plan",
     "Building plans (floor plan with dimensions, elevations, electrical/plumbing/heating plans as applicable) with engineering calculations and an engineer's stamp (Electronic Plan Submission page)",
     "Owner/Builder Certification if the owner does the work"
    ],
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "fees": {
    "text": "Permit cost depends on square footage and value, set after plan review; see the Building Fee Schedule adopted Nov 6, 2024 on the county FAQ page (amounts not read).",
    "unverified": true,
    "src": "https://cachecounty.gov/building/faq.html"
   },
   "review": {
    "text": "Review time not stated on the pages read.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "inspections": {
    "text": "Schedule at (435) 755-1650 press 1 at least 24 hours ahead (cut-off 4:00 PM prior business day; no same-day); project ready by 8:00 AM. Required inspection list for sheds: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-inspections.html"
   }
  }
 },
 {
  "key": "ut-cache-wellsville",
  "city": "Wellsville",
  "county": "Cache",
  "state": "UT",
  "aliases": [
   "WELLSVILLE"
  ],
  "dept": {
   "name": "Wellsville City (zoning clearance) + Cache County Building Division (permit)",
   "phone": "Wellsville: unverified – confirm with the building dept; Cache County Building (435) 755-1650 press 1",
   "email": "cachecountyplanreview@gmail.com",
   "address": "unverified – confirm with the building dept",
   "url": "https://codelibrary.amlegal.com/codes/wellsvilleut/latest/wellsville_ut/0-0-0-8191"
  },
  "permit": {
   "text": "Cache County: building permit for sheds over 200 sq ft; Wellsville city zoning clearance first. City-specific permit exemption text: unverified – confirm with the building dept",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://cachecounty.gov/building/building-permit-applications.html"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 10,
   "house_ft": 6,
   "neighbor_ft": null,
   "text": "Wellsville Code Table 10-15-1 (accessory uses): front - 10 ft behind the deepest part of the front plane of the house; side yard 5 ft (RSF 12,000 sf zone: 2 ft) if building height is 12 ft or less; if taller than 12 ft side yard is one half of building height (height measured grade to roof midpoint); rear yard 10 ft; 6 ft between accessory and primary structure; corner lots: 20 ft from street side line. Distance from a neighbor's house: unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/wellsvilleut/latest/wellsville_ut/0-0-0-8191"
  },
  "height": {
   "max_ft": 25,
   "text": "Table 10-15-1: accessory structures max 25 ft (RCA, ROS 1/2, RSF); 30 ft in RAC-5 and ROS 1.",
   "src": "https://codelibrary.amlegal.com/codes/wellsvilleut/latest/wellsville_ut/0-0-0-8191"
  },
  "size": {
   "text": "Table 10-15-1 lot coverage (all building footprints): 25% RCA/RAC-5/ROS 1; 35% ROS 1/2 and RSF. Accessory-specific size cap: unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/wellsvilleut/latest/wellsville_ut/0-0-0-8191"
  },
  "engineering": {
   "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
   "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://cachecounty.gov/building/building-permit-applications.html"
  },
  "climate": {
   "snow": "roof snow load at least 35 psf in valley areas (100 psf canyons/mountains); check utahsnowload.usu.edu",
   "wind": "90 mph (IRC) / 115 mph ultimate (IBC); seismic D",
   "frost_in": 30,
   "src": "https://www.cachecounty.gov/building/building-inspectors.html"
  },
  "process": {
   "apply": {
    "text": "Two steps. (1) Zoning clearance from Wellsville City. (2) Building permit from Cache County Building Division: email one PDF packet to cachecountyplanreview@gmail.com (no paper or partial applications).",
    "url": "https://cachecounty.gov/building/electronic-plan-submission.html",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "zoning_step": {
    "text": "Wellsville city zoning clearance before the county permit (exact city steps: unverified – confirm with the building dept).",
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "docs": {
    "list": [
     "Completed Building Permit Application (parcel number, contractor license numbers, signed)",
     "Approved city zoning clearance and site plan",
     "Building plans (floor plan with dimensions, elevations, electrical/plumbing/heating plans as applicable) with engineering calculations and an engineer's stamp (Electronic Plan Submission page)",
     "Owner/Builder Certification if the owner does the work"
    ],
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "fees": {
    "text": "Permit cost depends on square footage and value, set after plan review; see the Building Fee Schedule adopted Nov 6, 2024 on the county FAQ page (amounts not read).",
    "unverified": true,
    "src": "https://cachecounty.gov/building/faq.html"
   },
   "review": {
    "text": "Review time not stated on the pages read.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-permit-applications.html"
   },
   "inspections": {
    "text": "Schedule at (435) 755-1650 press 1 at least 24 hours ahead (cut-off 4:00 PM prior business day; no same-day); project ready by 8:00 AM. Required inspection list for sheds: unverified – confirm with the building dept.",
    "unverified": true,
    "src": "https://cachecounty.gov/building/building-inspections.html"
   }
  }
 },
 {
  "key": "ut-weber-farr-west",
  "city": "Farr West",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "FARR WEST"
  ],
  "dept": {
   "name": "Farr West City Building Department",
   "phone": "(801) 731-4187",
   "email": "info@farrwestcity.gov",
   "address": "1896 North 1800 West, Farr West, UT 84404",
   "url": "https://farrwestcity.gov/departments/building-department"
  },
  "permit": {
   "text": "Building permit required for accessory buildings over 200 sq ft; over 2,000 sq ft also needs a conditional use permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://farrwestcity.gov/building-permit-required"
  },
  "setbacks": {
   "side_ft": 4,
   "rear_ft": 4,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "Code 17.44 (accessory buildings, all residential zones): side and rear 4 ft for structures 14 ft or less at peak; over 14 ft peak add 1 ft per foot (or portion) over 14 ft. Front/street side 30 ft (city road), 40 ft (state road). Accessory buildings forward of the rear build line must match the house's style/materials. Distance from the house and neighbor: unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/farrwestcityut/latest/farrwest_ut/0-0-0-3738"
  },
  "height": {
   "max_ft": 20,
   "text": "Peak max 20 ft (walls 15 ft) on lots under 1 acre; 25 ft peak (18 ft walls) on 1 acre+; minimum peak 8 ft.",
   "src": "https://codelibrary.amlegal.com/codes/farrwestcityut/latest/farrwest_ut/0-0-0-3738"
  },
  "size": {
   "text": "Accessory buildings together may cover at most 20% of the rear yard; footprint over 2,000 sq ft needs a conditional use permit and may get added setback/height limits. Construction may not start before the primary home is 25% complete.",
   "src": "https://codelibrary.amlegal.com/codes/farrwestcityut/latest/farrwest_ut/0-0-0-3738"
  },
  "engineering": {
   "text": "No stamped-plan trigger for sheds found on the city pages. unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://farrwestcity.gov/building-permit-required"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://farrwestcity.gov/building-permit-required"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://farrwestcity.gov/building-permit-required"
  },
  "process": {
   "apply": {
    "text": "Online building permit submittal linked from the city's 'Building permit required' page.",
    "url": "https://farrwestcity.gov/building-permit-required",
    "src": "https://farrwestcity.gov/building-permit-required"
   },
   "zoning_step": {
    "text": "Accessory buildings over 2,000 sq ft need a conditional use permit before the building permit. Smaller: unverified – confirm with the building dept",
    "src": "https://farrwestcity.gov/building-permit-required"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://farrwestcity.gov/building-permit-required"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://farrwestcity.gov/building-permit-required"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://farrwestcity.gov/building-permit-required"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://farrwestcity.gov/building-permit-required"
   }
  }
 },
 {
  "key": "ut-weber-north-ogden",
  "city": "North Ogden",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "NORTH OGDEN"
  ],
  "dept": {
   "name": "North Ogden City Building Department",
   "phone": "(801) 737-9837 or (801) 737-2218",
   "email": "building@northogdencity.gov",
   "address": "505 E 2600 North, North Ogden, UT 84414",
   "url": "https://www.northogdencity.gov/departments/building/building_codes.php"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
  },
  "engineering": {
   "text": "Commercial plans need a state-licensed professional's stamp (page text). Shed rule: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
  },
  "climate": {
   "snow": "calculated with the State-adopted snow load site (utahsnowload.usu.edu)",
   "wind": "115 mph, Exposure C; seismic D or E; weathering severe",
   "frost_in": 30,
   "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.northogdencity.gov/departments/building/building_codes.php"
   }
  }
 },
 {
  "key": "ut-weber-roy",
  "city": "Roy",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "ROY"
  ],
  "dept": {
   "name": "Roy City Building Permits & Inspections",
   "phone": "Building Official Gaile Supp 801-774-1031; City Planner 801-774-1027; Office 801-774-1040",
   "email": "gaile.supp@royutah.gov",
   "address": "Roy City Hall, Roy, UT",
   "url": "https://www.royutah.gov/departments/building_permits___inspections/index.php"
  },
  "permit": {
   "text": "Residential building permit required for detached accessory structures greater than 200 sq ft (garages, sheds); apply online. Sheds 200 sq ft or less: unverified – confirm with the building dept for zoning/other rules.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 5,
   "house_ft": 10,
   "neighbor_ft": null,
   "text": "Packet (rev. May 2024): 5 ft minimum from any property line to the wall of the structure (no fire wall needed); less than 5 ft requires a one-hour fire-rated wall; 10 ft minimum from accessory structure to the house; corner lots have different setbacks. Distance from a neighbor's house: unverified – confirm with the building dept",
   "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "Packet elevation sketch is labeled '25 feet max' and '18 feet max' (one story only); which applies to roof peak vs wall plate is not clear in the text read. unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
  },
  "size": {
   "text": "unverified – confirm with the building dept (zone-specific rear yard coverage and max sq ft).",
   "unverified": true,
   "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
  },
  "engineering": {
   "text": "Buildings over 600 sq ft must have engineered footings and foundations per the Utah State amendment (packet note on the 2015 IRC). Under 400 sq ft may sit on a 3-1/2 in. slab; 400-600 sq ft monolithic slab. Whole-building stamped plans trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
  },
  "utilities": {
   "text": "All electrical wiring in garages and sheds must be protected by sheetrock/OSB over wiring or run in conduit. Plumbing and electrical shown on plans if applicable.",
   "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
  },
  "process": {
   "apply": {
    "text": "Online: create an account at the My City Inspector portal and submit the permit application and plans electronically.",
    "url": "https://roycity.cityinspect.com/login",
    "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
   },
   "docs": {
    "list": [
     "Permit application with contact numbers, contractor license numbers, use of building",
     "Site/plot plan (8.5x11 or larger) showing setbacks, existing structures, address, north arrow",
     "Footing and foundation plan",
     "Floor plan",
     "Elevations (front, side, rear)",
     "Section view",
     "Wall cross sections and details",
     "Plumbing and electrical if applicable"
    ],
    "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
   },
   "review": {
    "text": "Initial plan review completed within 14 business days after plans are accepted for review.",
    "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
   },
   "inspections": {
    "text": "Required inspection list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
   }
  }
 },
 {
  "key": "ut-weber-south-ogden",
  "city": "South Ogden",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "SOUTH OGDEN"
  ],
  "dept": {
   "name": "South Ogden Building & Inspections / Planning & Zoning",
   "phone": "Zoning 622-2709 (per FAQ; handout lists 622-2711)",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
  },
  "permit": {
   "text": "Permit required for sheds larger than 200 sq ft. Sheds 200 sq ft or less need no permit but must follow the accessory building guidelines; non-compliant sheds may have to be removed.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
  },
  "setbacks": {
   "side_ft": 8,
   "rear_ft": 1,
   "house_ft": 6,
   "neighbor_ft": 10,
   "text": "FAQ and Oct 2024 handout (City Code 10-14-22): no accessory buildings in the front yard; rear yard: at least 6 ft from the main building (eave to eave), at least 1 ft from property line (measured from eave), at least 10 ft from any building on an adjacent lot (eave to eave). Side yard allowed: 6 ft from main building, 10 ft from buildings on adjacent lot, plus the zone's side yard setback (8-10 ft on the FAQ; 8-20 ft on the handout depending on zone/corner lot). Utility easements need written permission.",
   "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
  },
  "height": {
   "max_ft": 19,
   "text": "No accessory building may exceed 19 ft measured from finished floor to midway of the roof; no wall over 10 ft.",
   "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
  },
  "size": {
   "text": "unverified – confirm with the building dept (lot coverage/max sq ft; guideline sheet is for 200 sq ft or less).",
   "unverified": true,
   "src": "https://cms7files.revize.com/southogdennew/document_center/Planning%20&%20Zoning/Accessory%20Buildings%2010_24.pdf"
  },
  "engineering": {
   "text": "City FAQ: structural calculations must be stamped by an engineer; architectural plans by architect or engineer (applies to plans submitted for permit). Shed-specific trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
   },
   "docs": {
    "list": [
     "Plans stamped as required: structural calculations by an engineer (FAQ 'Who may stamp plans?')",
     "Written utility permission if building over an easement"
    ],
    "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
   }
  }
 },
 {
  "key": "ut-weber-washington-terrace",
  "city": "Washington Terrace",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "WASHINGTON TERRACE"
  ],
  "dept": {
   "name": "Washington Terrace Building, Planning & Inspection",
   "phone": "Chief Building Official Tyler Seaman 801-395-8288; inspections 801-395-8288 or 801-393-8681 (24 hr notice)",
   "email": "Tylers@washingtonterracecity.org",
   "address": "5249 South 400 East, Washington Terrace, UT 84405",
   "url": "https://washingtonterrace.gov/building"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://washingtonterrace.gov/building"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "The city's Shed information sheet posted as a scanned PDF is garbled in text extraction (also contains another city's ordinance text); it appears to say 10 ft behind the main building, 6 ft from dwellings on adjacent lots and 1 ft from property lines, but this is not reliable. unverified – confirm with the building dept",
   "src": "https://washingtonterrace.gov/vertical/sites/%7B9D63E994-3168-4A6B-BFBB-6BA2F03103EB%7D/uploads/6A1D9D47-5247-4C5D-89D5-59C21CE7940D_(1).PDF"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://washingtonterrace.gov/building"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://washingtonterrace.gov/building"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://washingtonterrace.gov/building"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://washingtonterrace.gov/building"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://washingtonterrace.gov/building"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://washingtonterrace.gov/building"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://washingtonterrace.gov/building"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://washingtonterrace.gov/building"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://washingtonterrace.gov/building"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://washingtonterrace.gov/building"
   },
   "inspections": {
    "text": "Call 801-395-8288 or 801-393-8681 between 9am and 4pm to schedule; allow 24 hours' notice.",
    "src": "https://washingtonterrace.gov/building"
   }
  }
 },
 {
  "key": "ut-weber-west-haven",
  "city": "West Haven",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "WEST HAVEN"
  ],
  "dept": {
   "name": "West Haven Community Development / Building Department",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
  },
  "permit": {
   "text": "Handout: no building permit for sheds under 200 sq ft unless electrical, mechanical or plumbing is added; a permit is required for sheds/garages over 200 sq ft. Detached structures for other uses (home business etc.) need permits at any size. (The handout also uses a 120 sq ft split for setbacks.)",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
  },
  "setbacks": {
   "side_ft": 8,
   "rear_ft": 10,
   "house_ft": 6,
   "neighbor_ft": null,
   "text": "Handout: sheds under 120 sq ft: 5 ft from the property line and 6 ft from the main dwelling; larger sheds/garages in residential zones: 8 ft side and 10 ft rear; must be behind the front wall plane of the house. Planned-housing (PH) zone code 157.415: accessory buildings behind the home, 5 ft side and 5 ft rear, max 200 sq ft, max height 15 ft (157.416). Distance from a neighbor's house: unverified – confirm with the building dept",
   "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "PH zone: 15 ft accessory buildings (157.416). Other residential zones: unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/westhavenut/latest/westhaven_ut/0-0-0-14191"
  },
  "size": {
   "text": "PH zone: accessory building max 200 sq ft (157.415(B)(4)). Other zones: unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/westhavenut/latest/westhaven_ut/0-0-0-14191"
  },
  "engineering": {
   "text": "Handout asks for 'Engineering, if required by code'. No specific stamp trigger found. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
  },
  "utilities": {
   "text": "Building permit required if electrical, mechanical or plumbing is added to the shed/garage (any size).",
   "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
   },
   "docs": {
    "list": [
     "Plot plan (property lines, house, shed/garage location, easements, rights-of-way, measurements)",
     "Plans: footings and foundations (size, depth, width, steel, hold-downs), floor plan with dimensions, bracing details",
     "Electrical breaker panels/outlets/switches if any",
     "Framing materials and details, roof framing, anchoring, cross sections, elevations",
     "Engineering if required by code",
     "Heating and plumbing details if applicable",
     "Easement releases from all public utilities if on an easement"
    ],
    "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf"
   }
  }
 },
 {
  "key": "ut-weber-harrisville",
  "city": "Harrisville",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "HARRISVILLE"
  ],
  "dept": {
   "name": "Harrisville City Building Department",
   "phone": "(801) 782-4100",
   "email": "building@harrisvillecity.gov",
   "address": "363 W Independence Blvd, Harrisville, UT 84404 (Mon-Thu 8-5, Fri 8-12)",
   "url": "https://harrisvillecity.gov/building/"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://harrisvillecity.gov/building/"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://harrisvillecity.gov/building/"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://harrisvillecity.gov/building/"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://harrisvillecity.gov/building/"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://harrisvillecity.gov/building/"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://harrisvillecity.gov/building/"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://harrisvillecity.gov/building/"
  },
  "process": {
   "apply": {
    "text": "Fill out the General Building Permit application (online; needs an email to register). Pay by credit card via the Building Department (801-782-4100) or by cash/check at City Offices.",
    "url": "https://harrisvillecity.gov/building/",
    "src": "https://harrisvillecity.gov/building/"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://harrisvillecity.gov/building/"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://harrisvillecity.gov/building/"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://harrisvillecity.gov/building/"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://harrisvillecity.gov/building/"
   },
   "inspections": {
    "text": "Schedule via the inspection link; 48 hours' notice. Required list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://harrisvillecity.gov/building/"
   }
  }
 },
 {
  "key": "ut-weber-hooper",
  "city": "Hooper",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "HOOPER"
  ],
  "dept": {
   "name": "Hooper City Community & Building Development",
   "phone": "801-732-1064",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.hoopercity.gov/building-permits-and-forms"
  },
  "permit": {
   "text": "Building permit required for any detached accessory building larger than 200 sq ft or over 1 story, regardless of construction type; structures under 200 sq ft require site plan approval.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://www.hoopercity.gov/building-permits-and-forms"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (see the city's 'Garages & Accessory Building Over 200 Sq Ft' form on the permit page).",
   "src": "https://www.hoopercity.gov/building-permits-and-forms"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.hoopercity.gov/building-permits-and-forms"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.hoopercity.gov/building-permits-and-forms"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.hoopercity.gov/building-permits-and-forms"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.hoopercity.gov/building-permits-and-forms"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.hoopercity.gov/building-permits-and-forms"
  },
  "process": {
   "apply": {
    "text": "Online: create an account and submit plans through the city's online permit portal (links on the Building Permits and Forms page).",
    "url": "https://www.hoopercity.gov/building-permits-and-forms",
    "src": "https://www.hoopercity.gov/building-permits-and-forms"
   },
   "zoning_step": {
    "text": "Structures under 200 sq ft need site plan approval; larger ones need a building permit.",
    "src": "https://www.hoopercity.gov/building-permits-and-forms"
   },
   "docs": {
    "list": [
     "Garages & Accessory Building Over 200 Sq Ft form/packet",
     "Residential Plan Requirements",
     "Design Criteria sheet (on the permit page)"
    ],
    "src": "https://www.hoopercity.gov/building-permits-and-forms"
   },
   "fees": {
    "text": "Fees assessed per the Hooper City Consolidated Fee Schedule based on project value; shed fee: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.hoopercity.gov/building-permits-and-forms"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.hoopercity.gov/building-permits-and-forms"
   },
   "inspections": {
    "text": "Schedule on the online portal (or contact the city) with 24 hours' notice. Required list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.hoopercity.gov/building-permits-and-forms"
   }
  }
 },
 {
  "key": "ut-weber-huntsville",
  "city": "Huntsville",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "HUNTSVILLE"
  ],
  "dept": {
   "name": "Huntsville Town (Planning Commission + contracted Building Official, Sunrise Engineering)",
   "phone": "801-745-3420 (clerk, planning agenda)",
   "email": "clerk@huntsvilleutah.gov",
   "address": "unverified – confirm with the building dept",
   "url": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
  },
  "permit": {
   "text": "Footprint under 200 sq ft with no electrical/gas/mechanical/plumbing: no land use permit and no building permit. With any of those utilities: Land Use Permit plus Building Permit. Footprint 200 sq ft or greater: Land Use Permit from the Planning Commission first, then a Building Permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (R-1 zone PDF read only in part: https://huntsvilleutah.gov/documents/270/15.6_Residential_Zone_R-1_reformatted__5-1-2024_.pdf).",
   "src": "https://huntsvilleutah.gov/documents/270/15.6_Residential_Zone_R-1_reformatted__5-1-2024_.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
  },
  "engineering": {
   "text": "Land Use Permit step requires a site plan and engineered plans; the building permit application is submitted with a set of electronic engineered plans (for structures 200 sq ft or larger). Same as ShedPro policy.",
   "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
  },
  "utilities": {
   "text": "Under-200 sq ft structure with electrical, gas, mechanical or plumbing needs a Land Use Permit and Building Permit.",
   "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
  },
  "process": {
   "apply": {
    "text": "Email the Building Permit Application and electronic engineered plans to the town clerk (clerk@huntsvilleutah.gov).",
    "url": "https://huntsvilleutah.gov/building-permits-and-land-use-forms",
    "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
   },
   "zoning_step": {
    "text": "Land Use Permit ($150, valid 12 months) from the Planning Commission before the building permit: needs a site plan and engineered plans; Commission meets the 4th Thursday monthly; sign up with Shannon Smith 801-745-3420 at least 10 days ahead.",
    "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
   },
   "docs": {
    "list": [
     "Land Use Permit application with site plan and engineered plans",
     "Building Permit Application",
     "Electronic engineered plans",
     "Building Permit Checklist"
    ],
    "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
   },
   "fees": {
    "text": "Land Use Permit $150. Building permit cost set after plan review by Sunrise Engineering based on IRC-recommended fees.",
    "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
   },
   "review": {
    "text": "Plan review by Sunrise Engineering after submission; duration: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
   }
  }
 },
 {
  "key": "ut-weber-marriott-slaterville",
  "city": "Marriott-Slaterville",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "MARRIOTT-SLATERVILLE"
  ],
  "dept": {
   "name": "Marriott-Slaterville City Community Development",
   "phone": "801.627.1919",
   "address": "1570 West 400 North, Marriott-Slaterville, UT 84404",
   "url": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
  },
  "process": {
   "apply": {
    "text": "Building Permit Portal linked on the Building Permit Application page; supporting forms there: Inspection Checklist, Residential Building Permit Plan Submittal Requirements, Owner Builder Form, Storm Water Acknowledgment Letter, How to Draw a Site Plan.",
    "url": "https://www.marriott-slaterville.org/community-development/page/building-permit-application",
    "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application"
   }
  }
 },
 {
  "key": "ut-weber-plain-city",
  "city": "Plain City",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "PLAIN CITY"
  ],
  "dept": {
   "name": "Plain City Planning & Zoning / Building",
   "phone": "(801) 731-4908",
   "email": "tammyf@plaincityutah.gov",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.plaincityutah.gov/departments/planning-zoning/building"
  },
  "permit": {
   "text": "9-1-3: a building permit is secured from the city recorder with plans in duplicate; building inspector reviews within 10 days. Size exemption for sheds: unverified – confirm with the building dept",
   "exempt_max_sqft": null,
   "src": "https://codelibrary.amlegal.com/codes/plaincityut/latest/plaincity_ut/0-0-0-3371"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (zone-specific; RE-30/RE-40 zones are at https://codelibrary.amlegal.com/codes/plaincityut/latest/plaincity_ut/0-0-0-3922 - not read).",
   "src": "https://www.plaincityutah.gov/departments/planning-zoning/building"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.plaincityutah.gov/departments/planning-zoning/building"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.plaincityutah.gov/departments/planning-zoning/building"
  },
  "engineering": {
   "text": "9-1-3(A)(3): the building inspector may issue a certificate of exception in lieu of an engineer's statement, implying an engineer's statement is normally part of the permit file. Shed-specific trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://codelibrary.amlegal.com/codes/plaincityut/latest/plaincity_ut/0-0-0-3371"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.plaincityutah.gov/departments/planning-zoning/building"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.plaincityutah.gov/departments/planning-zoning/building"
  },
  "process": {
   "apply": {
    "text": "Written application with plans and specifications in duplicate to the city recorder.",
    "src": "https://codelibrary.amlegal.com/codes/plaincityut/latest/plaincity_ut/0-0-0-3371"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.plaincityutah.gov/departments/planning-zoning/building"
   },
   "docs": {
    "list": [
     "Written application",
     "Plans and specifications in duplicate conforming to the building code",
     "Final subdivision plat recorded and public improvements completed if in a subdivision"
    ],
    "src": "https://codelibrary.amlegal.com/codes/plaincityut/latest/plaincity_ut/0-0-0-3371"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/plaincityut/latest/plaincity_ut/0-0-0-3371"
   },
   "review": {
    "text": "Building inspector returns plans to the recorder within 10 days with approved/disapproved.",
    "src": "https://codelibrary.amlegal.com/codes/plaincityut/latest/plaincity_ut/0-0-0-3371"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.plaincityutah.gov/departments/planning-zoning/building"
   }
  }
 },
 {
  "key": "ut-weber-pleasant-view",
  "city": "Pleasant View",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "PLEASANT VIEW"
  ],
  "dept": {
   "name": "Pleasant View City Planning, Zoning & Building",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building"
  },
  "permit": {
   "text": "unverified – confirm with the building dept (building permit threshold). Apply via CityInspect; zoning applications via the GovWell portal.",
   "exempt_max_sqft": null,
   "src": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building"
  },
  "setbacks": {
   "side_ft": 10,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": 10,
   "text": "Ord. 2025-8 (RE-15 and RE-20 zones only; text read from a poor scan): accessory buildings other than garages sit at least 6 ft behind the main building; side setback 10 ft, or 1 ft from the eave drip if at least 6 ft behind the main building, and never closer than 10 ft to a dwelling on an adjacent lot. Other zones and rear setback: unverified – confirm with the building dept",
   "src": "https://cdnsm5-hosted.civiclive.com/UserFiles/Servers/Server_3898810/File/Municipal%20Code/2025-8-setback%20requirement%20for%20accessory%20%20buildings-RE-15%20&%20RE-20.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://cdnsm5-hosted.civiclive.com/UserFiles/Servers/Server_3898810/File/Municipal%20Code/2025-8-setback%20requirement%20for%20accessory%20%20buildings-RE-15%20&%20RE-20.pdf"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://cdnsm5-hosted.civiclive.com/UserFiles/Servers/Server_3898810/File/Municipal%20Code/2025-8-setback%20requirement%20for%20accessory%20%20buildings-RE-15%20&%20RE-20.pdf"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building"
  },
  "process": {
   "apply": {
    "text": "Building permits: CityInspect (link on Planning, Zoning & Building page). Planning/zoning applications: GovWell portal.",
    "url": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building",
    "src": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building"
   }
  }
 },
 {
  "key": "ut-weber-riverdale",
  "city": "Riverdale",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "RIVERDALE"
  ],
  "dept": {
   "name": "Riverdale City Community Development",
   "phone": "801-394-5541 ext. 1216",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.riverdaleutah.gov/department/community_development/index.php"
  },
  "permit": {
   "text": "A shed of 200 sq ft or less typically needs no building permit unless electrical or plumbing is added; over 200 sq ft needs a building permit (fee by valuation).",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
  },
  "setbacks": {
   "side_ft": 8,
   "rear_ft": 1,
   "house_ft": 6,
   "neighbor_ft": null,
   "text": "City FAQ: if the accessory building is at least 6 ft behind the main building, the setback may be as little as 1 ft from the property line (unless a utility easement applies); otherwise it must meet the zone's minimum side yard, typically 8 ft. No permanent structure in utility easements (5-10 ft typical).",
   "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
  },
  "height": {
   "max_ft": 20,
   "text": "Accessory building max 20 ft in a residential zone.",
   "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
  },
  "size": {
   "text": "Max 1,000 sq ft per accessory building; all accessory buildings together max 25% of the rear yard.",
   "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
  },
  "utilities": {
   "text": "A shed of 200 sq ft or less needs a permit if electrical or plumbing work is added.",
   "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.riverdaleutah.gov/department/community_development/index.php"
   }
  }
 },
 {
  "key": "ut-weber-weber-county-unincorporated",
  "city": "Weber County (unincorporated, Ogden Valley excluded)",
  "county": "Weber",
  "state": "UT",
  "aliases": [
   "WEBER COUNTY (UNINCORPORATED, OGDEN VALLEY EXCLUDED)"
  ],
  "dept": {
   "name": "Weber County Building Inspection",
   "phone": "801-399-8770",
   "address": "2380 Washington Blvd, Suite 270, Ogden, UT 84401",
   "url": "https://www.webercountyutah.gov/inspection/"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.webercountyutah.gov/inspection/"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Weber County Land Use Code not read; note Ogden Valley City is newly incorporated and has its own permits at ogdenvalley.gov/planning).",
   "src": "https://www.webercountyutah.gov/inspection/"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.webercountyutah.gov/inspection/"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.webercountyutah.gov/inspection/"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.webercountyutah.gov/inspection/"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.webercountyutah.gov/inspection/"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.webercountyutah.gov/inspection/"
  },
  "process": {
   "apply": {
    "text": "All building permit applications online at countyofweberut.portal.opengov.com (since March 30, 2026).",
    "url": "https://countyofweberut.portal.opengov.com",
    "src": "https://www.webercountyutah.gov/inspection/"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.webercountyutah.gov/inspection/"
   },
   "docs": {
    "list": [
     "Complete application items per the Weber County checklist (page says all items must be complete before review)"
    ],
    "unverified": true,
    "src": "https://www.webercountyutah.gov/inspection/"
   },
   "fees": {
    "text": "Plans reviewed to establish the permit fees; schedule: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.webercountyutah.gov/inspection/"
   },
   "review": {
    "text": "Allow fourteen working days for plan review; plans reviewed in the order received.",
    "src": "https://www.webercountyutah.gov/inspection/"
   },
   "inspections": {
    "text": "Inspections scheduled within 3 business days of request (AM 8:30-12:00 / PM 12:00-4:00); approved plans must be on site. Required Inspections List PDF on the page (not read).",
    "src": "https://www.webercountyutah.gov/inspection/"
   }
  }
 },
 {
  "key": "ut-davis-centerville",
  "city": "Centerville",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "CENTERVILLE"
  ],
  "dept": {
   "name": "Centerville City Building Division (contracted Building Official: Sunrise Engineering)",
   "phone": "Inspections 1-800-560-6151 (24 hr notice)",
   "email": "donna.wilkinson@centervilleutah.gov",
   "address": "655 N 1250 W, Centerville, UT",
   "url": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
  },
  "permit": {
   "text": "Building permits needed for accessory buildings, decks, garages etc. (page lists accessory buildings; no size exemption stated). Size exemption: unverified – confirm with the building dept",
   "exempt_max_sqft": null,
   "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
  },
  "process": {
   "apply": {
    "text": "All building permit applications and documents are submitted electronically by email to Donna Wilkinson (donna.wilkinson@centervilleutah.gov) using the building permit form on the Building & Renovating page.",
    "url": "https://www.centervilleutah.gov/living-here/building-and-renovating/",
    "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
   },
   "inspections": {
    "text": "Call 1-800-560-6151, 24-hour advance notice; inspections by Sunrise Engineering. Required list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/"
   }
  }
 },
 {
  "key": "ut-davis-clearfield",
  "city": "Clearfield",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "CLEARFIELD"
  ],
  "dept": {
   "name": "Clearfield City Community Development",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://clearfield.city/wp-content/uploads/2021/03/When-Do-I-Need-a-Building-Permit.pdf"
  },
  "permit": {
   "text": "11-13-38(G): accessory buildings over 200 sq ft need site plan approval and a building permit; 200 sq ft or less need site plan approval but no building permit if no utilities. (I) 120 sq ft or less, no utilities and 12 ft or lower: no design standards, site plan approval or building permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
  },
  "setbacks": {
   "side_ft": 2,
   "rear_ft": 2,
   "house_ft": 6,
   "neighbor_ft": 12,
   "text": "Table 38.1 (11-13-38): interior side 2 ft, rear 2 ft, 20 ft corner side on arterial, front 25-30 ft; 6 ft between accessory and principal building on the same lot; 12 ft between accessory building and principal buildings on an adjacent lot. 11-13-38(L): setback increases 1 ft for each foot above the height allowed at 2 ft. No accessory building in the required front yard; eaves may not cross the line; runoff stays on the lot.",
   "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
  },
  "height": {
   "max_ft": 25,
   "text": "Table 38.1 max height at the 2 ft setback: 25 ft lots 15,000 sq ft+; 20 ft for 9,000-14,999 sq ft; 18 ft for 8,999 sq ft or less. Never over 30 ft or the principal building's height, whichever is less.",
   "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
  },
  "size": {
   "text": "Total parcel coverage (all buildings): 20% for 43,560 sq ft+; 30% for 15,000-43,559; 40% for under 15,000. Detached garage minimum 400 sq ft (2-car).",
   "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
  },
  "engineering": {
   "text": "No stamped-plan trigger for sheds in the code section read. unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
  },
  "utilities": {
   "text": "Utilities to a 200 sq ft or smaller accessory building remove the building-permit exemption (11-13-38(G)).",
   "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398"
   }
  }
 },
 {
  "key": "ut-davis-clinton",
  "city": "Clinton",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "CLINTON"
  ],
  "dept": {
   "name": "Clinton City Community Development",
   "phone": "(801) 614-0740",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.clintoncity.net/DocumentCenter/View/103/Do-I-Need-a-Permit-PDF-"
  },
  "permit": {
   "text": "Small yard sheds under 200 sq ft, no taller than 16 ft and one story are permitted in all zones without a building permit (handout rev. 2019); no electric, gas or plumbing. Larger or with utilities: building permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
  },
  "setbacks": {
   "side_ft": 3,
   "rear_ft": 3,
   "house_ft": 6,
   "neighbor_ft": null,
   "text": "Handout: shed in the backyard only; 6 ft from the home; 3 ft from rear and side lines (eaves may encroach up to 1 ft); cannot be taller than the home; roof runoff must drain onto the same lot. Rules for sheds over 200 sq ft: unverified – confirm with the building dept",
   "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
  },
  "height": {
   "max_ft": 16,
   "text": "No taller than 16 ft (one story) and no taller than the home for the no-permit shed.",
   "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
  },
  "utilities": {
   "text": "Electrical, gas or plumbing to the shed requires a building permit.",
   "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout"
   }
  }
 },
 {
  "key": "ut-davis-farmington",
  "city": "Farmington",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "FARMINGTON"
  ],
  "dept": {
   "name": "Farmington City Permits & Inspections",
   "phone": "unverified – confirm with the building dept",
   "address": "160 S Main, Farmington, UT",
   "url": "https://www.farmington.utah.gov/193/Permits-Inspections"
  },
  "permit": {
   "text": "Permits required for new construction, additions, decks, garages, renovations, accessory structures, etc. (no size exemption stated on the page). City ordinance 2026-41 changed accessory building setbacks (dropped a 15-ft rule per local news); text not read.",
   "exempt_max_sqft": null,
   "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Ordinance 2026-41 amended accessory building setbacks: https://codelibrary.amlegal.com/codes/farmingtonut/latest/farmington_ut/0-0-0-36074 - not read).",
   "src": "https://codelibrary.amlegal.com/codes/farmingtonut/latest/farmington_ut/0-0-0-36074"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
  },
  "engineering": {
   "text": "Permit packet requires two sets of plans and engineering calculations wet-stamped by an engineer (page describes the general permit packet; applies to submitted building plans). ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
  },
  "process": {
   "apply": {
    "text": "Building Permit Packet from City Hall (160 S Main) or downloadable from the city site.",
    "url": "https://www.farmington.utah.gov/193/Permits-Inspections",
    "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
   },
   "docs": {
    "list": [
     "Two sets of plans to scale and engineering calculations wet-stamped by an engineer",
     "Three copies of a site plan including grading and drainage",
     "Completed application with contractor information"
    ],
    "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
   },
   "fees": {
    "text": "Plan review fee $75 single family residence, $25 for smaller projects (basements, additions, remodels), $250 commercial; permit fees for sheds: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
   },
   "review": {
    "text": "Plan check takes approximately 3 to 4 weeks.",
    "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
   }
  }
 },
 {
  "key": "ut-davis-layton",
  "city": "Layton",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "LAYTON"
  ],
  "dept": {
   "name": "Layton City Community Development - Building Division (Permits & Inspections)",
   "phone": "(801) 336-3760",
   "address": "437 N Wasatch Dr, Layton, UT 84041",
   "url": "https://www.laytoncityutah.gov/LC/CD/BuildingDivision"
  },
  "permit": {
   "text": "Building permits required for all sheds larger than 200 sq ft; all sheds must meet required setbacks (contact Community Development).",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.laytoncityutah.gov/LC/City/FAQ"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Layton zoning code not read; the Building Division has a 'Detached Garage / Shed' handout).",
   "src": "https://www.laytoncityutah.gov/LC/CD/BuildingDivision"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.laytoncityutah.gov/LC/City/FAQ"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.laytoncityutah.gov/LC/City/FAQ"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.laytoncityutah.gov/LC/City/FAQ"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.laytoncityutah.gov/LC/City/FAQ"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.laytoncityutah.gov/LC/City/FAQ"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.laytoncityutah.gov/LC/CD/BuildingDivision"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.laytoncityutah.gov/LC/CD/BuildingDivision"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.laytoncityutah.gov/LC/CD/BuildingDivision"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.laytoncityutah.gov/LC/CD/BuildingDivision"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.laytoncityutah.gov/LC/CD/BuildingDivision"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.laytoncityutah.gov/LC/CD/BuildingDivision"
   }
  }
 },
 {
  "key": "ut-davis-north-salt-lake",
  "city": "North Salt Lake",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "NORTH SALT LAKE"
  ],
  "dept": {
   "name": "North Salt Lake Community & Economic Development / Building",
   "phone": "(801) 335-8700",
   "address": "10 East Center Street, North Salt Lake, UT 84054",
   "url": "https://www.nslcity.gov/97/Building"
  },
  "permit": {
   "text": "Accessory structures 200 sq ft and larger need a building permit; any with power, plumbing or heating need a building permit. Under 200 sq ft need a no-fee land use permit (zoning review only).",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://www.nslcity.gov/97/Building"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "Land use permit form requires a site plan with distances to property lines, other structures and neighbors' homes; the required distances are zone-specific and not printed on the form. unverified – confirm with the building dept",
   "src": "https://www.nslcity.org/DocumentCenter/View/882/Accessory-Structure-Land-Use-Permit-Application?bidId="
  },
  "height": {
   "max_ft": 20,
   "text": "Land use permit form (under 200 sq ft): max footprint 199 sq ft; max height 14 ft to wall plate and 20 ft to roof peak.",
   "src": "https://www.nslcity.org/DocumentCenter/View/882/Accessory-Structure-Land-Use-Permit-Application?bidId="
  },
  "size": {
   "text": "Under-200 sq ft land use permit: footprint max 199 sq ft. Larger: unverified – confirm with the building dept",
   "src": "https://www.nslcity.org/DocumentCenter/View/882/Accessory-Structure-Land-Use-Permit-Application?bidId="
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.nslcity.gov/97/Building"
  },
  "utilities": {
   "text": "Power, plumbing or heating makes it a building-permit structure (Building page).",
   "src": "https://www.nslcity.gov/97/Building"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.nslcity.gov/97/Building"
  },
  "process": {
   "apply": {
    "text": "Building permits through the city's online account portal (login on the Building page). Under 200 sq ft: Residential Accessory Structure Land Use Permit application with a stamped/approved site plan.",
    "url": "https://www.nslcity.gov/97/Building",
    "src": "https://www.nslcity.gov/97/Building"
   },
   "zoning_step": {
    "text": "Land use permit = zoning compliance review only (no fee, no inspections) for accessory structures under 200 sq ft; building permit needed if you add plumbing, electrical or mechanical or grow to 200 sq ft+.",
    "src": "https://www.nslcity.org/DocumentCenter/View/882/Accessory-Structure-Land-Use-Permit-Application?bidId="
   },
   "docs": {
    "list": [
     "Land use permit application (under 200 sq ft)",
     "Site plan with property boundaries, existing and proposed structures, distances to property lines, other structures, and neighboring homes"
    ],
    "src": "https://www.nslcity.org/DocumentCenter/View/882/Accessory-Structure-Land-Use-Permit-Application?bidId="
   },
   "fees": {
    "text": "Land use permit: no fee. Building permit fee schedule: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.nslcity.org/DocumentCenter/View/882/Accessory-Structure-Land-Use-Permit-Application?bidId="
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.nslcity.gov/97/Building"
   },
   "inspections": {
    "text": "Land-use-permit sheds: no site inspections. Building permit inspections: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.nslcity.org/DocumentCenter/View/882/Accessory-Structure-Land-Use-Permit-Application?bidId="
   }
  }
 },
 {
  "key": "ut-davis-syracuse",
  "city": "Syracuse",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "SYRACUSE"
  ],
  "dept": {
   "name": "Syracuse City Building Department",
   "phone": "801-825-1477 option 4 (inspections); Building Official Brian Lemmons 801-614-9676",
   "email": "blemmons@syracuseut.gov",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.syracuseut.gov/160/Building"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.syracuseut.gov/160/Building"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.syracuseut.gov/160/Building"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.syracuseut.gov/160/Building"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.syracuseut.gov/160/Building"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.syracuseut.gov/160/Building"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.syracuseut.gov/160/Building"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.syracuseut.gov/160/Building"
  },
  "process": {
   "apply": {
    "text": "Submit residential building permit applications and plans digitally via the online form on the Building page; review the application portal checklist first (Do I Need a Building Permit; Residential Plan Submittal; Residential Required Inspection Checklist).",
    "url": "https://www.syracuseut.gov/160/Building",
    "src": "https://www.syracuseut.gov/160/Building"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.syracuseut.gov/160/Building"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.syracuseut.gov/160/Building"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.syracuseut.gov/160/Building"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.syracuseut.gov/160/Building"
   },
   "inspections": {
    "text": "All permits require inspections; schedule at 801-825-1477 option 4 or email blemmons@syracuseut.gov. Required list for sheds: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.syracuseut.gov/160/Building"
   }
  }
 },
 {
  "key": "ut-davis-woods-cross",
  "city": "Woods Cross",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "WOODS CROSS"
  ],
  "dept": {
   "name": "Woods Cross City Building Division",
   "phone": "801-292-4421",
   "address": "1555 South 800 West, Woods Cross, UT 84087 (Mon-Thu 7:30-5:30)",
   "url": "https://www.woodscross.gov/194/Building-Services"
  },
  "permit": {
   "text": "Building permit and all inspections required for a detached garage, shed or pole barn larger than 200 sq ft. 200 sq ft or less: no building permit, but electrical/mechanical/plumbing added needs its own permit and inspections.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
  },
  "setbacks": {
   "side_ft": 3,
   "rear_ft": 3,
   "house_ft": 6,
   "neighbor_ft": 15,
   "text": "12-6-102(g): accessory structures at least 6 ft from the primary dwelling, 3 ft from side and rear property lines, 20 ft on corner-lot street side (3 ft allowed in limited cases: max 14 ft peak, 6 ft site-obscuring fence, behind the dwelling, etc.). At least 15 ft from dwellings on adjacent lots. Not over utility easements. If not behind the rear line of the dwelling it must meet the dwelling's setbacks.",
   "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
  },
  "height": {
   "max_ft": 14,
   "text": "12-6-103(b): 14 ft to the roof peak when 3 ft from a side/rear line; over 14 ft adds 1 ft of setback per foot to a max of 20 ft; never higher than the roofline of the dwelling.",
   "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
  },
  "size": {
   "text": "Accessory structures may not cover more than 25% of the rear yard nor have a larger footprint than the primary dwelling.",
   "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
  },
  "engineering": {
   "text": "Proposed structure larger than 800 sq ft: stamped engineering from a Utah-licensed Structural Engineer is required as part of the plans. Between 200 and 800 sq ft: no stamp required by this sheet. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
  },
  "utilities": {
   "text": "Electrical, mechanical or plumbing added to a shed 200 sq ft or less requires its own permit and inspections.",
   "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
  },
  "process": {
   "apply": {
    "text": "Submit signed application and drawings through the Woods Cross City Inspect portal (link on the Building Services page).",
    "url": "https://www.woodscross.gov/194/Building-Services",
    "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
   },
   "zoning_step": {
    "text": "Must comply with Zoning Department setbacks/height/size/easements; questions to Community Development 801-292-4421.",
    "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
   },
   "docs": {
    "list": [
     "Site plan",
     "Construction plans: floor plan with outlets/lights/switches and dimensions, elevations with height from lowest grade to peak, section drawings (roof, trusses, walls, footings)",
     "Stamped engineering from a Utah licensed Structural Engineer if over 800 sq ft",
     "Signed application"
    ],
    "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
   },
   "fees": {
    "text": "Permit fees are based on square footage being finished and are charged after plan review; amounts not on the sheet. Fees under $1,500 payable through the portal; more by e-check or paper check.",
    "unverified": true,
    "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
   },
   "review": {
    "text": "Plan review takes approximately 14-21 working days from a complete submittal.",
    "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
   },
   "inspections": {
    "text": "All required inspections apply to detached structures over 200 sq ft; the list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
   }
  }
 },
 {
  "key": "ut-davis-fruit-heights",
  "city": "Fruit Heights",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "FRUIT HEIGHTS"
  ],
  "dept": {
   "name": "Fruit Heights City Building Permits",
   "phone": "unverified – confirm with the building dept",
   "email": "ckunkel@fruitheights.gov",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.fruitheights.gov/251/Building-Permits"
  },
  "permit": {
   "text": "Building permit required for an accessory structure over 200 sq ft.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.fruitheights.gov/251/Building-Permits"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Fruit Heights municipal code not read).",
   "src": "https://www.fruitheights.gov/201/Municipal-Code"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.fruitheights.gov/251/Building-Permits"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.fruitheights.gov/251/Building-Permits"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.fruitheights.gov/251/Building-Permits"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.fruitheights.gov/251/Building-Permits"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.fruitheights.gov/251/Building-Permits"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.fruitheights.gov/251/Building-Permits"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.fruitheights.gov/251/Building-Permits"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.fruitheights.gov/251/Building-Permits"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.fruitheights.gov/251/Building-Permits"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.fruitheights.gov/251/Building-Permits"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.fruitheights.gov/251/Building-Permits"
   }
  }
 },
 {
  "key": "ut-davis-south-weber",
  "city": "South Weber",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "SOUTH WEBER"
  ],
  "dept": {
   "name": "South Weber City Building",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf"
  },
  "permit": {
   "text": "No permit for one-story detached storage sheds 200 sq ft and smaller on one- and two-family lots (site plan approval still needed per the sheet's note for commercial/multi-family). Sheds exceeding 200 sq ft need a permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "Accessory building setbacks are set in each zone's regulations (Title 10); zone sections not read. 10-11-3 (D) covers agricultural buildings only. unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/southweberut/latest/southweber_ut/0-0-0-5401"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/southweberut/latest/southweber_ut/0-0-0-5401"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/southweberut/latest/southweber_ut/0-0-0-5401"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf"
  },
  "utilities": {
   "text": "Electrical, plumbing and mechanical work require permits (Do I need a permit sheet).",
   "src": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf"
   }
  }
 },
 {
  "key": "ut-davis-sunset",
  "city": "Sunset",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "SUNSET"
  ],
  "dept": {
   "name": "Sunset City Offices / Building Official",
   "phone": "801-614-9102 or 801-614-9155; inspections 801-614-9103 (24 hr notice)",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.sunsetut.gov/173/Building-Permits"
  },
  "permit": {
   "text": "Permit needed for sheds over 200 square feet and for garages/carports.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.sunsetut.gov/173/Building-Permits"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.sunsetut.gov/173/Building-Permits"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.sunsetut.gov/173/Building-Permits"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.sunsetut.gov/173/Building-Permits"
  },
  "engineering": {
   "text": "Commercial plans must be stamped by a Utah State engineer. Residential/shed stamp rule: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.sunsetut.gov/173/Building-Permits"
  },
  "utilities": {
   "text": "Electrical and plumbing work needs a permit.",
   "src": "https://www.sunsetut.gov/173/Building-Permits"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.sunsetut.gov/173/Building-Permits"
  },
  "process": {
   "apply": {
    "text": "Online: log in or create an account via the link on the Building Permits page, or in person at the City Offices with 2 sets of building plans and a site plan.",
    "url": "https://www.sunsetut.gov/173/Building-Permits",
    "src": "https://www.sunsetut.gov/173/Building-Permits"
   },
   "zoning_step": {
    "text": "Some uses may need a conditional use permit through Planning Commission and City Council.",
    "src": "https://www.sunsetut.gov/173/Building-Permits"
   },
   "docs": {
    "list": [
     "2 sets of building plans and a site plan (residential)",
     "Permit application"
    ],
    "src": "https://www.sunsetut.gov/173/Building-Permits"
   },
   "fees": {
    "text": "Permit fee per Appendix L of the IRC fee schedule ($24 permits include one inspection; $47/hr for each additional); plan check for residential remodel and accessory building is 40% of the permit fee; re-plan check $50; 1% state surcharge.",
    "src": "https://www.sunsetut.gov/173/Building-Permits"
   },
   "review": {
    "text": "Plans go to the Building Official (and possibly Fire Chief) for review; time: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.sunsetut.gov/173/Building-Permits"
   },
   "inspections": {
    "text": "Call 801-614-9103 24 hours in advance to schedule. Required list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.sunsetut.gov/173/Building-Permits"
   }
  }
 },
 {
  "key": "ut-davis-west-bountiful",
  "city": "West Bountiful",
  "county": "Davis",
  "state": "UT",
  "aliases": [
   "WEST BOUNTIFUL"
  ],
  "dept": {
   "name": "West Bountiful City Permits",
   "phone": "(801) 292-4486",
   "email": "Permits@WBcityut.gov",
   "address": "550 North 800 West, West Bountiful, UT 84087 (Mon-Thu 7:30-5:00, Fri 7:30-3:00)",
   "url": "https://wbcityut.gov/building-permits/"
  },
  "permit": {
   "text": "Accessory structures and single-level sheds under 200 sq ft need no building permit but must follow zoning; electrical/plumbing needs its own permit. Accessory structures and sheds 200 sq ft and larger need a permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://wbcityut.gov/building-permits/"
  },
  "setbacks": {
   "side_ft": 6,
   "rear_ft": 6,
   "house_ft": 8,
   "neighbor_ft": null,
   "text": "Accessory buildings: not in any required front, side or street side yard setback; under 20 ft tall: side and rear 6 ft (3 ft if adjacent walls are fire-rated); 8 ft from the main structure; nothing over a recorded easement. Corner lot street side only if behind the main structure, 3 ft from street side line, 200 sq ft or less and 9 ft tall max. Buildings over 20 ft: use the zone's setbacks (R-1-10, R-1-22, A-1).",
   "src": "https://wbcityut.gov/accessory-buildings/"
  },
  "height": {
   "max_ft": null,
   "text": "Under 20 ft: 6 ft setbacks; over 20 ft per zone (not read). Cap: unverified – confirm with the building dept",
   "src": "https://wbcityut.gov/accessory-buildings/"
  },
  "size": {
   "text": "Accessory structures together may cover at most 35% of the rear yard (or rear plus street side yard behind the main structure on a corner lot).",
   "src": "https://wbcityut.gov/accessory-buildings/"
  },
  "engineering": {
   "text": "Building permit plans are required to be wet-stamped/signed by a licensed engineer (permit submittal requirements), with structural calculations for structural work. Applies to permit-required buildings (200 sq ft+); same as ShedPro policy.",
   "src": "https://wbcityut.gov/building-permits/"
  },
  "utilities": {
   "text": "Electrical/plumbing added to a shed under 200 sq ft requires a permit for that portion.",
   "src": "https://wbcityut.gov/building-permits/"
  },
  "climate": {
   "snow": "34 psf ground snow load",
   "wind": "120 mph (3-sec gust); seismic D-2 or E depending on site",
   "frost_in": 30,
   "src": "https://wbcityut.gov/building-permits/"
  },
  "process": {
   "apply": {
    "text": "Email the permit package to Permits@WBCityut.gov (or deliver to city hall); questions 801-292-4486.",
    "url": "https://wbcityut.gov/building-permits/",
    "src": "https://wbcityut.gov/building-permits/"
   },
   "zoning_step": {
    "text": "Zoning compliance reviewed with the permit (Title 17 accessory building rules).",
    "src": "https://wbcityut.gov/accessory-buildings/"
   },
   "docs": {
    "list": [
     "Building Permit Application (signed)",
     "Owner/Builder Certification if not a general contractor",
     "Two copies of: 11x17 site plan (setbacks, easements, distance to main structure, drainage) and 11x17 building plans wet-stamped by a licensed engineer with height to peak and square footage",
     "Structural calculations"
    ],
    "src": "https://wbcityut.gov/building-permits/"
   },
   "fees": {
    "text": "Deposit for accessory structures $100 due with a complete package before plan review begins; full fee schedule not read.",
    "unverified": true,
    "src": "https://wbcityut.gov/building-permits/"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://wbcityut.gov/building-permits/"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://wbcityut.gov/building-permits/"
   }
  }
 },
 {
  "key": "ut-box-elder-box-elder-county-unincorporated",
  "city": "Box Elder County (unincorporated)",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "BOX ELDER COUNTY (UNINCORPORATED)"
  ],
  "dept": {
   "name": "Box Elder County Building Permits / Inspections",
   "phone": "435-734-2634; Chief Building Official Codey Illum 435-734-3303",
   "email": "cillum@boxeldercountyut.gov",
   "address": "1 S Main St, Room 19, Brigham City, UT 84302 (Mon-Fri 8-5)",
   "url": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "permit": {
   "text": "County has a separate 'Residential Accessory Structures Less Than 600 Sq Ft Requirements' sheet (PDF, not read). Permit threshold: unverified – confirm with the building dept",
   "exempt_max_sqft": null,
   "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "5-1-150: accessory buildings must meet the setback distances for the zone the lot is in (zone chapters not read). unverified – confirm with the building dept",
   "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/423/Chapter-5-1-Regulation-Applicable-to-All-Zones-PDF"
  },
  "height": {
   "max_ft": 35,
   "text": "5-1-150: accessory building to a 1-4 family dwelling max 35 ft (agricultural buildings excepted).",
   "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/423/Chapter-5-1-Regulation-Applicable-to-All-Zones-PDF"
  },
  "size": {
   "text": "5-1-160: accessory buildings together in a residential district cover at most 25% of the lot or parcel.",
   "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/423/Chapter-5-1-Regulation-Applicable-to-All-Zones-PDF"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "process": {
   "apply": {
    "text": "Online submission through the county permits portal on the Building Permits page; send complete documents.",
    "url": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection",
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "docs": {
    "list": [
     "Residential Building Permit Submittal Required Documents (PDF)",
     "Residential Accessory Structures Less Than 600 Sq Ft Requirements (PDF)",
     "Design Criteria (PDF)",
     "Owner Builder Form if applicable"
    ],
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "review": {
    "text": "Standard processing time for all permits is 7 to 10 business days once all documents are received.",
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "inspections": {
    "text": "Required Inspections PDF on the Building Permits page (not read).",
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   }
  }
 },
 {
  "key": "ut-box-elder-brigham-city",
  "city": "Brigham City",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "BRIGHAM CITY"
  ],
  "dept": {
   "name": "Brigham City Community & Economic Development",
   "phone": "(435) 734-6604",
   "address": "20 North Main, 2nd floor, Brigham City Hall, Brigham City, UT 84302",
   "url": "https://www.bcutah.gov/o/brighamcity/page/building-permits-and-inspections"
  },
  "permit": {
   "text": "Information sheet (updated 3/30/2016): building permit required for accessory buildings over 200 sq ft; 200 sq ft or less needs no building permit but must get zoning clearance for location and still meet building code. Sheet is old; confirm.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
  },
  "setbacks": {
   "side_ft": 1,
   "rear_ft": 1,
   "house_ft": null,
   "neighbor_ft": 10,
   "text": "2016 info sheet (old code section 29.12): accessory 200 sq ft or less: 1 ft side and rear; over 200 sq ft: 5 ft side (when 60 ft or more from the front line) and 5 ft rear; not closer than 10 ft to a dwelling on an adjacent lot in R-1-8 to R-M zones (15 ft in R-1-40); corner street side 20 ft; no accessory buildings in front yards. Table is a poor scan; the city code is now numbered 156 (e.g. 156.118 side yards, https://codelibrary.amlegal.com/codes/brighamcityut/latest/brighamcity_ut/0-0-0-20640) - confirm current numbers. Distance from own house: unverified – confirm with the building dept",
   "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
  },
  "height": {
   "max_ft": 20,
   "text": "2016 info sheet: max 20 ft, interior wall height max 8 ft if within 5 ft of the property line.",
   "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
  },
  "size": {
   "text": "2016 info sheet: accessory buildings limited to 25% of the rear yard (text partly garbled); lot coverage by zone 20-50%.",
   "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
  },
  "process": {
   "apply": {
    "text": "Submit to Community & Economic Development, 2nd floor Brigham City Hall.",
    "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
   },
   "zoning_step": {
    "text": "Zoning clearance needs a site plan (all accessory buildings, even under 200 sq ft).",
    "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
   },
   "docs": {
    "list": [
     "Site plan",
     "Building permit application",
     "Complete blueprint drawings of the accessory building (over 200 sq ft)"
    ],
    "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
   },
   "review": {
    "text": "Allow a minimum of two weeks.",
    "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf"
   }
  }
 },
 {
  "key": "ut-box-elder-elwood",
  "city": "Elwood",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "ELWOOD"
  ],
  "dept": {
   "name": "Elwood Town Building Permits & Inspections",
   "phone": "Building Official Stuart Murry 801-940-6478; Town (435) 257-5518",
   "address": "5235 W 8800 N, Elwood, UT 84337",
   "url": "https://elwoodtown.gov/building-permits-and-inspections"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://elwoodtown.gov/building-permits-and-inspections"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (zone standards in Elwood code 155.187 not read).",
   "src": "https://codelibrary.amlegal.com/codes/elwoodut/latest/elwood_ut/0-0-0-5149"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://elwoodtown.gov/building-permits-and-inspections"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://elwoodtown.gov/building-permits-and-inspections"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://elwoodtown.gov/building-permits-and-inspections"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://elwoodtown.gov/building-permits-and-inspections"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://elwoodtown.gov/building-permits-and-inspections"
  },
  "process": {
   "apply": {
    "text": "Download the forms on the Building Permits page or call the Building Official; Call Blue Stakes (800-662-4111) before digging.",
    "url": "https://elwoodtown.gov/building-permits-and-inspections",
    "src": "https://elwoodtown.gov/building-permits-and-inspections"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://elwoodtown.gov/building-permits-and-inspections"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://elwoodtown.gov/building-permits-and-inspections"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://elwoodtown.gov/building-permits-and-inspections"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://elwoodtown.gov/building-permits-and-inspections"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://elwoodtown.gov/building-permits-and-inspections"
   }
  }
 },
 {
  "key": "ut-box-elder-garland",
  "city": "Garland",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "GARLAND"
  ],
  "dept": {
   "name": "Garland City (permits via Beacon Code Consultants)",
   "phone": "(435) 257-3118",
   "email": "office@garlandutah.gov",
   "address": "72 North Main Street, Garland, UT 84312",
   "url": "https://www.garlandutah.gov/building-permits/"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.garlandutah.gov/building-permits/"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": 50,
   "neighbor_ft": null,
   "text": "9-11-3(B): no detached accessory building closer than 50 ft to any main building, except a detached private garage which may be adjacent to the dwelling. Side/rear setbacks are zone-specific: unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/garlandut/latest/garland_ut/0-0-0-2922"
  },
  "height": {
   "max_ft": null,
   "text": "9-11-11 (maximum height of accessory building) not read. unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/garlandut/latest/garland_ut/0-0-0-2927"
  },
  "size": {
   "text": "9-11-5: accessory buildings together in a residential zone may cover at most 25% of the rear yard.",
   "src": "https://codelibrary.amlegal.com/codes/garlandut/latest/garland_ut/0-0-0-2927"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.garlandutah.gov/building-permits/"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.garlandutah.gov/building-permits/"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.garlandutah.gov/building-permits/"
  },
  "process": {
   "apply": {
    "text": "Online building permit application through Beacon Code Consultants (register/login via the button on the city's Building Permits page); contact Tyler Seaman with questions.",
    "url": "https://www.garlandutah.gov/building-permits/",
    "src": "https://www.garlandutah.gov/building-permits/"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.garlandutah.gov/building-permits/"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.garlandutah.gov/building-permits/"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.garlandutah.gov/building-permits/"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.garlandutah.gov/building-permits/"
   },
   "inspections": {
    "text": "Schedule by email to beaconcodeconsultants@gmail.com. Required list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.garlandutah.gov/building-permits/"
   }
  }
 },
 {
  "key": "ut-box-elder-perry",
  "city": "Perry",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "PERRY"
  ],
  "dept": {
   "name": "Perry City Building / Planning & Zoning",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.perrycityut.gov/index.htm"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.perrycityut.gov/index.htm"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Perry code not found in readable form; do not use the Elk Ridge accessory text that appears in some search results).",
   "src": "https://www.perrycityut.gov/index.htm"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.perrycityut.gov/index.htm"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.perrycityut.gov/index.htm"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.perrycityut.gov/index.htm"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.perrycityut.gov/index.htm"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.perrycityut.gov/index.htm"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.perrycityut.gov/index.htm"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.perrycityut.gov/index.htm"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.perrycityut.gov/index.htm"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.perrycityut.gov/index.htm"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.perrycityut.gov/index.htm"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.perrycityut.gov/index.htm"
   }
  }
 },
 {
  "key": "ut-box-elder-willard",
  "city": "Willard",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "WILLARD"
  ],
  "dept": {
   "name": "Willard City Planning and Zoning",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.willardcityut.gov/planning-and-zoning.html"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.willardcityut.gov/planning-and-zoning.html"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Willard Ord. 2026-02 revised accessory building area coverage, setbacks and height; local news reports a 25 ft accessory height; official text not read).",
   "src": "https://www.willardcityut.gov/planning-and-zoning.html"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.willardcityut.gov/planning-and-zoning.html"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.willardcityut.gov/planning-and-zoning.html"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.willardcityut.gov/planning-and-zoning.html"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.willardcityut.gov/planning-and-zoning.html"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.willardcityut.gov/planning-and-zoning.html"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.willardcityut.gov/planning-and-zoning.html"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.willardcityut.gov/planning-and-zoning.html"
   },
   "docs": {
    "list": [
     "Building Permit Submittal Requirements and Building Permit Application (both linked on the city Planning and Zoning page; contents not read)"
    ],
    "unverified": true,
    "src": "https://www.willardcityut.gov/planning-and-zoning.html"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.willardcityut.gov/planning-and-zoning.html"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.willardcityut.gov/planning-and-zoning.html"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.willardcityut.gov/planning-and-zoning.html"
   }
  }
 },
 {
  "key": "ut-utah-american-fork",
  "city": "American Fork",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "AMERICAN FORK"
  ],
  "dept": {
   "name": "American Fork City Building Department",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.americanfork.gov/FAQ.aspx?QID=155"
  },
  "permit": {
   "text": "Detached garages and sheds over 200 sq ft need a permit; buildings less than 200 sq ft do not but must meet setbacks and municipal code for the zone (exactly 200 sq ft not addressed).",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://www.americanfork.gov/FAQ.aspx?QID=155"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (zone-specific; e.g. American Fork code 17.4 sections not read).",
   "src": "https://americanfork.gov/1318/Residential-Accessory-Structure-Site-Pla"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.americanfork.gov/FAQ.aspx?QID=155"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.americanfork.gov/FAQ.aspx?QID=155"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.americanfork.gov/FAQ.aspx?QID=155"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.americanfork.gov/FAQ.aspx?QID=155"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.americanfork.gov/FAQ.aspx?QID=155"
  },
  "process": {
   "apply": {
    "text": "Residential Accessory Structure Site Plan application with a Concept Plan Review Meeting first (Tuesdays 9:00-11:30, 30-min slots); applications accepted Mondays 7:00-4:00 (Tuesday after a holiday).",
    "url": "https://americanfork.gov/1318/Residential-Accessory-Structure-Site-Pla",
    "src": "https://americanfork.gov/1318/Residential-Accessory-Structure-Site-Pla"
   },
   "zoning_step": {
    "text": "Concept Plan Review with the Development Review Committee, then the site plan application.",
    "src": "https://americanfork.gov/1318/Residential-Accessory-Structure-Site-Pla"
   },
   "docs": {
    "list": [
     "Concept Plan Review Meeting application",
     "Professionally drafted, to-scale plans using the required file naming convention [FileName]_[ProjectName]_[YYYYMMDD]_[VersionNumber]"
    ],
    "src": "https://americanfork.gov/1318/Residential-Accessory-Structure-Site-Pla"
   },
   "fees": {
    "text": "Review and inspection fees billed hourly per the General Fee Schedule (amounts not read).",
    "unverified": true,
    "src": "https://americanfork.gov/1318/Residential-Accessory-Structure-Site-Pla"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://americanfork.gov/1318/Residential-Accessory-Structure-Site-Pla"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://americanfork.gov/1318/Residential-Accessory-Structure-Site-Pla"
   }
  }
 },
 {
  "key": "ut-utah-eagle-mountain",
  "city": "Eagle Mountain",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "EAGLE MOUNTAIN"
  ],
  "dept": {
   "name": "Eagle Mountain City Building Department",
   "phone": "unverified – confirm with the building dept",
   "email": "buildinginspections@eaglemountain.gov",
   "address": "unverified – confirm with the building dept",
   "url": "https://eaglemountain.gov/government/building/"
  },
  "permit": {
   "text": "Permit required for sheds over 200 sq ft and for sheds with electric or plumbing of any size; carports and garages also.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Eagle Mountain Title 17 not read).",
   "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
  },
  "engineering": {
   "text": "Handout says a permit ensures the structure is engineered to minimum safety requirements; stamp trigger for sheds: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
  },
  "utilities": {
   "text": "Sheds with electric or plumbing (any size) need a permit.",
   "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf"
   }
  }
 },
 {
  "key": "ut-utah-elk-ridge",
  "city": "Elk Ridge",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "ELK RIDGE"
  ],
  "dept": {
   "name": "Elk Ridge City",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.utah.gov/pmn/files/1523238.pdf"
  },
  "permit": {
   "text": "10-12-5(G): every accessory building that is not a 'portable accessory building' needs a building permit before work. Portable = 200 sq ft or less, on skids/no concrete footings or floor, 12 ft or lower. Even portable ones need a permit and inspection if solar, 120V+ electrical or any utility is connected.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.utah.gov/pmn/files/1523238.pdf"
  },
  "setbacks": {
   "side_ft": 8,
   "rear_ft": 8,
   "house_ft": 6,
   "neighbor_ft": null,
   "text": "10-12-5(E) (text from a public-notice copy of the Elk Ridge ordinance; confirm it is the adopted version): side and rear 8 ft from interior property lines and not on a public utility easement (portable buildings may sit on a PUE at owner's risk); behind the front setback; a building 6 ft or less from the principal building is treated as part of it. No roof drainage onto neighbors.",
   "src": "https://www.utah.gov/pmn/files/1523238.pdf"
  },
  "height": {
   "max_ft": 30,
   "text": "10-12-5(F): max 30 ft; portable accessory buildings max 12 ft.",
   "src": "https://www.utah.gov/pmn/files/1523238.pdf"
  },
  "size": {
   "text": "10-12-5(D): accessory buildings may cover at most 15% of the combined rear and side yard area and at most 8% of the total lot area, whichever is less.",
   "src": "https://www.utah.gov/pmn/files/1523238.pdf"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.utah.gov/pmn/files/1523238.pdf"
  },
  "utilities": {
   "text": "Portable accessory building needs permit and inspection when solar, 120V+ electric or any utility connection is added (10-12-5(G)(2)).",
   "src": "https://www.utah.gov/pmn/files/1523238.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.utah.gov/pmn/files/1523238.pdf"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1523238.pdf"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1523238.pdf"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1523238.pdf"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1523238.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1523238.pdf"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1523238.pdf"
   }
  }
 },
 {
  "key": "ut-utah-lehi",
  "city": "Lehi",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "LEHI"
  ],
  "dept": {
   "name": "Lehi City Building Division / Planning",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf"
  },
  "permit": {
   "text": "Residential detached garage/shed over 200 sq ft: building permit via the Building Permit Submittal Portal.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf"
  },
  "setbacks": {
   "side_ft": 2,
   "rear_ft": 2,
   "house_ft": null,
   "neighbor_ft": 12,
   "text": "Ch. 26 (Sec 26.050/26.070, amended 10/2024): not within required utility easements; at least 12 ft from a dwelling on an adjacent lot; no accessory buildings in required front yard; setbacks include eaves. Side/rear by building height (if 6 ft to the rear of the principal building, or 10 ft side-yard clearance for side): under 16 ft: 2 ft; 16-24 ft: 5 ft; over 24 ft: 8 ft (light-frame 600 sq ft or less, eave 10 ft or less: 2 ft). Otherwise the principal building's yard applies. Corner lots: street side as principal building.",
   "src": "https://www.lehi-ut.gov/media/2sdn1koc/ch26accessoryuses-91526.pdf"
  },
  "height": {
   "max_ft": 24,
   "text": "Sec 26.070: one story (unless lot over 22,000 sq ft); no taller than the principal structure; max 24 ft in most R/MU zones, 35 ft in R-1-22, A and larger RA-1 lots.",
   "src": "https://www.lehi-ut.gov/media/2sdn1koc/ch26accessoryuses-91526.pdf"
  },
  "size": {
   "text": "Sec 26.060: accessory buildings may cover at most 30% of the rear yard.",
   "src": "https://www.lehi-ut.gov/media/2sdn1koc/ch26accessoryuses-91526.pdf"
  },
  "engineering": {
   "text": "Permit packet: 'Engineering packet [if necessary]'. unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf"
  },
  "process": {
   "apply": {
    "text": "Building Permit Submittal Portal (link on the Residential Detached Garage/Shed handout).",
    "url": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf",
    "src": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf"
   },
   "zoning_step": {
    "text": "Accessory building approved by the Zoning Administrator under Chapter 26.",
    "src": "https://www.lehi-ut.gov/media/2sdn1koc/ch26accessoryuses-91526.pdf"
   },
   "docs": {
    "list": [
     "One complete set of plans",
     "Floor plan",
     "Electrical/plumbing/mechanical plans if applicable",
     "Plot plan with dimensions from house and property lines to the proposed building",
     "Engineering packet if necessary",
     "Complete building permit application",
     "Contractor license # and signature"
    ],
    "src": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf"
   }
  }
 },
 {
  "key": "ut-utah-orem",
  "city": "Orem",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "OREM"
  ],
  "dept": {
   "name": "Orem City Building / Planning",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://orem.gov/planning/"
  },
  "permit": {
   "text": "Permit required for storage sheds exceeding 200 sq ft (120 sq ft commercial/multifamily 4+ units); one-story detached storage-type sheds 200 sq ft and smaller are not on the permit-required list.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Orem code via encodeplus not read).",
   "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
  },
  "utilities": {
   "text": "Electrical, plumbing and mechanical work require permits.",
   "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf"
   }
  }
 },
 {
  "key": "ut-utah-pleasant-grove",
  "city": "Pleasant Grove",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "PLEASANT GROVE"
  ],
  "dept": {
   "name": "Pleasant Grove Community Development",
   "phone": "(801) 785-5045; shed questions 801-785-6057",
   "address": "70 S 100 East, Pleasant Grove, UT 84062 (Mon-Thu 7:30-5:30, Fri 8-12)",
   "url": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
  },
  "permit": {
   "text": "Permit needed for any new shed or structure 200 sq ft or larger; smaller ones need no permit. Fee for larger structures is calculated by size. All accessory structures must meet property-line setbacks.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (code 10-9B not read beyond the section index).",
   "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
  },
  "process": {
   "apply": {
    "text": "Accessory building permit application (PDF form on the city site) to Community Development.",
    "url": "https://cms2.revize.com/revize/pleasantgroveut/Documents/Departments/Community%20Development/Permits/accessory-building-application.pdf",
    "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
   },
   "fees": {
    "text": "Building permit fee for structures 200 sq ft+ is calculated based on size; schedule: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.pgcityutah.gov/departments/community_development/faqs.php"
   }
  }
 },
 {
  "key": "ut-utah-provo",
  "city": "Provo",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "PROVO"
  ],
  "dept": {
   "name": "Provo City Building Inspection / Community Development",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.provo.gov/200/Building"
  },
  "permit": {
   "text": "Info sheet: a building permit may be required for detached accessory buildings; the size threshold is not stated there (a 'How to Build a Shed' PDF is on the Building page, not read). unverified – confirm with the building dept",
   "exempt_max_sqft": null,
   "src": "https://www.provo.gov/DocumentCenter/View/830/Accessory-Building-Information-PDF"
  },
  "setbacks": {
   "side_ft": 3,
   "rear_ft": 3,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "14.10.080(6): an accessory building outside the buildable area (not meeting the main dwelling's setbacks) must be no closer to the front line than the main building, at least 3 ft from any property line, not in a recorded public utility easement unless released, not in a front or street side yard, no part over 12 ft tall within 10 ft of a property line, and comply with distance-between-buildings rules. Inside the buildable area it follows the main building's zone setbacks.",
   "src": "https://provo.municipal.codes/Code/14.10.080"
  },
  "height": {
   "max_ft": 15,
   "text": "Info sheet figures: peak 15 ft; 12 ft max within 10 ft of a property line (14.10.080(6)(e)). Building height section 14.10.100 not read.",
   "src": "https://www.provo.gov/DocumentCenter/View/830/Accessory-Building-Information-PDF"
  },
  "size": {
   "text": "14.10.080(5)-(6): accessory building footprint and height must be less than the main dwelling; outside the buildable area max 10% of the lot area; must meet lot coverage rules.",
   "src": "https://provo.municipal.codes/Code/14.10.080"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.provo.gov/200/Building"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.provo.gov/200/Building"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.provo.gov/200/Building"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.provo.gov/200/Building"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.provo.gov/200/Building"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.provo.gov/200/Building"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.provo.gov/200/Building"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.provo.gov/200/Building"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.provo.gov/200/Building"
   }
  }
 },
 {
  "key": "ut-utah-saratoga-springs",
  "city": "Saratoga Springs",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "SARATOGA SPRINGS"
  ],
  "dept": {
   "name": "Saratoga Springs Building Department",
   "phone": "801-766-6507",
   "email": "buildingapps@saratogasprings-ut.gov",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit"
  },
  "permit": {
   "text": "No building permit for one-story detached tool/storage sheds and similar if floor area does not exceed 200 sq ft; permit required over 200 sq ft with all required inspections.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "19.05.11: buildings needing a permit meet the zone's accessory setbacks (table 19.04.07, not read). Buildings NOT needing a permit have no interior side/rear setback, but if inside a required setback: max 10 ft tall, no openings facing the neighbor, 1-hour fire-rated wall facing the neighbor, no animals, at owner's risk. Not over a PUE if a permit is needed. Distance from the house/neighbor: unverified – confirm with the building dept",
   "src": "https://www.saratogasprings-ut.gov/DocumentCenter/View/697/1905-Supplementary-Regulations"
  },
  "height": {
   "max_ft": 25,
   "text": "19.05.11(1)(a): over 200 sq ft: 25 ft or the primary structure height, whichever is more restrictive; 200 sq ft or less: 15 ft.",
   "src": "https://www.saratogasprings-ut.gov/DocumentCenter/View/697/1905-Supplementary-Regulations"
  },
  "size": {
   "text": "19.05.11(2)(b): accessory buildings needing a permit may not occupy more than 30% of any side or rear yard. Over 200 sq ft: durable materials (no metal exterior walls) with wainscot/siding on at least 30% of each side matching the house (19.05.11(1)(b)).",
   "src": "https://www.saratogasprings-ut.gov/DocumentCenter/View/697/1905-Supplementary-Regulations"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit"
   }
  }
 },
 {
  "key": "ut-utah-spanish-fork",
  "city": "Spanish Fork",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "SPANISH FORK"
  ],
  "dept": {
   "name": "Spanish Fork City Building Department",
   "phone": "801-804-4540",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
  },
  "permit": {
   "text": "Permits commonly required for new buildings and accessory structures; no size exemption stated on the page. unverified – confirm with the building dept",
   "exempt_max_sqft": null,
   "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Title 15 PDF not read).",
   "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
  },
  "process": {
   "apply": {
    "text": "Online through CitizenServe: Apply for a Permit, log in or create an account, select the permit type, complete the application and upload documents.",
    "url": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/",
    "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/"
   }
  }
 },
 {
  "key": "ut-utah-alpine",
  "city": "Alpine",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "ALPINE"
  ],
  "dept": {
   "name": "Alpine City Building Department",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://alpineut.gov/157/Building-Department"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://alpineut.gov/157/Building-Department"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://alpineut.gov/157/Building-Department"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://alpineut.gov/157/Building-Department"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://alpineut.gov/157/Building-Department"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://alpineut.gov/157/Building-Department"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://alpineut.gov/157/Building-Department"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://alpineut.gov/157/Building-Department"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://alpineut.gov/157/Building-Department"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://alpineut.gov/157/Building-Department"
   },
   "docs": {
    "list": [
     "Building Permit - Remodel/Addition/Accessory Structures form (https://www.alpineut.gov/DocumentCenter/View/963/Building-Permit-Remodel-Addition-Accessory-Structures-etc - not read)"
    ],
    "unverified": true,
    "src": "https://alpineut.gov/157/Building-Department"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://alpineut.gov/157/Building-Department"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://alpineut.gov/157/Building-Department"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://alpineut.gov/157/Building-Department"
   }
  }
 },
 {
  "key": "ut-utah-cedar-hills",
  "city": "Cedar Hills",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "CEDAR HILLS"
  ],
  "dept": {
   "name": "Cedar Hills City Building / Planning",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (code 10-5-30 'Portable utility sheds and utility sheds' exists but was not readable).",
   "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483"
   }
  }
 },
 {
  "key": "ut-utah-lindon",
  "city": "Lindon",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "LINDON"
  ],
  "dept": {
   "name": "Lindon City Planning / Building",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://lindon.municipal.codes/Code/17.44.140"
  },
  "permit": {
   "text": "17.44.140(4): accessory buildings larger than 200 sq ft must obtain a building permit.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://lindon.municipal.codes/Code/17.44.140"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 5,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "17.44.140: inside the buildable area (main-dwelling setbacks met, R1: front 30, rear 30, side 10 per 17.44.080) any height up to 35 ft. Outside the buildable area: 30 ft from front line, 5 ft from other property lines, 10 ft from the side line when between the dwelling and side property line; not in a recorded PUE; average height max 20 ft; distance-between-buildings rules apply. Corner-lot exception (3): buildings 200 sq ft or less, 12 ft or lower, behind the dwelling can get a setback exception permit.",
   "src": "https://lindon.municipal.codes/Code/17.44.140"
  },
  "height": {
   "max_ft": 35,
   "text": "Inside the buildable area 35 ft; outside the buildable area average height 20 ft (measured at four corners).",
   "src": "https://lindon.municipal.codes/Code/17.44.140"
  },
  "size": {
   "text": "17.44.140(6): accessory buildings together may cover at most 25% of the rear yard in a residential district; also must meet lot coverage.",
   "src": "https://lindon.municipal.codes/Code/17.44.140"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://lindon.municipal.codes/Code/17.44.140"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://lindon.municipal.codes/Code/17.44.140"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://lindon.municipal.codes/Code/17.44.140"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://lindon.municipal.codes/Code/17.44.140"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://lindon.municipal.codes/Code/17.44.140"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://lindon.municipal.codes/Code/17.44.140"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://lindon.municipal.codes/Code/17.44.140"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://lindon.municipal.codes/Code/17.44.140"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://lindon.municipal.codes/Code/17.44.140"
   }
  }
 },
 {
  "key": "ut-utah-mapleton",
  "city": "Mapleton",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "MAPLETON"
  ],
  "dept": {
   "name": "Mapleton City Building / Planning",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
  },
  "permit": {
   "text": "unverified – confirm with the building dept (building permit threshold)",
   "exempt_max_sqft": null,
   "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
  },
  "setbacks": {
   "side_ft": 3,
   "rear_ft": 3,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "18.84.230: accessory buildings must meet the zone's front and corner-side setbacks. Under 15 ft tall: side and rear at least 3 ft. 15 ft or taller: zone side yard; and 15-24 ft tall: rear at least 10 ft (plus 2 ft extra per foot over 24 ft, or the zone rear setback if less restrictive). Drainage must stay on site. Distance from house/neighbor: unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
  },
  "height": {
   "max_ft": 30,
   "text": "18.84.230(B)(6): unless the zone says otherwise: 30 ft for lots 21,779 sq ft or smaller; 35 ft for 21,780-87,119 sq ft; 40 ft for 87,120 sq ft+.",
   "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
  },
  "size": {
   "text": "Accessory buildings together cover at most 20% of the rear yard. Reflective roofs (unpainted metal) prohibited; metal siding only if 30% of walls are other materials for buildings 500 sq ft+ (amended Ord. 2025-09).",
   "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174"
   }
  }
 },
 {
  "key": "ut-utah-payson",
  "city": "Payson",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "PAYSON"
  ],
  "dept": {
   "name": "Payson City Building",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 5,
   "house_ft": 3,
   "neighbor_ft": null,
   "text": "Payson Sheds handout (revised 6-2021), zones R-1-A to R-2-75: side setback 5 ft (interior lot), 20 ft on the street side of a corner lot, rear 5 ft, 3 ft from the dwelling; max shed height 18 ft; not in a required setback or on a public utility easement. Distance from a neighbor's house: unverified – confirm with the building dept. The handout does not replace Title 19; other zones: unverified – confirm with the building dept.",
   "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF"
   }
  }
 },
 {
  "key": "ut-utah-salem",
  "city": "Salem",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "SALEM"
  ],
  "dept": {
   "name": "Salem City Building / Planning",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
  },
  "permit": {
   "text": "14-1-060: structures over 200 sq ft need a building permit (open-sided over 200 sq ft explicitly); sheds 200 sq ft or less may be built to the property line.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 5,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "14-1-060: all detached buildings behind the front wall plane. 200 sq ft or less: may be built to the property line, max 12 ft to peak, no stormwater onto neighbors, owner liable if on a PUE. Over 200 sq ft up to 16 ft tall: 5 ft side and rear; 16-20 ft: 10 ft; over 20 ft: 10 ft plus 1 ft per ft over 20, max height 25 ft. Corner lot street sides count as front yards. Open-sided over 200 sq ft: 2 ft, max 16 ft tall. (Source file dated; Title 14 updated 8/05/2026 - confirm current text.)",
   "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
  },
  "height": {
   "max_ft": 25,
   "text": "Over 200 sq ft: max 25 ft to peak; 200 sq ft or less max 12 ft.",
   "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
  },
  "size": {
   "text": "Combined detached accessory buildings may not exceed 500 sq ft or 10% of the lot area, whichever is greater.",
   "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf"
   }
  }
 },
 {
  "key": "ut-utah-springville",
  "city": "Springville",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "SPRINGVILLE"
  ],
  "dept": {
   "name": "Springville Community Development - Building Division",
   "phone": "801.489.2704",
   "email": "buildingpermits@springvilleutah.gov",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.springvilleutah.gov/community-development/building-division/"
  },
  "permit": {
   "text": "Permit required for a detached accessory structure that is 200 sq ft or more (residential), multilevel, or has electrical, plumbing, heating or cooling. Under 200 sq ft with none of those: no permit but Development Code setbacks apply.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/Accessory-Structure-Permit-Process-2026.pdf"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Springville Development Code, Article 4 residential standards, not read).",
   "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/accessory-pamphlet.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/accessory-pamphlet.pdf"
  },
  "size": {
   "text": "Pamphlet design sketch limited to 600 sq ft and eave height 10 ft or less for the prescriptive slab detail; larger needs the over-600 sq ft detail. Zoning size cap: unverified – confirm with the building dept",
   "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/accessory-pamphlet.pdf"
  },
  "engineering": {
   "text": "Submittal list includes 'Engineering if needed (calcs and endorsement)' and truss information. Exact trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/Accessory-Structure-Permit-Process-2026.pdf"
  },
  "utilities": {
   "text": "Any electrical, plumbing, heating or cooling makes the structure permit-required at any size.",
   "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/Accessory-Structure-Permit-Process-2026.pdf"
  },
  "climate": {
   "snow": "ground snow load location specific",
   "wind": "115 mph, Exposure C; seismic D1",
   "frost_in": 30,
   "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/accessory-pamphlet.pdf"
  },
  "process": {
   "apply": {
    "text": "Register and submit through City Inspect (link on the Building Division page); permits are not accepted as incomplete submissions.",
    "url": "https://www.springvilleutah.gov/community-development/building-division/",
    "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/Accessory-Structure-Permit-Process-2026.pdf"
   },
   "zoning_step": {
    "text": "Springville Development Code setbacks must be met even for under-200 sq ft structures.",
    "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/accessory-pamphlet.pdf"
   },
   "docs": {
    "list": [
     "Completed and signed building permit application (owner, contractor, valuation, scope)",
     "Site plan",
     "Construction drawings and elevations",
     "Engineering (calcs and endorsement) if needed",
     "Truss information",
     "Electrical/plumbing/mechanical info as needed",
     "Footing and foundation information",
     "Framing plan to the design criteria",
     "Fire-resistive wall details if close to a line"
    ],
    "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/Accessory-Structure-Permit-Process-2026.pdf"
   },
   "fees": {
    "text": "Plan check fee due in full at submission (contact office staff for the amount); impact fees and bonds paid by cash/check at pickup. Permit fee schedule: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/Accessory-Structure-Permit-Process-2026.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/Accessory-Structure-Permit-Process-2026.pdf"
   },
   "inspections": {
    "text": "Springville lists inspections for footings, foundation, temporary power, underground plumbing, sewer lateral, power trench, four-way, gas line, insulation, drywall, flashing, lath, permanent power, drive approach and final (as applicable to the project); 24-hour notice through City Inspect; permit expires 180 days after issue or last inspection.",
    "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/Accessory-Structure-Permit-Process-2026.pdf"
   }
  }
 },
 {
  "key": "ut-utah-vineyard",
  "city": "Vineyard",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "VINEYARD"
  ],
  "dept": {
   "name": "Vineyard Community Development",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.vineyardutah.gov/government/community_development.php"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.vineyardutah.gov/government/community_development.php"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.vineyardutah.gov/government/community_development.php"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.vineyardutah.gov/government/community_development.php"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.vineyardutah.gov/government/community_development.php"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.vineyardutah.gov/government/community_development.php"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.vineyardutah.gov/government/community_development.php"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.vineyardutah.gov/government/community_development.php"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.vineyardutah.gov/government/community_development.php"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.vineyardutah.gov/government/community_development.php"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.vineyardutah.gov/government/community_development.php"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.vineyardutah.gov/government/community_development.php"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.vineyardutah.gov/government/community_development.php"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.vineyardutah.gov/government/community_development.php"
   }
  }
 },
 {
  "key": "ut-cache-cache-county-unincorporated",
  "city": "Cache County (unincorporated)",
  "county": "Cache",
  "state": "UT",
  "aliases": [
   "CACHE COUNTY (UNINCORPORATED)"
  ],
  "dept": {
   "name": "Cache County Development Services - Building / Planning & Zoning",
   "phone": "unverified – confirm with the building dept",
   "address": "179 N Main & 199 N Main, Logan, UT 84321",
   "email": "cachecountyplanreview@gmail.com (building permit submittals, per county page)",
   "url": "https://www.cachecounty.gov/devserv/build.html"
  },
  "permit": {
   "text": "Every structure in the unincorporated county needs a Zoning Clearance first, then a building permit. County says all structures require a building permit; for exemptions it points to IRC R105 (work exempt from permit). Agricultural buildings meeting State Code 15A-1-202 need no building permit unless electrical, plumbing or mechanical is added.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.cachecounty.gov/devserv/build.html"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 5,
   "house_ft": 10,
   "neighbor_ft": null,
   "text": "Table 17.10.040 (Ord. 2013-06 exhibits), Accessory Use: side yard 5 ft and rear yard 5 ft in RU2, RU5, A10 and FR40; 30 ft in Commercial and Industrial (may be reduced to 15 ft with a conditional use permit if adjoining parcel is commercial/industrial). Front yard 30 ft (FR40: 50 ft). Distance between two structures on the same lot 10 ft. Source is a 2013 exhibit; a Zoneomics mirror shows the same accessory values with later amendment history. Confirm current code.",
   "src": "https://www.cachecounty.gov/assets/department/zoning/code%20amendment/Title17/ZoningDistricts/Ord%202013-06%20Exhibits.pdf"
  },
  "height": {
   "max_ft": 35,
   "text": "Table 17.10.040: accessory use max height 35 ft in all listed zones (agricultural structures 45 ft).",
   "src": "https://www.cachecounty.gov/assets/department/zoning/code%20amendment/Title17/ZoningDistricts/Ord%202013-06%20Exhibits.pdf"
  },
  "size": {
   "text": "Table 17.10.040 maximum lot coverage: RU2/RU5/A10 60%, FR40 25%; confirm whether accessory buildings count.",
   "src": "https://www.cachecounty.gov/assets/department/zoning/code%20amendment/Title17/ZoningDistricts/Ord%202013-06%20Exhibits.pdf"
  },
  "engineering": {
   "text": "County requires engineering calculations and an engineer's stamp on plans (county electronic plan submission page). ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
  },
  "utilities": {
   "text": "Adding electrical, plumbing or mechanical to an agricultural building requires a building permit.",
   "src": "https://www.cachecounty.gov/devserv/build.html"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.cachecounty.gov/devserv/build.html"
  },
  "process": {
   "apply": {
    "text": "Step 1 verify the parcel is unincorporated on the county GIS parcel/zoning viewer. Step 2 apply for Zoning Clearance. Step 3 email the full building permit package as one email to cachecountyplanreview@gmail.com (no photos of documents).",
    "url": "https://www.cachecounty.gov/devserv/build.html",
    "src": "https://www.cachecounty.gov/devserv/build.html"
   },
   "zoning_step": {
    "text": "Zoning Clearance required for ANY structure before the building permit. Notarized, recordable form depending on ownership (Trust, Corporate, General). Agricultural buildings also need the Agricultural Exemption Acknowledgement and Non-Conversion form.",
    "src": "https://www.cachecounty.gov/devserv/build.html"
   },
   "docs": {
    "list": [
     "Zoning Clearance application",
     "Site plan",
     "Floor plans",
     "Elevations",
     "Proof of culinary water right",
     "Septic system documents",
     "Agent letter or trust documents if not the owner",
     "Owner Builder form if habitable structure",
     "Public Works/Fire District Pre-Occupancy Checklist at final for residential and some accessory structures",
     "Engineer-stamped plans with calcs (county rule)"
    ],
    "src": "https://www.cachecounty.gov/devserv/build.html"
   },
   "fees": {
    "text": "Zoning Clearance application fee: primary $195, accessory/agricultural $30 (non-refundable). Building permit fee schedule: unverified – confirm with the building dept",
    "src": "https://www.cachecounty.gov/assets/department/devserv/ZC_App_CURRENT%20Editable2026.pdf"
   },
   "review": {
    "text": "Building plan review may take 1-14 days (emailed back by inspectors).",
    "src": "https://www.cachecounty.gov/devserv/build.html"
   },
   "inspections": {
    "text": "Final inspection for Certificate of Occupancy/Completion needs the signed Public Works/Fire District Pre-Occupancy Checklist. Full inspection list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.cachecounty.gov/devserv/build.html"
   }
  }
 },
 {
  "key": "ut-salt-lake-alta",
  "city": "Alta",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "ALTA"
  ],
  "dept": {
   "name": "Town of Alta Building Department (inspections by Sunrise Engineering)",
   "phone": "(801) 742-3522",
   "email": "buildingpermits@townofalta.utah.gov",
   "address": "PO Box 8016, Alta, UT 84092",
   "url": "https://townofalta.utah.gov/building-department/"
  },
  "permit": {
   "text": "Town code 10-1-7: a written permit from the building official is required for construction, alteration, repair or removal of any building or structure. Size exemption threshold: unverified – confirm with the building dept (town's 'When Do I Need a Building Permit' page not read).",
   "exempt_max_sqft": null,
   "src": "https://codelibrary.amlegal.com/codes/altaut/latest/alta_ut/0-0-0-2897"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Alta zoning chapters not read).",
   "src": "https://codelibrary.amlegal.com/codes/altaut/latest/alta_ut/0-0-0-2897"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/altaut/latest/alta_ut/0-0-0-2897"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/altaut/latest/alta_ut/0-0-0-2897"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://townofalta.utah.gov/building-department/"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://townofalta.utah.gov/building-department/"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://townofalta.utah.gov/building-department/"
  },
  "process": {
   "apply": {
    "text": "Submit completed building permit application at the Town Office (9 AM-5 PM), by email to buildingpermits@townofalta.utah.gov, or by mail.",
    "url": "https://townofalta.utah.gov/building-department/",
    "src": "https://townofalta.utah.gov/building-department/"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://townofalta.utah.gov/building-department/"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://townofalta.utah.gov/building-department/"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://townofalta.utah.gov/building-department/"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://townofalta.utah.gov/building-department/"
   },
   "inspections": {
    "text": "Town contracts Sunrise Engineering for inspections; call 435-743-6151 to schedule.",
    "src": "https://townofalta.utah.gov/building-department/"
   }
  }
 },
 {
  "key": "ut-utah-cedar-fort",
  "city": "Cedar Fort",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "CEDAR FORT"
  ],
  "dept": {
   "name": "Town of Cedar Fort Building",
   "phone": "801-768-2147 ext. 5 (2020 checklist)",
   "email": "building@cedarfort.town (2020 checklist)",
   "address": "PO Box 389, Cedar Fort, UT 84013",
   "url": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
  },
  "permit": {
   "text": "Fee schedule (Apr 15, 2025): accessory building 244 sq ft and over requires site plan approval and building permit. Smaller accessory building (max height 16 ft, less than 244 sq ft, no permanent foundation): no building permit but must meet setbacks.",
   "exempt_max_sqft": 244,
   "exempt_rule": "lt",
   "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (zoning ordinance CFO-200-PZ-2019 not readable; town ordinance page did not load).",
   "src": "https://media.rainpos.com/6686/applicant_building_checklist_residential_20200618.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "Permit exemption limited to accessory buildings with max height 16 ft. Zoning max height: unverified – confirm with the building dept",
   "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
   },
   "fees": {
    "text": "Accessory building 244 sq ft and over: down payment $250 (applied to total due), application fee $50, inspection fees computed when plans submitted.",
    "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf"
   }
  }
 },
 {
  "key": "ut-utah-elberta",
  "city": "Elberta (unincorporated Utah County)",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "ELBERTA (UNINCORPORATED UTAH COUNTY)"
  ],
  "dept": {
   "name": "Utah County Community Development - Building (Elberta is unincorporated)",
   "phone": "801-851-8343",
   "email": "comdev@utahcounty.gov",
   "address": "unverified – confirm with the building dept",
   "url": "https://codev.utahcounty.gov/building"
  },
  "permit": {
   "text": "Elberta is an unincorporated community, so Utah County rules apply (see Utah County unincorporated row). unverified – confirm with the building dept for anything specific.",
   "exempt_max_sqft": null,
   "src": "https://codev.utahcounty.gov/building"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://utahcounty.municipalcodeonline.com/book/print?name=12.12_RR-5_Rural_Residential_Zone&type=landordinances"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://utahcounty.municipalcodeonline.com/book/print?name=12.12_RR-5_Rural_Residential_Zone&type=landordinances"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://utahcounty.municipalcodeonline.com/book/print?name=12.12_RR-5_Rural_Residential_Zone&type=landordinances"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://codev.utahcounty.gov/codev/forms/submittal-requirements-garage-2018.pdf"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://codev.utahcounty.gov/building"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://codev.utahcounty.gov/building"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codev.utahcounty.gov/building"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codev.utahcounty.gov/building"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://codev.utahcounty.gov/building"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codev.utahcounty.gov/building"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codev.utahcounty.gov/building"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codev.utahcounty.gov/building"
   }
  }
 },
 {
  "key": "ut-utah-fairfield",
  "city": "Fairfield",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "FAIRFIELD"
  ],
  "dept": {
   "name": "Town of Fairfield Building (inspections by Sunrise Engineering)",
   "phone": "1-801-766-3509",
   "email": "Recorder@fairfieldtown-ut.gov",
   "address": "121 West Main Street, Fairfield, Utah",
   "url": "https://fairfieldtown-ut.gov/departments/building/"
  },
  "permit": {
   "text": "154.084(E): accessory building max 16 ft high, less than 200 sq ft, no permanent foundation: exempt from building permit and zoning compliance certificate if setbacks met. Otherwise accessory buildings need a building permit; exempt ones need a zoning compliance certificate (154.084(D)). Site plan approval for any structure over 244 sq ft (154.084(B)(6)). All accessory structures need a zoning compliance certificate (B)(10) - confirm how this fits the (E) exemption.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-5754"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "Accessory structures must meet the standards of the zone; zone setback values: unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-5754"
  },
  "height": {
   "max_ft": null,
   "text": "No accessory building higher than two stories (residential zones). Feet: unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-5754"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-5754"
  },
  "engineering": {
   "text": "151.25: documents required include 'Stamped digital building plans'; plans go to a contracted engineer for plan review. Whether every accessory building: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-4115"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-5754"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-5754"
  },
  "process": {
   "apply": {
    "text": "Submit building permit application to the town (fairfieldtown-ut.gov); applications listed on the Building page.",
    "url": "https://fairfieldtown-ut.gov/departments/building/",
    "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-4115"
   },
   "zoning_step": {
    "text": "Planning Commission approves the site plan; zoning compliance certificate from the town for accessory structures.",
    "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-4115"
   },
   "docs": {
    "list": [
     "Stamped digital building plans",
     "Proof of culinary water transfer or well permit",
     "Septic plan approved by county",
     "Signed approval from Cedar Valley Fire Department",
     "Contractor hold harmless agreement",
     "Arsenic report",
     "Site plan signed and approved by Planning Department"
    ],
    "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-4115"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-4115"
   },
   "review": {
    "text": "Plans reviewed by a contracted engineer; review time unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-4115"
   },
   "inspections": {
    "text": "Inspections by contracted engineer, then town final review and inspection. List: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-4115"
   }
  }
 },
 {
  "key": "ut-utah-genola",
  "city": "Genola",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "GENOLA"
  ],
  "dept": {
   "name": "Town of Genola",
   "phone": "(801) 754-5300",
   "email": "depclerk@townofgenola.org (on accessory application)",
   "address": "74 W 800 S, Genola, UT 84655",
   "url": "https://genolaut.gov/forms-permits/"
  },
  "permit": {
   "text": "Accessory packet: no building permit for a one-story detached accessory building whose roof area does not exceed 200 sq ft. Any structure whose roof area is 200 sq ft or larger needs a building permit. Exempt structures still need separate plumbing, electrical and mechanical permits unless otherwise exempted, and must meet town ordinances.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
  },
  "setbacks": {
   "side_ft": 1,
   "rear_ft": 6,
   "house_ft": 6,
   "neighbor_ft": 10,
   "text": "Packet: accessory buildings incidental to R-1 zone uses placed at least 6 ft to the rear of the main building: 1 ft from easements/property line if no public utility easements; none closer than 10 ft to a dwelling on an adjacent lot; none in the street side yard of a corner lot; all front yard requirements apply. R-1 dwelling setbacks: front 60 ft from center of ROW or 35 ft from property line, side 20, rear 30.",
   "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
  },
  "engineering": {
   "text": "Permit procedure: building plans (two 24x36 and one 11x17) must be wet stamped engineered, plus structural engineering books. Whether this applies to accessory buildings: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
  },
  "utilities": {
   "text": "Separate plumbing, electrical and mechanical permits required for permit-exempt structures unless otherwise exempted.",
   "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
  },
  "process": {
   "apply": {
    "text": "Get the application from the Town Office or town website; submit the package to the Town Office.",
    "url": "https://genolaut.gov/forms-permits/",
    "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
   },
   "zoning_step": {
    "text": "Planning Commission reviews the site plan for General Plan and zoning compliance; site plans must be submitted at least 1 week before the Planning Commission meeting. Planning Commission minutes show accessory building site plans being reviewed.",
    "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
   },
   "docs": {
    "list": [
     "Completed accessory building permit application",
     "Permit application review fee",
     "Two 24x36 and one 11x17 building plans, wet-stamped engineered, with footing/foundation, floor, framing, elevations, sections, electrical layouts, structural books",
     "Deed to the property",
     "Three copies of site plan (1 in = 10 ft or larger, at least 11x17) with north arrow, utilities, dimensions to property lines, setbacks, existing buildings and neighboring buildings within 200 ft, aerial view",
     "Septic approval from County Health Department if applicable"
    ],
    "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
   },
   "fees": {
    "text": "Plan check deposit: residential $100 (accessory application form). Application/deposit $100 shown in office-use box. Permit fee based on square footage per UBC: unverified – confirm with the building dept",
    "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
   },
   "review": {
    "text": "Plan review typically takes approximately 1-3 weeks.",
    "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf"
   }
  }
 },
 {
  "key": "ut-utah-goshen",
  "city": "Goshen",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "GOSHEN"
  ],
  "dept": {
   "name": "Town of Goshen",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "http://www.goshenutah.gov/building-permit.htm"
  },
  "permit": {
   "text": "unverified – confirm with the building dept (permit application lists 'Outbuilding' as a permit type; size threshold not stated).",
   "exempt_max_sqft": null,
   "src": "https://media.rainpos.com/10801/Town_of_Goshen_Permit_Application_New_2025.pdf"
  },
  "setbacks": {
   "side_ft": 1,
   "rear_ft": 1,
   "house_ft": 6,
   "neighbor_ft": 10,
   "text": "Zone R: accessory buildings at least 6 ft to the rear of the main building may be 3 ft from side/rear line, none closer than 10 ft to a dwelling on an adjacent lot. Zones R-1, R-2.5, R-5: same rule but 1 ft from side/rear line. Corner lots: no accessory building in the street side yard.",
   "src": "https://codelibrary.amlegal.com/codes/goshenut/latest/goshen_ut/0-0-0-2024"
  },
  "height": {
   "max_ft": 35,
   "text": "No building over 35 ft (R-1, R-2.5).",
   "src": "https://codelibrary.amlegal.com/codes/goshenut/latest/goshen_ut/0-0-0-2024"
  },
  "size": {
   "text": "All buildings including accessory: max 30% of lot (zone R), 35% (R-1, R-2.5, R-5); accessory buildings max 30% of rear yard (R-1, R-2.5, R-5).",
   "src": "https://codelibrary.amlegal.com/codes/goshenut/latest/goshen_ut/0-0-0-2024"
  },
  "engineering": {
   "text": "Permit application has an 'Eng. Approval Required' checkbox; trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://media.rainpos.com/10801/Town_of_Goshen_Permit_Application_New_2025.pdf"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "http://www.goshenutah.gov/building-permit.htm"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "http://www.goshenutah.gov/building-permit.htm"
  },
  "process": {
   "apply": {
    "text": "Town permit application (2025 form) lists Building, Power, Outbuilding and other permit types; online building permit form on goshenutah.gov.",
    "url": "http://www.goshenutah.gov/building-permit.htm",
    "src": "https://media.rainpos.com/10801/Town_of_Goshen_Permit_Application_New_2025.pdf"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "http://www.goshenutah.gov/building-permit.htm"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "http://www.goshenutah.gov/building-permit.htm"
   },
   "fees": {
    "text": "Application fee $100 listed on the 2025 permit application.",
    "src": "https://media.rainpos.com/10801/Town_of_Goshen_Permit_Application_New_2025.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "http://www.goshenutah.gov/building-permit.htm"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "http://www.goshenutah.gov/building-permit.htm"
   }
  }
 },
 {
  "key": "ut-utah-santaquin",
  "city": "Santaquin",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "SANTAQUIN"
  ],
  "dept": {
   "name": "Santaquin City Community Development - Building",
   "phone": "801-754-1011",
   "address": "110 S. Center Street, 2nd Floor, Santaquin, UT 84655",
   "url": "https://www.santaquin.gov/1479/Building-Permits"
  },
  "permit": {
   "text": "City 'Do You Need a Permit' sheet: accessory buildings under 200 sq ft, detached, one story, without electric or plumbing: no permit. Over 200 sq ft: permit. Any size with electric or plumbing, or over one story: permit. Even without a permit the building must meet location rules.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://www.santaquin.gov/1487/Do-I-need-a-building-Permit"
  },
  "setbacks": {
   "side_ft": 10,
   "rear_ft": 10,
   "house_ft": 12,
   "neighbor_ft": null,
   "text": "Sheet: accessory buildings minimum 10 ft from side and back property lines unless they meet a 1-hour fire-wall rating (all metal, cinder block, brick, or 2 layers of 5/8 in sheetrock), then 3 ft from the side and 2 ft from the rear; at least 12 ft from any other building on the lot. Jan 2025 setback-table packet (adoption status not confirmed) shows zone tables, e.g. R-8 accessory: street side 20, side 8, rear 10, 12 ft from dwelling; confirm zone values with the city.",
   "src": "https://www.santaquin.gov/1487/Do-I-need-a-building-Permit"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.santaquin.gov/1487/Do-I-need-a-building-Permit"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.santaquin.gov/1487/Do-I-need-a-building-Permit"
  },
  "engineering": {
   "text": "Accessory submittal list: 'If your plans have been engineered, upload the signed and stamped plans along with the Engineering Calculations.' When engineering is required: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.santaquin.gov/1480/Accessory-Structure-Building-Permits-Ite"
  },
  "utilities": {
   "text": "Accessory buildings of any size with electric or plumbing need a permit.",
   "src": "https://www.santaquin.gov/1487/Do-I-need-a-building-Permit"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.santaquin.gov/1479/Building-Permits"
  },
  "process": {
   "apply": {
    "text": "Apply online through the Citizenserve portal (link on the Building Permits page); create account, fill valuation, upload documents.",
    "url": "https://www2.citizenserve.com/Portal/PortalController?Action=showHomePage&ctzPagePrefix=Portal_&installationID=196",
    "src": "https://www.santaquin.gov/1480/Accessory-Structure-Building-Permits-Ite"
   },
   "zoning_step": {
    "text": "Even permit-exempt accessory buildings must comply with city location ordinances. HOA approval is the owner's responsibility.",
    "src": "https://www.santaquin.gov/1487/Do-I-need-a-building-Permit"
   },
   "docs": {
    "list": [
     "Online building permit application (valuation filled in)",
     "Site plan (new and existing buildings, distances to property lines and other buildings)",
     "Elevation plan (height to roof peak, doors, windows)",
     "Floor plan",
     "Roof and framing plan",
     "Roof plan",
     "Foundation plan if applicable",
     "Notes on materials",
     "Signed and stamped engineered plans and calculations if engineered",
     "Pre-fab: manufacturer plans"
    ],
    "src": "https://www.santaquin.gov/1480/Accessory-Structure-Building-Permits-Ite"
   },
   "fees": {
    "text": "Fee schedule (updated 04-02-2026): accessory building permits based on project valuation (IRC Building Valuation Data); plan review fee 65% of building permit fee; permit tracking fee $70. Checks/cash only.",
    "src": "https://www.santaquin.gov/DocumentCenter/View/5601/Updated-Building-Permit-Fees-04-02-2026"
   },
   "review": {
    "text": "Reviewed first-come, first-served; allow up to 2 weeks once all documents are uploaded and fees paid.",
    "src": "https://www.santaquin.gov/1479/Building-Permits"
   },
   "inspections": {
    "text": "Schedule by calling 801-754-1011 at least 24 hours ahead with permit number and address. Inspection list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.santaquin.gov/1479/Building-Permits"
   }
  }
 },
 {
  "key": "ut-utah-utah-county-unincorporated",
  "city": "Utah County (unincorporated)",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "UTAH COUNTY (UNINCORPORATED)"
  ],
  "dept": {
   "name": "Utah County Community Development - Building",
   "phone": "801-851-8343",
   "email": "comdev@utahcounty.gov",
   "address": "51 S. University, Suite 117, Provo, UT 84601 (per 2018 submittal sheet)",
   "url": "https://codev.utahcounty.gov/building"
  },
  "permit": {
   "text": "County: a building permit is required before any building or construction work; some exemptions may apply, contact the Building Official (exact shed size threshold unverified – confirm with the building dept). Agricultural-use structures not for human occupancy are exempt from building permit requirements (Agricultural Use Exemption form).",
   "exempt_max_sqft": null,
   "src": "https://codev.utahcounty.gov/building"
  },
  "setbacks": {
   "side_ft": 15,
   "rear_ft": 15,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "RR-5 zone: front 30 ft; side and rear 15 ft for all buildings, but a residential accessory structure of 1,500 sq ft floor area or less may have a minimum setback of 10 ft. RA-5 zone: front 30 ft; side and rear 15 ft. Other zones: unverified – confirm with the building dept.",
   "src": "https://utahcounty.municipalcodeonline.com/book/print?name=12.12_RR-5_Rural_Residential_Zone&type=landordinances"
  },
  "height": {
   "max_ft": 24,
   "text": "RR-5: detached residential accessory structures max 24 ft (other structures 40 ft). RA-5: max 40 ft for any structure.",
   "src": "https://utahcounty.municipalcodeonline.com/book/print?name=12.12_RR-5_Rural_Residential_Zone&type=landordinances"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://utahcounty.municipalcodeonline.com/book/print?name=12.12_RR-5_Rural_Residential_Zone&type=landordinances"
  },
  "engineering": {
   "text": "County submittal list for additions, garages, carports, storage sheds or similar includes 'Engineered Plans & Calculations'. Whether required for every shed: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://codev.utahcounty.gov/codev/forms/submittal-requirements-garage-2018.pdf"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://codev.utahcounty.gov/building"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://codev.utahcounty.gov/building"
  },
  "process": {
   "apply": {
    "text": "Complete the Building Permit Application with required plans; submit in person or electronically per the submittal requirements.",
    "url": "https://codev.utahcounty.gov/building",
    "src": "https://codev.utahcounty.gov/building"
   },
   "zoning_step": {
    "text": "Zone Compliance Permit / zone clearance is available from Planning & Zoning to confirm zoning requirements for a parcel (written statement typically within 10 business days).",
    "src": "https://codev.utahcounty.gov/planning-zoning"
   },
   "docs": {
    "list": [
     "Completed Building Permit Application",
     "Plot plan (electronic copy and two paper copies)",
     "Health Department approval (signature on application, if applicable)",
     "Construction plans (electronic plus two paper copies, 1/4 in per ft, 24x36)",
     "Engineered plans and calculations (electronic plus two paper copies)"
    ],
    "src": "https://codev.utahcounty.gov/codev/forms/submittal-requirements-garage-2018.pdf"
   },
   "fees": {
    "text": "Fee schedule posted on county resources page; accessory-shed amounts: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codev.utahcounty.gov/resources"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codev.utahcounty.gov/building"
   },
   "inspections": {
    "text": "Inspection scheduling by email to shaunal@utahcounty.gov (county building page). Inspection list: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://codev.utahcounty.gov/building"
   }
  }
 },
 {
  "key": "ut-utah-woodland-hills",
  "city": "Woodland Hills",
  "county": "Utah",
  "state": "UT",
  "aliases": [
   "WOODLAND HILLS"
  ],
  "dept": {
   "name": "Woodland Hills City Building Department",
   "phone": "(801) 423-3900",
   "email": "recorder@woodlandhills-ut.gov",
   "address": "690 South Woodland Hills Drive, Woodland Hills, UT 84653",
   "url": "https://www.woodlandhills-ut.gov/pages/building-department"
  },
  "permit": {
   "text": "Building Department page: a permit is required for accessory buildings and sheds (no size exception stated there). City code 10.11.2A: accessory buildings of 200 sq ft or less do not need a building permit but need a city-approved site plan; over 200 sq ft need a building permit. Conflict between the department page and the code: confirm with the city.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lte",
   "src": "https://www.zoneomics.com/code/woodland-hills-UT/chapter_13"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": 20,
   "neighbor_ft": null,
   "text": "10.11.2C: no detached accessory building closer than 20 ft to any building; accessory buildings shall not be erected in any required setbacks; corner lot side setback equals the front setback (30 or 50 ft). 10.11.2 (Ord. 2024-16): small portable accessory buildings under 100 sq ft with no installed electricity are exempt from setbacks (not height limits) and need only a site plan. Numeric side/rear setbacks by zone: unverified – confirm with the building dept (tables did not extract).",
   "src": "https://www.zoneomics.com/code/woodland-hills-UT/chapter_13"
  },
  "height": {
   "max_ft": 24,
   "text": "10.11.2C: no detached accessory building in a residential district over 24 ft (floor to highest part of roof).",
   "src": "https://www.zoneomics.com/code/woodland-hills-UT/chapter_13"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.zoneomics.com/code/woodland-hills-UT/chapter_13"
  },
  "engineering": {
   "text": "Permit packet (new homes checklist) lists wet-stamped engineered plans; accessory-specific trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.woodlandhills-ut.gov/uploads/building-permit-packet-11-2026.pdf"
  },
  "utilities": {
   "text": "Under-100 sq ft setback exemption requires no installed electricity.",
   "src": "https://www.utah.gov/pmn/files/1127941.pdf"
  },
  "climate": {
   "snow": "see utahsnowload.usu.edu (packet)",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.woodlandhills-ut.gov/uploads/building-permit-packet-11-2026.pdf"
  },
  "process": {
   "apply": {
    "text": "Apply online for all city permits (including accessory buildings) through the City Inspect portal.",
    "url": "https://www.woodlandhills-ut.cityinspect.com",
    "src": "https://www.woodlandhills-ut.gov/pages/building-department"
   },
   "zoning_step": {
    "text": "Accessory buildings 200 sq ft or less need a site plan approved by the city (site plan shows lot, zone, shed footprint and location). Zoning: City Code Title 10.",
    "src": "https://www.zoneomics.com/code/woodland-hills-UT/chapter_13"
   },
   "docs": {
    "list": [
     "Site plan (hand-drawn OK) with north arrow, zone, lot dimensions, shed footprint and location relative to other structures and adjacent lots",
     "Building plans for over 200 sq ft (permit checklist)"
    ],
    "src": "https://www.zoneomics.com/code/woodland-hills-UT/chapter_13"
   },
   "fees": {
    "text": "Review does not begin until the permit deposit is received; initial permit application fee $5,550 is listed for new homes; accessory fee: unverified – confirm with the building dept. 3% credit card fee.",
    "unverified": true,
    "src": "https://www.woodlandhills-ut.gov/uploads/building-permit-packet-11-2026.pdf"
   },
   "review": {
    "text": "Plan review can take a couple of weeks; plans reviewed first-come, first-served.",
    "src": "https://www.woodlandhills-ut.gov/uploads/building-permit-packet-11-2026.pdf"
   },
   "inspections": {
    "text": "Schedule inspections through the City Inspect portal. List: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.woodlandhills-ut.gov/pages/building-department"
   }
  }
 },
 {
  "key": "ut-salt-lake-brighton",
  "city": "Brighton",
  "county": "Salt Lake",
  "state": "UT",
  "aliases": [
   "BRIGHTON"
  ],
  "dept": {
   "name": "Town of Brighton - building permits via Greater Salt Lake Municipal Services District (MSD)",
   "phone": "Town 801-870-4497; MSD Building 385-910-7138; MSD Planning 385-910-5320",
   "address": "Town: 7688 S. Big Cottonwood Canyon Rd., Brighton, UT 84121; MSD: 860 Levoy Drive, Suite 300, Taylorsville, UT 84123",
   "url": "https://www.brighton.utah.gov/170/Licenses-and-Permits"
  },
  "permit": {
   "text": "Brighton permits page lists MSD for Building & Grading Permits and Inspections. MSD rule: no building permit for a detached accessory structure less than 200 sq ft of floor area, one story, no plumbing, mechanical or electrical; location still needs Planning/Zoning approval.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://www.msd.utah.gov/373/Do-I-Need-a-Building-Permit"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept (Brighton code 19.12.120 sends FR-zone buildings and accessory structures to the foothills and canyons overlay standards 19.72.030, not readable).",
   "src": "https://brighton.municipalcodeonline.com/book/print?name=19.12.120_Building_Location%2C_Construction%2C_And_Design&type=ordinances"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://brighton.municipalcodeonline.com/book/print?name=19.12.120_Building_Location%2C_Construction%2C_And_Design&type=ordinances"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://brighton.municipalcodeonline.com/book/print?name=19.12.120_Building_Location%2C_Construction%2C_And_Design&type=ordinances"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.brighton.utah.gov/170/Licenses-and-Permits"
  },
  "utilities": {
   "text": "MSD: adding plumbing, mechanical or electrical to any structure, regardless of size, requires a permit.",
   "src": "https://www.msd.utah.gov/373/Do-I-Need-a-Building-Permit"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.brighton.utah.gov/170/Licenses-and-Permits"
  },
  "process": {
   "apply": {
    "text": "Building permits through the MSD (see MSD Building Services).",
    "url": "https://www.msd.utah.gov/205/Building-Services",
    "src": "https://www.brighton.utah.gov/170/Licenses-and-Permits"
   },
   "zoning_step": {
    "text": "MSD Planning/Zoning must approve location even for exempt structures.",
    "src": "https://www.msd.utah.gov/373/Do-I-Need-a-Building-Permit"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.brighton.utah.gov/170/Licenses-and-Permits"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.brighton.utah.gov/170/Licenses-and-Permits"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.brighton.utah.gov/170/Licenses-and-Permits"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.brighton.utah.gov/170/Licenses-and-Permits"
   }
  }
 },
 {
  "key": "ut-box-elder-bear-river-city",
  "city": "Bear River City",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "BEAR RIVER CITY"
  ],
  "dept": {
   "name": "Bear River City",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.bearrivercityutah.gov/city-ordinances/"
  },
  "permit": {
   "text": "Code 6.2: construction of any building or structure may not begin without town staff clearance for code compliance and issuance of a building permit. Size exemption: unverified – confirm with the building dept",
   "exempt_max_sqft": null,
   "src": "https://www.bearrivercityutah.gov/wp-content/uploads/2025/02/Chapter-6-Zoning-Administration-and-Enforcement.pdf"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "3.12/3.13: detached garage may be in a side yard if it meets zone garage requirements; garages and accessory buildings in rear yard may not cover over 50% of rear yard. Zone setback values: unverified – confirm with the building dept",
   "src": "https://www.bearrivercityutah.gov/wp-content/uploads/2025/02/Chapter-3-Supplementary-Regulations.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.bearrivercityutah.gov/wp-content/uploads/2025/02/Chapter-3-Supplementary-Regulations.pdf"
  },
  "size": {
   "text": "Garages and other accessory buildings in rear yard: not over 50% of rear yard area.",
   "src": "https://www.bearrivercityutah.gov/wp-content/uploads/2025/02/Chapter-3-Supplementary-Regulations.pdf"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.bearrivercityutah.gov/city-ordinances/"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.bearrivercityutah.gov/city-ordinances/"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.bearrivercityutah.gov/city-ordinances/"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.bearrivercityutah.gov/city-ordinances/"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.bearrivercityutah.gov/city-ordinances/"
   },
   "docs": {
    "list": [
     "Detailed site plan drawn to scale filed with Zoning Administrator (scale, north arrow, lot lines, adjacent streets/easements, existing structures, utilities, proposed construction)"
    ],
    "src": "https://www.bearrivercityutah.gov/wp-content/uploads/2025/02/Chapter-6-Zoning-Administration-and-Enforcement.pdf"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.bearrivercityutah.gov/city-ordinances/"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.bearrivercityutah.gov/city-ordinances/"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.bearrivercityutah.gov/city-ordinances/"
   }
  }
 },
 {
  "key": "ut-box-elder-corinne",
  "city": "Corinne",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "CORINNE"
  ],
  "dept": {
   "name": "City of Corinne - building permits through Box Elder County",
   "phone": "435-734-2634",
   "email": "unverified – confirm with the building dept",
   "address": "1 S Main St, Room 19, Brigham City, UT 84302",
   "url": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "permit": {
   "text": "Corinne code 9-7B-10(F): no building permit needed if accessory building footprint is 300 sq ft or less, no power, water, gas or septic, and height 15 ft or less. City page: building permits are available through Box Elder County.",
   "exempt_max_sqft": 300,
   "exempt_rule": "lte",
   "src": "https://codelibrary.amlegal.com/codes/corinneut/latest/corinne_ut/0-0-0-3405"
  },
  "setbacks": {
   "side_ft": 8,
   "rear_ft": 3,
   "house_ft": 6,
   "neighbor_ft": null,
   "text": "9-7B-10: side yard accessory building at least 8 ft from side line and 6 ft from the dwelling; not within 30 ft of the street-side property line. Rear yard: at least 6 ft from dwelling, at least 3 ft from side/rear lines; may be at or near side/rear lines if IBC met and roof drainage stays on the lot. Over 10 ft tall: distance to property line at least 30% of height.",
   "src": "https://codelibrary.amlegal.com/codes/corinneut/latest/corinne_ut/0-0-0-3405"
  },
  "height": {
   "max_ft": null,
   "text": "Permit exemption limited to 15 ft or less. Max height: unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/corinneut/latest/corinne_ut/0-0-0-3405"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://codelibrary.amlegal.com/codes/corinneut/latest/corinne_ut/0-0-0-3405"
  },
  "engineering": {
   "text": "County submittal list includes engineering package and stamped structural pages; trigger for sheds: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/180/Residential-Building-Permit-Submittal-Required-Documents-PDF"
  },
  "utilities": {
   "text": "Permit exemption requires no power, water, gas or septic.",
   "src": "https://codelibrary.amlegal.com/codes/corinneut/latest/corinne_ut/0-0-0-3405"
  },
  "climate": {
   "snow": "43 psf base ground snow load (calculate per Utah amended 1608.1.2)",
   "wind": "90 mph (3-second gust); typical Exposure C",
   "frost_in": 30,
   "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/175/Design-Criteria-PDF"
  },
  "process": {
   "apply": {
    "text": "Box Elder County Building Permits / Inspections online submission (county permits portal). City of Corinne says building permits are available through Box Elder County.",
    "url": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection",
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "docs": {
    "list": [
     "Site plan with zoning approval (orientation must match building plans)",
     "Floor plan",
     "Footing/foundation plan",
     "Floor framing",
     "Roof framing",
     "Elevations",
     "Wall section",
     "Electrical plan",
     "Engineering package and stamped structural pages",
     "Fire flow report may be required"
    ],
    "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/180/Residential-Building-Permit-Submittal-Required-Documents-PDF"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "review": {
    "text": "Standard processing time for all permits is 7 to 10 business days once all required documents are received.",
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "inspections": {
    "text": "Schedule inspections at 435-734-2634, 24-hour notice. County residential list: footing, foundation, foundation insulation, sub-rough plumbing/mechanical/electrical, rough 4-way, insulation, temporary power, power to panel, final 4-way (as applicable).",
    "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/178/Required-Inspections-PDF"
   }
  }
 },
 {
  "key": "ut-box-elder-deweyville",
  "city": "Deweyville",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "DEWEYVILLE"
  ],
  "dept": {
   "name": "Town of Deweyville",
   "phone": "(435) 239-7312",
   "address": "10870 N Highway 38, Deweyville, UT 84309",
   "url": "https://www.deweyvilleut.gov/"
  },
  "permit": {
   "text": "Code: buildings and structures that do not require a building permit under the International Building Code must still meet zoning requirements and be approved by the Planning Commission. Size threshold: unverified – confirm with the building dept",
   "exempt_max_sqft": null,
   "src": "https://www.deweyvilleut.gov/wp-content/uploads/2025/08/Approved-Code-Book-6-12-2025.docx.pdf"
  },
  "setbacks": {
   "side_ft": 15,
   "rear_ft": 3,
   "house_ft": 10,
   "neighbor_ft": null,
   "text": "5.10 (RR-35) and 6.10 (RR-5): side yard accessory building at least 15 ft from side line and 10 ft from dwelling; not in street side yard of corner lot. Rear yard: at least 10 ft from dwelling, at least 3 ft from side/rear lines. Over 10 ft tall: distance to property line at least 30% of height. Animal buildings 50 ft from neighboring dwelling and 4 ft from property line.",
   "src": "https://www.deweyvilleut.gov/wp-content/uploads/2025/08/Approved-Code-Book-6-12-2025.docx.pdf"
  },
  "height": {
   "max_ft": 35,
   "text": "RR-35 and RR-5: no building over 35 ft.",
   "src": "https://www.deweyvilleut.gov/wp-content/uploads/2025/08/Approved-Code-Book-6-12-2025.docx.pdf"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.deweyvilleut.gov/wp-content/uploads/2025/08/Approved-Code-Book-6-12-2025.docx.pdf"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.deweyvilleut.gov/"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.deweyvilleut.gov/"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.deweyvilleut.gov/"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.deweyvilleut.gov/"
   },
   "zoning_step": {
    "text": "Site plans required for all building permit applications; plans must be approved by the Planning Commission before the building permit (1.11.1).",
    "src": "https://www.deweyvilleut.gov/wp-content/uploads/2025/08/Approved-Code-Book-6-12-2025.docx.pdf"
   },
   "docs": {
    "list": [
     "Site plan / plot plan signed and dated, drawn to scale, showing lot dimensions, existing buildings, proposed building, driveways (4.6)"
    ],
    "src": "https://www.deweyvilleut.gov/wp-content/uploads/2025/08/Approved-Code-Book-6-12-2025.docx.pdf"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.deweyvilleut.gov/"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.deweyvilleut.gov/"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.deweyvilleut.gov/"
   }
  }
 },
 {
  "key": "ut-box-elder-fielding",
  "city": "Fielding",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "FIELDING"
  ],
  "dept": {
   "name": "Fielding Town",
   "phone": "435-458-3682",
   "email": "zoning questions: zoning@fieldingtown.org",
   "address": "150 South 100 West, Fielding, UT",
   "url": "https://www.fieldingtown.org/agendas-minutes-and-notices"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.fieldingtown.org/agendas-minutes-and-notices"
   }
  }
 },
 {
  "key": "ut-box-elder-honeyville",
  "city": "Honeyville",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "HONEYVILLE"
  ],
  "dept": {
   "name": "City of Honeyville",
   "phone": "(435) 279-8425",
   "email": "honeyvillecity@gmail.com",
   "address": "2635 West 6980 North, Honeyville, UT 84314",
   "url": "https://honeyvillecity.gov/forms-permits/"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://honeyvillecity.gov/forms-permits/"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "10-22-5: no accessory building in a front yard unless authorized. Side/rear setbacks: unverified – confirm with the building dept (zone chapters not read; text read from a Zoneomics mirror of the code).",
   "src": "https://www.zoneomics.com/code/honeyville-UT/chapter_22"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.zoneomics.com/code/honeyville-UT/chapter_22"
  },
  "size": {
   "text": "10-22-5(B): accessory buildings in any residential zone cover at most 25% of the rear yard.",
   "src": "https://www.zoneomics.com/code/honeyville-UT/chapter_22"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://honeyvillecity.gov/forms-permits/"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://honeyvillecity.gov/forms-permits/"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://honeyvillecity.gov/forms-permits/"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://honeyvillecity.gov/forms-permits/"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://honeyvillecity.gov/forms-permits/"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://honeyvillecity.gov/forms-permits/"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://honeyvillecity.gov/forms-permits/"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://honeyvillecity.gov/forms-permits/"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://honeyvillecity.gov/forms-permits/"
   }
  }
 },
 {
  "key": "ut-box-elder-howell",
  "city": "Howell",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "HOWELL"
  ],
  "dept": {
   "name": "Howell Town Clerk (building inspection agreement with Box Elder County)",
   "phone": "435-241-6935",
   "address": "16020 N 17400 W, Suite A, Howell, UT 84316",
   "url": "https://howelltown.utah.gov/building-permits-and-inspections"
  },
  "permit": {
   "text": "Chapter 9: building permit required to construct or alter any habitable building; agricultural buildings need no building permit (electrical meter hookup needs electrical permit). Non-agricultural shed threshold: unverified – confirm with the building dept",
   "exempt_max_sqft": null,
   "src": "https://howelltown.utah.gov/documents/540/CHAPTER_9_-_Building_Regulations.pdf"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "Chapter 9-7: front setback and corner-lot side setback at least 63 ft from road centerline or 30 ft from right-of-way, whichever is greater. Side/rear accessory setbacks: unverified – confirm with the building dept",
   "src": "https://howelltown.utah.gov/documents/540/CHAPTER_9_-_Building_Regulations.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://howelltown.utah.gov/documents/540/CHAPTER_9_-_Building_Regulations.pdf"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://howelltown.utah.gov/documents/540/CHAPTER_9_-_Building_Regulations.pdf"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://howelltown.utah.gov/building-permits-and-inspections"
  },
  "utilities": {
   "text": "Agricultural building with electrical meter hookup requires an electrical permit and inspection.",
   "src": "https://howelltown.utah.gov/documents/540/CHAPTER_9_-_Building_Regulations.pdf"
  },
  "climate": {
   "snow": "43 psf base ground snow load (calculate per Utah amended 1608.1.2)",
   "wind": "90 mph (3-second gust); typical Exposure C",
   "frost_in": 30,
   "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/175/Design-Criteria-PDF"
  },
  "process": {
   "apply": {
    "text": "Building permit application secured from the town clerk; leave detailed message, allow 1-2 business days for response.",
    "src": "https://howelltown.utah.gov/documents/540/CHAPTER_9_-_Building_Regulations.pdf"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://howelltown.utah.gov/building-permits-and-inspections"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://howelltown.utah.gov/building-permits-and-inspections"
   },
   "fees": {
    "text": "Permit fees per current Box Elder County Building and Inspection Dept fee schedule.",
    "src": "https://howelltown.utah.gov/documents/540/CHAPTER_9_-_Building_Regulations.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://howelltown.utah.gov/building-permits-and-inspections"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://howelltown.utah.gov/building-permits-and-inspections"
   }
  }
 },
 {
  "key": "ut-box-elder-mantua",
  "city": "Mantua",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "MANTUA"
  ],
  "dept": {
   "name": "Town of Mantua (Zoning Administrator) - permits processed by Box Elder County",
   "phone": "Zoning Administrator 435-279-7445; Public Works 435-730-0878",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.mantuautah.gov/forms-and-applications"
  },
  "permit": {
   "text": "unverified – confirm with the building dept (town reminds residents to check with Town Hall before building, placing or moving a shed or accessory structure; size threshold not stated).",
   "exempt_max_sqft": null,
   "src": "https://www.mantuautah.gov/forms-and-applications"
  },
  "setbacks": {
   "side_ft": 15,
   "rear_ft": 3,
   "house_ft": 10,
   "neighbor_ft": null,
   "text": "11.7.1.10 (residential zones): side yard accessory building at least 15 ft from side line and 10 ft from dwelling; not in street side yard of corner lot. Rear yard: at least 10 ft from dwelling, at least 3 ft from side/rear lines (may be at/near line if IBC met and drainage on lot). Over 10 ft tall: distance to property line at least 30% of height. Animal buildings 40 ft from any dwelling.",
   "src": "https://www.mantuautah.gov/s/Building-Packet-with-new-ordinances.docx"
  },
  "height": {
   "max_ft": 30,
   "text": "Building packet: max height of house or structure 30 ft.",
   "src": "https://www.mantuautah.gov/s/Building-Packet-with-new-ordinances.docx"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.mantuautah.gov/s/Building-Packet-with-new-ordinances.docx"
  },
  "engineering": {
   "text": "Packet: submit the application with an electronic copy of your Engineer Stamped Plans to Box Elder County (civicreview.com or email). Whether required for every shed: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.mantuautah.gov/s/Building-Packet-with-new-ordinances.docx"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.mantuautah.gov/forms-and-applications"
  },
  "climate": {
   "snow": "43 psf base ground snow load (calculate per Utah amended 1608.1.2)",
   "wind": "90 mph (3-second gust); typical Exposure C",
   "frost_in": 30,
   "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/175/Design-Criteria-PDF"
  },
  "process": {
   "apply": {
    "text": "Submit the Building Permit Application with engineer-stamped plans electronically to Box Elder County (civicreview.com) or by email; county emails them to Mantua for approval. Permit must be approved by both county and town.",
    "url": "https://www.mantuautah.gov/forms-and-applications",
    "src": "https://www.mantuautah.gov/s/Building-Packet-with-new-ordinances.docx"
   },
   "zoning_step": {
    "text": "Town zoning approval required; check with Town Hall before starting.",
    "src": "https://www.mantuautah.gov/forms-and-applications"
   },
   "docs": {
    "list": [
     "Building permit application",
     "Engineer-stamped plans",
     "Plot plan with setbacks, street names, address and compass directions (also required for outbuilding permits)"
    ],
    "src": "https://www.mantuautah.gov/s/Building-Packet-with-new-ordinances.docx"
   },
   "fees": {
    "text": "Town setback inspection $40; town admin fee $25 (packet, home-oriented). Shed permit fee: unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.mantuautah.gov/s/Building-Packet-with-new-ordinances.docx"
   },
   "review": {
    "text": "Entire process may take up to 10 business days (possibly longer if held up at the county).",
    "src": "https://www.mantuautah.gov/s/Building-Packet-with-new-ordinances.docx"
   },
   "inspections": {
    "text": "Setback inspections required before foundation is poured; call zoning administrator.",
    "src": "https://www.mantuautah.gov/s/Building-Packet-with-new-ordinances.docx"
   }
  }
 },
 {
  "key": "ut-box-elder-plymouth",
  "city": "Plymouth",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "PLYMOUTH"
  ],
  "dept": {
   "name": "Plymouth Town",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.utah.gov/pmn/files/1464001.pdf"
  },
  "permit": {
   "text": "Fee schedule FY2026-27 lists shed/outbuilding fees starting at 'shed 20 square feet or under (no electricity)' $25, so sheds appear to need a town permit/fee at small sizes; exact permit threshold: unverified – confirm with the building dept",
   "exempt_max_sqft": null,
   "src": "https://www.utah.gov/pmn/files/1464001.pdf"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.utah.gov/pmn/files/1464001.pdf"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.utah.gov/pmn/files/1464001.pdf"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.utah.gov/pmn/files/1464001.pdf"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.utah.gov/pmn/files/1464001.pdf"
  },
  "utilities": {
   "text": "Fee schedule charges more for sheds with electricity.",
   "src": "https://www.utah.gov/pmn/files/1464001.pdf"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.utah.gov/pmn/files/1464001.pdf"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1464001.pdf"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1464001.pdf"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1464001.pdf"
   },
   "fees": {
    "text": "Sheds/outbuildings: 20 sq ft or under (no electricity) $25; 20-50 sq ft (or smaller with electricity) $50; 50-100 sq ft (no electricity) $75; over 100 sq ft (or over 50 sq ft with electricity) $100.",
    "src": "https://www.utah.gov/pmn/files/1464001.pdf"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1464001.pdf"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.utah.gov/pmn/files/1464001.pdf"
   }
  }
 },
 {
  "key": "ut-box-elder-portage",
  "city": "Portage",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "PORTAGE"
  ],
  "dept": {
   "name": "Town of Portage Planning & Zoning - building permits through Box Elder County",
   "phone": "Town (435) 866-2108; Planning Chair 435-279-3258",
   "email": "tbell@portagetown.com",
   "address": "25880 N 9000 W, Portage, UT 84331",
   "url": "https://portageutah.com/building-permits-and-inspections"
  },
  "permit": {
   "text": "Land use ordinance fee section: for any building less than 200 sq ft, no building permit required unless electricity is installed (then inspection fees, no permit fee). Town page describes permit route through Box Elder County.",
   "exempt_max_sqft": 200,
   "exempt_rule": "lt",
   "src": "https://portageutah.com/documents/388/Portage_Land_Use_Ordinances_May_2025.pdf"
  },
  "setbacks": {
   "side_ft": 5,
   "rear_ft": 3,
   "house_ft": 10,
   "neighbor_ft": null,
   "text": "115.x setback table, accessory building: front 30 ft; interior side 10 ft if less than 10 ft behind the principal building, 5 ft if 10 ft or more behind; street side 30 ft; rear 3 ft (Rural Residential and Residential), 10 ft in commercial zones.",
   "src": "https://portageutah.com/documents/388/Portage_Land_Use_Ordinances_May_2025.pdf"
  },
  "height": {
   "max_ft": 35,
   "text": "Residential zones max height 35 ft.",
   "src": "https://portageutah.com/documents/388/Portage_Land_Use_Ordinances_May_2025.pdf"
  },
  "size": {
   "text": "104.8: accessory buildings in any residential zone cover at most 25% of the rear yard.",
   "src": "https://portageutah.com/documents/388/Portage_Land_Use_Ordinances_May_2025.pdf"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://portageutah.com/building-permits-and-inspections"
  },
  "utilities": {
   "text": "Under 200 sq ft: electricity installation brings inspection fees.",
   "src": "https://portageutah.com/documents/388/Portage_Land_Use_Ordinances_May_2025.pdf"
  },
  "climate": {
   "snow": "43 psf base ground snow load (calculate per Utah amended 1608.1.2)",
   "wind": "90 mph (3-second gust); typical Exposure C",
   "frost_in": 30,
   "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/175/Design-Criteria-PDF"
  },
  "process": {
   "apply": {
    "text": "Box Elder County Building Permits / Inspections online submission (county permits portal). Portage: submit building permit application through Box Elder County; county forwards to the town to check lot size, setbacks, heights; after town approval county reviews (average 7-10 days), sends back to Portage Town Clerk; pay fees and permit issued.",
    "url": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection",
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "docs": {
    "list": [
     "Site plan with zoning approval (orientation must match building plans)",
     "Floor plan",
     "Footing/foundation plan",
     "Floor framing",
     "Roof framing",
     "Elevations",
     "Wall section",
     "Electrical plan",
     "Engineering package and stamped structural pages",
     "Fire flow report may be required"
    ],
    "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/180/Residential-Building-Permit-Submittal-Required-Documents-PDF"
   },
   "fees": {
    "text": "Town fee: non-habitable buildings over 200 to 500 sq ft $25 plus inspection fees; over 500 to 1000 sq ft $50; over 1000 sq ft $100 (fee schedule changed 2006/2012; confirm current).",
    "src": "https://portageutah.com/documents/388/Portage_Land_Use_Ordinances_May_2025.pdf"
   },
   "review": {
    "text": "Standard processing time for all permits is 7 to 10 business days once all required documents are received.",
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "inspections": {
    "text": "Schedule inspections at 435-734-2634, 24-hour notice. County residential list: footing, foundation, foundation insulation, sub-rough plumbing/mechanical/electrical, rough 4-way, insulation, temporary power, power to panel, final 4-way (as applicable).",
    "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/178/Required-Inspections-PDF"
   }
  }
 },
 {
  "key": "ut-box-elder-riverside",
  "city": "Riverside",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "RIVERSIDE"
  ],
  "dept": {
   "name": "unverified – confirm with the building dept",
   "phone": "unverified – confirm with the building dept",
   "address": "unverified – confirm with the building dept",
   "url": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "permit": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection"
   }
  }
 },
 {
  "key": "ut-box-elder-snowville",
  "city": "Snowville",
  "county": "Box Elder",
  "state": "UT",
  "aliases": [
   "SNOWVILLE"
  ],
  "dept": {
   "name": "Snowville Town Hall",
   "phone": "(435) 872-8501",
   "address": "20 West Main Street, PO Box 734, Snowville, UT 84336",
   "url": "https://snowvilletown.gov/"
  },
  "permit": {
   "text": "unverified – confirm with the building dept (a 2026 meeting report says the town routes building permits through the county process; not an official source, confirm).",
   "exempt_max_sqft": null,
   "src": "https://snowvilletown.gov/"
  },
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://snowvilletown.gov/"
  },
  "height": {
   "max_ft": null,
   "text": "unverified – confirm with the building dept",
   "src": "https://snowvilletown.gov/"
  },
  "size": {
   "text": "unverified – confirm with the building dept",
   "src": "https://snowvilletown.gov/"
  },
  "engineering": {
   "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
   "unverified": true,
   "src": "https://snowvilletown.gov/"
  },
  "utilities": {
   "text": "unverified – confirm with the building dept",
   "unverified": true,
   "src": "https://snowvilletown.gov/"
  },
  "climate": {
   "snow": "unverified – confirm with the building dept",
   "wind": "unverified – confirm with the building dept",
   "frost_in": null,
   "src": "https://snowvilletown.gov/"
  },
  "process": {
   "apply": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://snowvilletown.gov/"
   },
   "zoning_step": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://snowvilletown.gov/"
   },
   "docs": {
    "list": [
     "unverified – confirm with the building dept"
    ],
    "unverified": true,
    "src": "https://snowvilletown.gov/"
   },
   "fees": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://snowvilletown.gov/"
   },
   "review": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://snowvilletown.gov/"
   },
   "inspections": {
    "text": "unverified – confirm with the building dept",
    "unverified": true,
    "src": "https://snowvilletown.gov/"
   }
  }
 },
 {
  "key": "ut-salt-lake-holladay",
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "Holladay Code 13.14.110 (R-1 zones): no accessory building in a front setback or in a required side setback abutting a street; not on an easement without the utility's written consent. In a rear yard (or between the house and a non-street side line) it must be no closer to the rear/side line than chart 13.14.101 allows, by lot size: under 8,000 sq ft = 3 ft (max total footprint 800 sq ft); 8,001–14,600 = 4 ft (850); 14,601–21,200 = 5 ft (900); 21,201–27,800 = 6 ft (950); 27,801–34,400 = 7 ft (1,000); 34,401–41,000 = 8 ft (1,050); 41,001–47,600 = 9 ft (1,100); 47,601–54,200 = 10 ft (1,150); 54,201–60,800 = 11 ft (1,200); 60,801–67,400 = 12 ft (1,250); 67,401–74,000 = 13 ft (1,300); 74,001–80,600 = 14 ft (1,350); over 80,600 = 15 ft (1,400). Max 20 ft high if in a required setback; graduated height rule in 13.14.070 B2. Distance from the house and a neighbor's house: unverified – confirm with the building dept. Other zones: unverified – confirm with the building dept.",
   "src": "https://codelibrary.amlegal.com/codes/holladayut/latest/holladay_ut/0-0-0-9184"
  }
 },
 {
  "key": "ut-salt-lake-millcreek",
  "setbacks": {
   "side_ft": null,
   "rear_ft": null,
   "house_ft": null,
   "neighbor_ft": null,
   "text": "Millcreek rewrote its zoning code in 2025; accessory structure rules are now in MKZ 18.59.030 (the earlier FAQ cited MKZ 19.14.070, which is the pre-rewrite number). Confirmed from the Sept 28, 2026 council staff report ZT-26-002 (a proposed redline): where the rear or side yard abuts a public right-of-way, the accessory structure must be 20 ft from the property line that abuts the right-of-way (unless a UDOT/city noise barrier separates it). Side/rear setbacks elsewhere, distance from the house: unverified – confirm with the building dept (the older code said 30 in from side/rear lines up to 14 ft high, 1 in more per inch above 14 ft up to 12 ft 6 in, and 6 ft from the main building; not confirmed in the current 18.59.030).",
   "src": "https://www.millcreekut.gov/AgendaCenter/ViewFile/Item/935?fileID=31198"
  }
 },
 {
  "key": "ut-box-elder-bear-river-city",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.bearrivercityutah.gov/city-ordinances/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-box-elder-county-unincorporated",
  "construction": {
   "trusses": {
    "text": "Box Elder County 'Residential Accessory Structures Less Than 600 Sq Ft' handout (IRC 2009 version, 50 psf ground snow, last updated 01/09/13): rafters per its Table 1 or manufactured trusses at 24 in o.c.; manufactured trusses must be used instead of rafters if the span is over 20 ft. Handout limited to one story, 600 sq ft or less, no more than 30 ft in either dimension. Note: county design snow load is 43 psf ground snow (design criteria page) and the handout assumes 50 psf. The handout is based on the 2009 IRC; confirm it is still current.",
    "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/179/Residential-Accessory-Structures-Less-Than-600-Sq-Ft-Requirements-PDF"
   },
   "engineered_plans": {
    "text": "The county handout lets an owner build a 600 sq ft or smaller one-story structure from its prescriptive details; other buildings need engineered plans. Exact trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/179/Residential-Accessory-Structures-Less-Than-600-Sq-Ft-Requirements-PDF",
    "unverified": true
   },
   "slab": {
    "text": "Same handout: thickened-edge (monolithic) slab shown for structures up to 600 sq ft: 12 in wide x 12 in deep edge, 3-1/2 in minimum slab, concrete 3,000 psi max 5 in slump. County frost depth is 30 in (design criteria); the handout's detail shows a 12 in deep edge, not a 30 in frost-depth footing (IRC R403.1.4.1 exempts buildings this size). Over 600 sq ft: standard foundation.",
    "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/179/Residential-Accessory-Structures-Less-Than-600-Sq-Ft-Requirements-PDF"
   },
   "rebar": {
    "text": "Same handout: #4 bar top and bottom in the thickened edge; #3 dowels at 24 in o.c.; 1/2 in x 10 in J-bolts embedded 7 in at 32 in o.c., within 12 in of each plate end but not closer than 4 in, minimum 2 bolts per plate piece, 3x3x0.229 plate washers; rebar and anchor bolts must be tied in place before the pour.",
    "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/179/Residential-Accessory-Structures-Less-Than-600-Sq-Ft-Requirements-PDF"
   }
  }
 },
 {
  "key": "ut-box-elder-brigham-city",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://media.rainpos.com/1276/residentialaccessorybuildings.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-corinne",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "County submittal list includes engineering package and stamped structural pages; trigger for sheds: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.boxeldercountyut.gov/DocumentCenter/View/180/Residential-Building-Permit-Submittal-Required-Documents-PDF",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.boxeldercountyut.gov/DocumentCenter/View/175/Design-Criteria-PDF). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-deweyville",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.deweyvilleut.gov/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-elwood",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://elwoodtown.gov/building-permits-and-inspections",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-fielding",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.fieldingtown.org/agendas-minutes-and-notices",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-garland",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.garlandutah.gov/building-permits/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-honeyville",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://honeyvillecity.gov/forms-permits/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-howell",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://howelltown.utah.gov/building-permits-and-inspections",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.boxeldercountyut.gov/DocumentCenter/View/175/Design-Criteria-PDF). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-mantua",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Packet: submit the application with an electronic copy of your Engineer Stamped Plans to Box Elder County (civicreview.com or email). Whether required for every shed: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.mantuautah.gov/s/Building-Packet-with-new-ordinances.docx",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.boxeldercountyut.gov/DocumentCenter/View/175/Design-Criteria-PDF). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-perry",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.perrycityut.gov/index.htm",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-plymouth",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.utah.gov/pmn/files/1464001.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-portage",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://portageutah.com/building-permits-and-inspections",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.boxeldercountyut.gov/DocumentCenter/View/175/Design-Criteria-PDF). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-riverside",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.boxeldercountyut.gov/195/Building-Permits-Inspection",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-snowville",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://snowvilletown.gov/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-tremonton",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "CONFLICT: the city's Building Design Criteria sheet says all plans submitted must be stamped by a Utah structural engineer or architect, but the plan-submittal sheet says residential plans need not be professionally drawn (only legible, to scale, minimum 11x17). Both documents appear dated (the criteria sheet lists 2012 I-Codes). Shed trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://siterepository.s3.amazonaws.com/63/building_design_criteria.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://siterepository.s3.amazonaws.com/63/building_design_criteria.pdf). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-box-elder-willard",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.willardcityut.gov/planning-and-zoning.html",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-cache-cache-county-unincorporated",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "County requires engineering calculations and an engineer's stamp on plans (county electronic plan submission page). ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-cache-hyde-park",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.cachecounty.gov/building/building-inspectors.html). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-cache-hyrum",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.cachecounty.gov/building/building-inspectors.html). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-cache-logan",
  "construction": {
   "trusses": {
    "text": "Logan's Shed & Detached Garage Guide asks for framing materials and roof framing details and anchoring methods on the plans; it does not say trusses are required or banned. Truss rule: unverified – confirm with the building dept.",
    "src": "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf",
    "unverified": true
   },
   "engineered_plans": {
    "text": "Logan's guide: plans must include 'Engineering, if required by code'; the size/height trigger is unverified – confirm with the building dept. The guide says a permit is needed over 200 sq ft. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf",
    "unverified": true
   },
   "slab": {
    "text": "Logan's guide requires footings and foundations to be shown with size, depth and width; it does not say whether a monolithic slab is accepted. Slab type: unverified – confirm with the building dept. State baseline: IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less, eave 10 ft or less from frost-depth footings.",
    "src": "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf",
    "unverified": true
   },
   "rebar": {
    "text": "Logan's guide requires the plans to show steel placement and spacing and hold-down strap locations for footings and foundations; it gives no standard bar sizes. Specifics: unverified – confirm with the building dept.",
    "src": "https://cms9files.revize.com/loganut/departments/comdev/building/Shed%20&%20Detached%20Garage%20Guide%202025.pdf",
    "unverified": true
   }
  }
 },
 {
  "key": "ut-cache-millville",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.cachecounty.gov/building/building-inspectors.html). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-cache-nibley",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.cachecounty.gov/building/building-inspectors.html). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-cache-north-logan",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "No local stamped-plan trigger found on the city page; no local amendments to the state codes. Plans go through the city building department (separate from Cache County). ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.northlogancity.gov/building",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-cache-providence",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.cachecounty.gov/building/building-inspectors.html). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-cache-richmond",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.cachecounty.gov/building/building-inspectors.html). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-cache-river-heights",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.cachecounty.gov/building/building-inspectors.html). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-cache-smithfield",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Cache County (which issues Smithfield's building permits): building plans must include engineering calculations and an engineer's stamp (Electronic Plan Submission page). Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.cachecounty.gov/building/building-inspectors.html). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-cache-wellsville",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Cache County (issues the building permit): plans must include engineering calculations and an engineer's stamp. Applies to any shed that needs a permit (over 200 sq ft). Same as ShedPro policy.",
    "src": "https://cachecounty.gov/building/electronic-plan-submission.html"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.cachecounty.gov/building/building-inspectors.html). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-bountiful",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Plan-stamp trigger for sheds not stated on the city's building page; code 14-4-105(J)(1)(i) requires the structure to meet the IBC. unverified – confirm with the building dept. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://www.bountiful.gov/DocumentCenter/View/637/Chapter-4-R---Single-Family-Residential-PDF",
    "unverified": true
   },
   "slab": {
    "text": "Bountiful's Design Criteria sheet: frost depth 30 in. State baseline: IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less, eave 10 ft or less from frost-depth footings, so a monolithic slab is allowed by the model code for that size. City amendment or handout on slab type: unverified – confirm with the building dept. Design Criteria sheet also lists wind 140 mph (Vasd 108), Exposure B, snow per the USU Utah snow load site (relevant to truss/rafter design).",
    "src": "https://www.bountiful.gov/DocumentCenter/View/353/Design-Criteria-PDF",
    "unverified": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-centerville",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.centervilleutah.gov/living-here/building-and-renovating/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-clearfield",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "No stamped-plan trigger for sheds in the code section read. unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://codelibrary.amlegal.com/codes/clearfieldut/latest/clearfield_ut/0-0-0-7398",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-clinton",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.clintoncity.net/DocumentCenter/View/2393/Small-Shed-Handout",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-farmington",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Permit packet requires two sets of plans and engineering calculations wet-stamped by an engineer (page describes the general permit packet; applies to submitted building plans). ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://www.farmington.utah.gov/193/Permits-Inspections"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-fruit-heights",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.fruitheights.gov/251/Building-Permits",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-kaysville",
  "construction": {
   "trusses": {
    "text": "Kaysville's Accessory Building checklist asks for 'rafter or truss size, direction and anchoring' and truss detail in the wall sections, so site-built rafters and trusses are both accepted on the checklist.",
    "src": "https://kaysville.gov/DocumentCenter/View/5227/Accessory-BuildingAdditionCarport-Checklist"
   },
   "engineered_plans": {
    "text": "Kaysville's checklist says: 'Engineering required on all plans and calculations that are stamped by a licensed structural engineer.' That reads as stamped engineering on every permitted accessory building (over 200 sq ft), but the wording is unclear – unverified – confirm with the building dept. It cites the 2021 IRC. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://kaysville.gov/DocumentCenter/View/5227/Accessory-BuildingAdditionCarport-Checklist",
    "unverified": true
   },
   "slab": {
    "text": "The checklist wants footing and foundation detail with the size and depth of footings; it does not say whether a monolithic slab is accepted. Slab type: unverified – confirm with the building dept. State baseline: IRC R403.1.4.1 exemption for 600 sq ft or less, eave 10 ft or less.",
    "src": "https://kaysville.gov/DocumentCenter/View/5227/Accessory-BuildingAdditionCarport-Checklist",
    "unverified": true
   },
   "rebar": {
    "text": "The checklist requires a rebar schedule, anchor bolt size and spacing, and exterior hold-down strap type and location on the footing/foundation detail; no standard numbers are given. Specifics: unverified – confirm with the building dept.",
    "src": "https://kaysville.gov/DocumentCenter/View/5227/Accessory-BuildingAdditionCarport-Checklist",
    "unverified": true
   }
  }
 },
 {
  "key": "ut-davis-layton",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.laytoncityutah.gov/LC/City/FAQ",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-north-salt-lake",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.nslcity.gov/97/Building",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-south-weber",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://southwebercity.gov/wp-content/uploads/Do-I-NEED-a-Building-Permit.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-sunset",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Commercial plans must be stamped by a Utah State engineer. Residential/shed stamp rule: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.sunsetut.gov/173/Building-Permits",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-syracuse",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.syracuseut.gov/160/Building",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-west-bountiful",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Building permit plans are required to be wet-stamped/signed by a licensed engineer (permit submittal requirements), with structural calculations for structural work. Applies to permit-required buildings (200 sq ft+); same as ShedPro policy.",
    "src": "https://wbcityut.gov/building-permits/"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://wbcityut.gov/building-permits/). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-west-point",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own. Local size trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-1-scope-and-administration",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-davis-woods-cross",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Proposed structure larger than 800 sq ft: stamped engineering from a Utah-licensed Structural Engineer is required as part of the plans. Between 200 and 800 sq ft: no stamp required by this sheet. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://www.woodscross.gov/DocumentCenter/View/142/ShedsDetached-Structures-PDF"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-rich-garden-city",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own. Local size trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-1-scope-and-administration",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-alta",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://townofalta.utah.gov/building-department/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-bluffdale",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "City's residential plan review list requires structural calculations and plans stamped by a structural engineer for dwellings; for a shed it is not stated. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.bluffdale.gov/526/Building-Permits",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-brighton",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.brighton.utah.gov/170/Licenses-and-Permits",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-cottonwood-heights",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "City plan pages for accessory buildings not read; stamped-plan trigger for sheds not found. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.cottonwoodheights.utah.gov/city-services/building-permits",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.cottonwoodheights.utah.gov/city-services/building/codes-and-standards). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-draper",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "No stamped-plan trigger for sheds found; the Building Division reviews plans submitted digitally. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.draperutah.gov/business-development/building-and-renovating/building-permits/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-herriman",
  "construction": {
   "trusses": {
    "text": "Herriman's sample section diagram for a detached garage of 600 sq ft or less, light-frame, eave 10 ft or less shows either rafters (2x_ at _ in o.c. with a ridge board and rafter ties at every connection) or trusses at 24 in o.c. – both are accepted on the sample. The city asks for roof/truss information in the section drawing.",
    "src": "https://www.herriman.gov/uploads/files/951/TypicalSectionDiagram.pdf"
   },
   "engineered_plans": {
    "text": "Herriman's Detached Structures page: if the proposed structure is larger than 800 sq ft, stamped engineering from a Utah-licensed structural engineer is required with the plans. A permit is required over 200 sq ft. Below 800 sq ft the page does not require a stamp. ShedPro policy is stricter: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://www.herriman.gov/detached-structures"
   },
   "slab": {
    "text": "Herriman's sample section diagram (marked 'informational only, may not reflect all currently approved or required code items') shows a standard footing 30 in below grade with a 10 in x 20 in footing, not a monolithic slab. The city's inspection sheet lists a 'mono-pour' footing-and-foundation inspection, so monolithic pours are inspected, but the page gives no size rule for them – unverified – confirm with the building dept.",
    "src": "https://www.herriman.gov/uploads/files/5490/Required-Inspections-Det-Garage.pdf",
    "unverified": true
   },
   "rebar": {
    "text": "Herriman sample diagram: two #4 bars continuous in a 10 in x 20 in footing, 1/2 in x 7 in anchor bolts at 32 in o.c., 2 in x _ redwood or treated plate, 6 in from grade to bottom of the sill plate. The diagram is a sample only.",
    "src": "https://www.herriman.gov/uploads/files/951/TypicalSectionDiagram.pdf"
   }
  }
 },
 {
  "key": "ut-salt-lake-holladay",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Holladay's accessory building worksheet must be completed by 'the architect/designer submitting building plans'; a one-story accessory building under 200 sq ft that meets setback and height needs no permit. A stamp trigger is unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://cms3.revize.com/revize/cityofholladay/Document%20Center/How%20Do%20I/Applications%20and%20Forms/Zoning/Holladay-Building-Permit-Submittal-worksheet_accessory-buildings.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-midvale",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "No stamped-plan trigger for sheds found; all construction must meet the building code. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://midvale.municipal.codes/Code/17-7-1.8",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-millcreek",
  "construction": {
   "trusses": {
    "text": "Millcreek's Accessory Structure Requirements list 'Truss design and calculations' as a deferred submittal: the drawings must be stamped by a design professional and approved by the engineer of record. So trusses, if used, need stamped drawings. Stick-framed rafters: unverified – confirm with the building dept.",
    "src": "https://www.millcreekut.gov/DocumentCenter/View/2359/Accessory-Structure-Requirements"
   },
   "engineered_plans": {
    "text": "The same sheet requires structural plans (footing, foundation, post/beam sizes and schedules) and structural calculations showing all design loads, and refers to an 'engineer of record'. It does not state a size threshold for a stamp – unverified – confirm with the building dept. It cites the 2021 IRC. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://www.millcreekut.gov/DocumentCenter/View/2359/Accessory-Structure-Requirements",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-msd-unincorporated",
  "construction": {
   "trusses": {
    "text": "The county's (MSD) Accessory Structure Handout drawing details roof trusses: full-height solid blocking between trusses, a connector rated 175 lb uplift or more at each truss-to-top-plate connection, and a (2) 2x12 or LVL header where trusses run parallel to a header. 2x4 walls at 16 in o.c., 10 ft max wall height. Whether site-built rafters are accepted instead is unverified – confirm with the building dept.",
    "src": "https://msd.utah.gov/DocumentCenter/View/1163/Accessory-Structure-Handout",
    "unverified": true
   },
   "engineered_plans": {
    "text": "MSD requires stamped plans to be on site, printed full size, for inspections; the stamp trigger for sheds is not stated. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.msd.utah.gov/205/Building-Services",
    "unverified": true
   },
   "slab": {
    "text": "Monolithic (thickened-edge) slab is allowed by the MSD Accessory Structure Handout (same drawing as SLC's), with limits: no more than 600 sq ft, only where the existing grade varies 6 in or less across the length and width, poured in one continuous pour with thickened footings around the whole perimeter (drawing shows 12 in wide, 12 in below grade); 4 in of concrete on 4–6 in of crushed gravel or undisturbed soil; wall height 10 ft max; concrete next to the slab must slope 1/4 in per ft for 5 ft; a concrete-encased UFER ground is required if electric service is provided. Not stated on the drawing: whether larger buildings need frost-depth footings (IRC R403.1.4.1 applies).",
    "src": "https://msd.utah.gov/DocumentCenter/View/1163/Accessory-Structure-Handout"
   },
   "rebar": {
    "text": "MSD handout (same drawing as SLC's) drawing: 2 – #4 rebar continuous in the thickened edge; slab steel shown as #3 rebar at 24 in o.c. or 6x6-10 mesh; 1/2 in x 10 in anchor bolts at 32 in o.c., first bolt 4–12 in from the end of the plate, at least 2 per plate, 1/4 x 3 x 3 in plate washers; treated sill plate; 6–12 in of clearance from grade.",
    "src": "https://msd.utah.gov/DocumentCenter/View/1163/Accessory-Structure-Handout"
   }
  }
 },
 {
  "key": "ut-salt-lake-murray",
  "construction": {
   "trusses": {
    "text": "Murray's Detached Garage Permit checklist (updated 10/21/24) asks for 'rafter size and spacing and/or truss details and layout', so site-built rafters are allowed as well as trusses.",
    "src": "https://murray.utah.gov/DocumentCenter/View/15997/Detached-Garage-Checklist-102124"
   },
   "engineered_plans": {
    "text": "No stamped-plan rule for sheds found; the city requires a paper copy of approved stamped plans on site for inspections of permits issued in eProcess 360. unverified – confirm with the building dept. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://murray.utah.gov/167/Building-Division",
    "unverified": true
   },
   "slab": {
    "text": "The checklist requires footing size, depth and reinforcement and foundation height, thickness and reinforcement to be shown; it does not say whether a monolithic slab is accepted. City frost depth 30 in. Slab type: unverified – confirm with the building dept. State baseline: IRC R403.1.4.1 frost-protection exemption for 600 sq ft or less, eave 10 ft or less.",
    "src": "https://murray.utah.gov/DocumentCenter/View/15997/Detached-Garage-Checklist-102124",
    "unverified": true
   },
   "rebar": {
    "text": "The checklist requires the plans to show footing reinforcement, foundation reinforcement, mud sill and anchor bolts; no bar sizes given. Specifics: unverified – confirm with the building dept.",
    "src": "https://murray.utah.gov/DocumentCenter/View/15997/Detached-Garage-Checklist-102124",
    "unverified": true
   }
  }
 },
 {
  "key": "ut-salt-lake-riverton",
  "construction": {
   "trusses": {
    "text": "Riverton's accessory structure page (updated June 18, 2024): manufactured trusses must be used instead of rafters if the roof span is over 20 ft. Its garage example sheet shows manufactured trusses at 24 in o.c. with an H1 or H2.5 clip at each truss end and a solid block at the truss bearing point. Under 20 ft: conventional rafters are allowed by the IRC; the page does not say otherwise.",
    "src": "https://www.rivertonutah.gov/building/accessory-structure-requirements.php"
   },
   "engineered_plans": {
    "text": "No stamped-plan rule for sheds found. City says: a detached garage/shed up to 600 sq ft, wall height 10 ft or less and 30 ft max length/width may use the city's approved monolithic slab drawing; over 600 sq ft or walls over 10 ft must use standard footing and foundation. Whether those need an engineer's stamp is unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.rivertonutah.gov/building/accessory-structure-requirements.php",
    "unverified": true
   },
   "slab": {
    "text": "Riverton: a detached garage or shed up to 600 sq ft, wall height 10 ft or less and no more than 30 ft in either direction may use the city-approved monolithic slab drawing (we did not retrieve that drawing). Over 600 sq ft or walls over 10 ft must use a standard footing and foundation. City frost depth is 30 in; the example sheet shows a footing bottom 30 in below grade with a 4 in slab for a standard foundation, and says to provide footing/foundation requirements 'per state Empirical design or per Engineering'.",
    "src": "https://www.rivertonutah.gov/building/accessory-structure-requirements.php"
   },
   "rebar": {
    "text": "Riverton example sheet (marked 'example only', 'common code requirements'): 10 in x 20 in footing with (2) #4 bars; 8 in foundation wall with #4 rebar at 24 in o.c. both vertical and horizontal; 4 in slab; 1/2 in x 10 in J-bolts at 32 in o.c. with 3x3 plate washers, a bolt within 1 ft of each end/corner. Rebar for the city's monolithic drawing: not retrieved – unverified – confirm with the building dept.",
    "src": "https://cms8.revize.com/revize/rivertonut/departments/building/documents/garage-examples-and-notes.pdf"
   }
  }
 },
 {
  "key": "ut-salt-lake-salt-lake-city",
  "construction": {
   "trusses": {
    "text": "SLC's drawing details roof trusses: full-height solid blocking between trusses, a connector rated 175 lb uplift or more at each truss-to-top-plate connection, and a (2) 2x12 or LVL header where trusses run parallel to a header. 2x4 walls at 16 in o.c., 10 ft max wall height. Whether site-built rafters are accepted instead is unverified – confirm with the building dept.",
    "src": "https://www.slcdocs.com/building/Residential%20Detached%20Garage%20Construction.pdf",
    "unverified": true
   },
   "engineered_plans": {
    "text": "SLC's garage drawing says return walls narrower than a table (min 32 in for 8 ft walls, 36 in for 9 ft, 40 in for 10 ft) need engineering or a proprietary shearwall. The residential checklist says a licensed architect's or structural engineer's stamp is required 'when required by law'; a shed size trigger is unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://www.slcdocs.com/building/Residential%20Detached%20Garage%20Construction.pdf",
    "unverified": true
   },
   "slab": {
    "text": "Monolithic (thickened-edge) slab is allowed by SLC's's Residential Garage Construction drawing, with limits: no more than 600 sq ft, only where the existing grade varies 6 in or less across the length and width, poured in one continuous pour with thickened footings around the whole perimeter (drawing shows 12 in wide, 12 in below grade); 4 in of concrete on 4–6 in of crushed gravel or undisturbed soil; wall height 10 ft max; concrete next to the slab must slope 1/4 in per ft for 5 ft; a concrete-encased UFER ground is required if electric service is provided. Not stated on the drawing: whether larger buildings need frost-depth footings (IRC R403.1.4.1 applies).",
    "src": "https://www.slcdocs.com/building/Residential%20Detached%20Garage%20Construction.pdf"
   },
   "rebar": {
    "text": "SLC's drawing: 2 – #4 rebar continuous in the thickened edge; slab steel shown as #3 rebar at 24 in o.c. or 6x6-10 mesh; 1/2 in x 10 in anchor bolts at 32 in o.c., first bolt 4–12 in from the end of the plate, at least 2 per plate, 1/4 x 3 x 3 in plate washers; treated sill plate; 6–12 in of clearance from grade.",
    "src": "https://www.slcdocs.com/building/Residential%20Detached%20Garage%20Construction.pdf"
   }
  }
 },
 {
  "key": "ut-salt-lake-sandy",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "City permit sheet: structural plans stamped by a Utah-licensed engineer if the structure exceeds 750 sq ft or walls exceed 10 ft, as determined by the Building Official. ShedPro policy is stricter: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://content.civicplus.com/api/assets/7ee22fda-3993-4ba5-af2f-235216570fda"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-south-jordan",
  "construction": {
   "trusses": {
    "text": "South Jordan's detached accessory building permit requirements list 'Truss Details' with the structural plans (with elevations and a wall section), so truss drawings are expected with the permit set. It does not say stick-built rafters are banned.",
    "src": "https://sjc.utah.gov/DocumentCenter/View/3956/Detached-Accessory-Building-Permit-Application-Requirements"
   },
   "engineered_plans": {
    "text": "The city's permit requirements ask for architectural and structural plans but do not mention an engineer's stamp; the size trigger is unverified – confirm with the building dept. Structures under 200 sq ft fall under the Planning accessory building flyer. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://sjc.utah.gov/DocumentCenter/View/3956/Detached-Accessory-Building-Permit-Application-Requirements",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.sjc.utah.gov/266/Building-Department). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-south-salt-lake",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "City may ask for plans printed 12x36 for wet stamps during permit review; stamp trigger for sheds not stated. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://sslc.gov/640/Apply-for-a-Building-Permit",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-taylorsville",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "City says anyone competent may prepare plans for most residential projects up to 3,000 sq ft, but 'some designs, sizes or types of buildings will require a design professional'; shed trigger not stated. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.taylorsvilleut.gov/government/building-department",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.taylorsvilleut.gov/government/building-department). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-west-jordan",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Application needs a site plan and construction drawings; a stamped-plan size trigger is not stated in the brochure. ShedPro policy: over 200 sq ft needs engineer-stamped plans. unverified – confirm with the building dept. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.westjordan.utah.gov/accessory-structure-brochure/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.westjordan.utah.gov/community-development/building-and-safety/design-criteria/). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-salt-lake-west-valley-city",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "West Valley City's Garage Permit page: 2x4 walls at 16 in o.c. are allowed up to 10 ft high without engineering; 2x6 at 16 in o.c. (see details) above that. Required: 2 sets of construction plans and 2 site plans. No size trigger for a stamp is stated; wall height over 10 ft needs engineering. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://www.wvc-ut.gov/government/department_list/community_development/building_inspections/permit_requirements/garage_permit.php",
    "unverified": true
   },
   "slab": {
    "text": "The city's 'Garage Monolithic Slab' drawing is titled 'Monolithic footing for attached garages and additions' (footing 30 in deep). For a detached garage or shed the slab type is unverified – confirm with the building dept.",
    "src": "https://www.wvc-ut.gov/Document%20Center/Community%20Development/Building%20Inspections/Garage%20Monolithic%20Slab.pdf",
    "unverified": true
   },
   "rebar": {
    "text": "City drawing for attached garages and additions (monolithic footing): #4 bars at 24 in o.c. each way, 1/2 in x 10 in anchor bolts at 6 ft o.c., footing 30 in deep, 6 in above grade. For detached buildings: unverified – confirm with the building dept.",
    "src": "https://www.wvc-ut.gov/Document%20Center/Community%20Development/Building%20Inspections/Garage%20Monolithic%20Slab.pdf",
    "unverified": true
   }
  }
 },
 {
  "key": "ut-utah-alpine",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://alpineut.gov/157/Building-Department",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-american-fork",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.americanfork.gov/FAQ.aspx?QID=155",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-cedar-fort",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://media.rainpos.com/6686/Consolidated_Fee_Schedule_April_15_2025_20250816104959.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-cedar-hills",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://codelibrary.amlegal.com/codes/cedarhillsut/latest/cedarhills_ut/0-0-0-5483",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-eagle-mountain",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Handout says a permit ensures the structure is engineered to minimum safety requirements; stamp trigger for sheds: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://eaglemountain.gov/wp-content/uploads/2024/10/building-what-requires-permit-and-why.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-elberta",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://codev.utahcounty.gov/codev/forms/submittal-requirements-garage-2018.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-elk-ridge",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.utah.gov/pmn/files/1523238.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-fairfield",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "151.25: documents required include 'Stamped digital building plans'; plans go to a contracted engineer for plan review. Whether every accessory building: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://codelibrary.amlegal.com/codes/fairfieldut/latest/fairfield_ut/0-0-0-4115",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-genola",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Permit procedure: building plans (two 24x36 and one 11x17) must be wet stamped engineered, plus structural engineering books. Whether this applies to accessory buildings: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://storage.googleapis.com/juniper-media-library/290/2025/04/Accessory_Permit_Packet_-_2024-merged.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-goshen",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Permit application has an 'Eng. Approval Required' checkbox; trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://media.rainpos.com/10801/Town_of_Goshen_Permit_Application_New_2025.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-highland",
  "construction": {
   "trusses": {
    "text": "Highland's accessory structure submittal requires structural plans, details and structural calculations designed to the 2021 IRC as amended by Utah; it does not mention trusses or rafters. Truss rule: unverified – confirm with the building dept.",
    "src": "https://www.highlandut.gov/DocumentCenter/View/9657/Accessory-Structure-Submittal",
    "unverified": true
   },
   "engineered_plans": {
    "text": "Highland: 'Plans prepared by an architect or engineer must be stamped and signed.' Structural plans, details and calculations are required for every accessory structure permit (over 200 sq ft, more than one story, or on a permanent foundation). Whether an engineer must prepare them is not stated – unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://www.highlandut.gov/DocumentCenter/View/9657/Accessory-Structure-Submittal",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-lehi",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Permit packet: 'Engineering packet [if necessary]'. unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.lehi-ut.gov/media/wthhvwc4/residential-detached-garage.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-lindon",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://lindon.municipal.codes/Code/17.44.140",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-mapleton",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://codelibrary.amlegal.com/codes/mapletonut/latest/mapleton_ut/0-0-0-9174",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-orem",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://orem.gov/wp-content/uploads/2026/01/What-Needs-A-Permit-2026.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-payson",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Payson's Sheds handout (revised 6-2021): sheds of 201 sq ft or more need one set of plans and an electronic submittal with a site plan, floor plan and cross section; sheds 200 sq ft or less need a permit with no fee. The handout does not mention an engineer's stamp – unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF",
    "unverified": true
   },
   "slab": {
    "text": "LOCAL DIFFERENCE: Payson's shed handout says the cross section must show the bottom of the footing 30 in below finished grade for frost protection. That is stricter than the IRC R403.1.4.1 exemption (600 sq ft or less, eave 10 ft or less), so a monolithic slab may not be accepted – confirm with the building dept. Handout dated 6-2021.",
    "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF",
    "unverified": true
   },
   "rebar": {
    "text": "Payson's handout requires the cross section to show steel placement, size and grade; no standard numbers given. Specifics: unverified – confirm with the building dept.",
    "src": "https://www.paysonutah.gov/DocumentCenter/View/1062/Sheds-8525-KB-PDF",
    "unverified": true
   }
  }
 },
 {
  "key": "ut-utah-pleasant-grove",
  "construction": {
   "trusses": {
    "text": "Pleasant Grove's Garages & Sheds plan submission sheet asks for wall and roof framing member size and spacing; it does not say trusses are required. Truss rule: unverified – confirm with the building dept.",
    "src": "https://cms2.revize.com/revize/pleasantgroveut/Documents/Departments/Community%20Development/Building%20Division/garages.pdf",
    "unverified": true
   },
   "engineered_plans": {
    "text": "Pleasant Grove: an engineering lateral analysis is required for structures having 35 ft between braced wall lines, wall heights over 10 ft, a single room over 900 sq ft, or ground snow load over 70 psf. Otherwise the sheet does not require a stamp – other triggers unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://cms2.revize.com/revize/pleasantgroveut/Documents/Departments/Community%20Development/Building%20Division/garages.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "The sheet requires the plan to show the footing and foundation with the required reinforcement and the treated/redwood sill plate with anchor bolt size and spacing; no standard numbers given. Specifics: unverified – confirm with the building dept.",
    "src": "https://cms2.revize.com/revize/pleasantgroveut/Documents/Departments/Community%20Development/Building%20Division/garages.pdf",
    "unverified": true
   }
  }
 },
 {
  "key": "ut-utah-provo",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.provo.gov/200/Building",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-salem",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://media.rainpos.com/1443/Accessory_Building_Ordinance.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-santaquin",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Accessory submittal list: 'If your plans have been engineered, upload the signed and stamped plans along with the Engineering Calculations.' When engineering is required: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.santaquin.gov/1480/Accessory-Structure-Building-Permits-Ite",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-saratoga-springs",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.saratogasprings-ut.gov/220/Obtaining-a-Building-Permit",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-spanish-fork",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.spanishfork.gov/living-in-our-community/building/building-permits-inspections/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-springville",
  "construction": {
   "trusses": {
    "text": "Springville's Accessory Building Construction pamphlet (2026) has a sample one-story detached garage section showing either manufactured trusses or 2x rafters at a stated spacing, and the permit checklist asks for truss information (design and layout from the manufacturer). Design criteria: wind 115 mph Exposure C, seismic D1, frost 30 in, ground snow site-specific.",
    "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/accessory-pamphlet.pdf"
   },
   "engineered_plans": {
    "text": "Submittal list includes 'Engineering if needed (calcs and endorsement)' and truss information. Exact trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/Accessory-Structure-Permit-Process-2026.pdf",
    "unverified": true
   },
   "slab": {
    "text": "Springville pamphlet, sample Foundation Detail A (limited to 600 sq ft and eave height 10 ft or less): thickened-edge slab with 3-1/2 in minimum concrete, no frost-depth footing. Detail B (over 600 sq ft, eave 10 ft or less): footing 30 in minimum below grade. Both samples say 'check with local building dept for swelling soils' and are 'samples only'. City frost depth: 30 in.",
    "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/accessory-pamphlet.pdf"
   },
   "rebar": {
    "text": "Springville pamphlet sample Detail A: #4 rebar continuous top and bottom of the thickened edge; 1/2 in x 10 in steel anchor bolts at 6 ft 0 in o.c. max, 7 in min penetration, max 12 in from each corner and 12 in from each end of a plate (min 2 bolts per plate piece). Detail B: #4 rebar continuous top and bottom; 'rebar spacing per state amendment' for the footing.",
    "src": "https://www.springvilleutah.gov/community-development/wp-content/uploads/sites/5/2026/04/accessory-pamphlet.pdf"
   }
  }
 },
 {
  "key": "ut-utah-utah-county-unincorporated",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "County submittal list for additions, garages, carports, storage sheds or similar includes 'Engineered Plans & Calculations'. Whether required for every shed: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://codev.utahcounty.gov/codev/forms/submittal-requirements-garage-2018.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-vineyard",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.vineyardutah.gov/government/community_development.php",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-utah-woodland-hills",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Permit packet (new homes checklist) lists wet-stamped engineered plans; accessory-specific trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.woodlandhills-ut.gov/uploads/building-permit-packet-11-2026.pdf",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-farr-west",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "No stamped-plan trigger for sheds found on the city pages. unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://farrwestcity.gov/building-permit-required",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-harrisville",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://harrisvillecity.gov/building/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-hooper",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.hoopercity.gov/building-permits-and-forms",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-huntsville",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Land Use Permit step requires a site plan and engineered plans; the building permit application is submitted with a set of electronic engineered plans (for structures 200 sq ft or larger). Same as ShedPro policy.",
    "src": "https://huntsvilleutah.gov/building-permits-and-land-use-forms"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-marriott-slaterville",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.marriott-slaterville.org/community-development/page/building-permit-application",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-north-ogden",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Commercial plans need a state-licensed professional's stamp (page text). Shed rule: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.northogdencity.gov/departments/building/building_codes.php",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.northogdencity.gov/departments/building/building_codes.php). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-ogden",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own. Local size trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-1-scope-and-administration",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Frost depth on file for this jurisdiction: 30 in (https://www.ogdencity.gov/184/Design-Criteria). Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-plain-city",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "9-1-3(A)(3): the building inspector may issue a certificate of exception in lieu of an engineer's statement, implying an engineer's statement is normally part of the permit file. Shed-specific trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://codelibrary.amlegal.com/codes/plaincityut/latest/plaincity_ut/0-0-0-3371",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-pleasant-view",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.pleasantviewut.gov/168/Planning-Zoning-Building",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-riverdale",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.riverdaleutah.gov/department/community_development/index.php",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-roy",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "Buildings over 600 sq ft must have engineered footings and foundations per the Utah State amendment (packet note on the 2015 IRC). Under 400 sq ft may sit on a 3-1/2 in. slab; 400-600 sq ft monolithic slab. Whole-building stamped plans trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://cms7files1.revize.com/roycityut/Departments/building%20permits%20inspections/handouts/Detached%20Structures%20Information%20Packet.pdf"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-south-ogden",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "City FAQ: structural calculations must be stamped by an engineer; architectural plans by architect or engineer (applies to plans submitted for permit). Shed-specific trigger: unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://www.southogdencity.gov/departments/building_&_inspections/faqs.php"
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-washington-terrace",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://washingtonterrace.gov/building",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-weber-county-unincorporated",
  "construction": {
   "trusses": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.trusses): the IRC allows site-built rafters from the R802.4 span tables and does not require engineered trusses; truss drawings are submitted to the building official if trusses are used. Local handout or amendment on trusses: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
    "unverified": true,
    "baseline": true
   },
   "engineered_plans": {
    "text": "unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans. State baseline: no statewide stamp rule for sheds (R106.1; Utah Code 58-3a-304(1)(b)); each city sets its own.",
    "src": "https://www.webercountyutah.gov/inspection/",
    "unverified": true
   },
   "slab": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.slab): IRC R403.1.4.1 exempts a free-standing light-frame accessory building of 600 sq ft or less with eave height 10 ft or less from frost-depth footings, so a monolithic thickened-edge slab is allowed by the model code; slab at least 3-1/2 in (R506.1). Larger or taller buildings need footings below frost depth. Local amendment or handout on slab type: unverified – confirm with the building dept.",
    "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
    "unverified": true,
    "baseline": true
   },
   "rebar": {
    "text": "State baseline (DD_CONSTRUCTION_BASELINE.rebar): where Seismic Design Category is D0-D2, a monolithic slab needs one No. 4 bar top and bottom (or one No. 5 / two No. 4 in the middle third) in the turned-down footing (R403.1.3.3); anchor bolts 1/2 in at 6 ft o.c. max, 7 in embed, two per plate section (R403.1.6; Utah allows two bolts at least 4 in from each end when spacing is 32 in or less). Local handout specifics: unverified – confirm with the building dept.",
    "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
    "unverified": true,
    "baseline": true
   }
  }
 },
 {
  "key": "ut-weber-west-haven",
  "construction": {
   "trusses": {
    "text": "West Haven's Shed & Detached Garage Guide asks for framing materials, roof framing details and anchoring methods on the plans; it does not say trusses are required or banned. Truss rule: unverified – confirm with the building dept.",
    "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf",
    "unverified": true
   },
   "engineered_plans": {
    "text": "West Haven's guide: plans must include 'Engineering, if required by code'; a permit is required over 200 sq ft. The size/height trigger for engineering is unverified – confirm with the building dept. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
    "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf",
    "unverified": true
   },
   "slab": {
    "text": "The guide requires footings and foundations to be shown with size, depth and width; it does not say whether a monolithic slab is accepted. Slab type: unverified – confirm with the building dept. State baseline: IRC R403.1.4.1 exemption for a free-standing light-frame accessory building of 600 sq ft or less, eave 10 ft or less.",
    "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf",
    "unverified": true
   },
   "rebar": {
    "text": "The guide requires the plans to show steel placement and spacing and hold-down strap locations; no bar sizes given. Specifics: unverified – confirm with the building dept.",
    "src": "https://cms3.revize.com/revize/cityofwesthaven/Documents/Departments/Community%20Development/Building%20Department/Accessory%20Building.pdf",
    "unverified": true
   }
  }
 }
];
for (const p of DD_PATCHES) { const j = DD_JURISDICTIONS.find((x) => x.key === p.key); if (j) Object.assign(j, p); else DD_JURISDICTIONS.push(p); }
/* Utah statewide construction baseline (trusses, engineered plans, slab, rebar); per-entry construction blocks marked baseline:true point here. */
export const DD_CONSTRUCTION_BASELINE = {
 "note": "Utah statewide baseline for the construction block. Cities with no local handout/amendment on file point to this and are marked unverified for local rules.",
 "adopted": {
  "text": "Utah adopts the 2021 IRC for 1- and 2-family dwellings and their accessory structures (sheds, detached garages) under Utah Code 15A-2-103, with statewide amendments in 15A-3-202 to 15A-3-205. Cities and counties may adopt local amendments; each city is marked below.",
  "src": "https://le.utah.gov/xcode/Title15A/Chapter2/C15A-2-S103_2026050620260701.html"
 },
 "trusses": {
  "text": "IRC 2021 R802 (no Utah amendment to Chapter 8 found in 15A-3-203 to 15A-3-205): site-built rafters and ceiling joists sized from the R802.4 / R802.5 span tables are allowed; the IRC does not require engineered trusses. If trusses are used, the truss design drawings must be given to the building official and approved before installation (R802.10.1). A registered design professional must prepare/seal the truss drawings only where the state's statutes require it (R802.10.2 with R106.1). The prescriptive truss rules apply to buildings up to 36 ft wide and 60 ft long with roof slope 3:12 to 12:12 (R802.10.2.1).",
  "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction"
 },
 "engineered_plans": {
  "text": "The IRC sets no floor-area trigger for sealed plans. R106.1 says construction documents are prepared by a registered design professional where required by the state's statutes. Utah Code 58-3a-304(1)(b) exempts a person preparing plans for one- or two-family dwellings from architect licensing. We found no statewide stamp requirement for sheds, so the trigger is set by each city or county. R105.2 item 1 (no permit for a one-story detached accessory structure of 200 sq ft or less) is unchanged in Utah. ShedPro policy: over 200 sq ft needs engineer-stamped plans.",
  "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-1-scope-and-administration"
 },
 "slab": {
  "text": "IRC 2021 R403.1.4.1 (not amended by Utah): frost protection is not required for a free-standing accessory structure of 600 sq ft or less, light-frame construction, eave height 10 ft or less. A second exception covers 400 sq ft or less, not light-frame, eave 10 ft or less. So a monolithic (thickened-edge) slab is allowed by the model code for such a shed unless the city or county amends it; larger or taller buildings need footings below the local frost depth (minimum 12 in below grade, R403.1.4). Slab thickness: at least 3-1/2 in (R506.1). Vapor retarder (R506.2.3): 6-mil in Utah (Utah changed 10-mil to 6-mil and dropped the ASTM E1745 wording), but not required for garages, utility buildings and other unheated accessory structures. Concrete strength (Table R402.2): 2,500 psi for interior slabs; garage floor slabs 3,000 psi (moderate weathering) or 3,500 psi (severe).",
  "src": "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations"
 },
 "rebar": {
  "text": "IRC 2021 R403.1.3 applies only in Seismic Design Categories D0, D1 and D2 (most Wasatch Front sites; confirm the site category): a slab cast monolithically with a turned-down footing needs one No. 4 bar top and bottom, or one No. 5 or two No. 4 bars in the middle third of the footing depth (R403.1.3.3). The IRC does not require reinforcement in the slab itself (R506). Anchor bolts (R403.1.6): 1/2 in diameter, 6 ft on center maximum, embedded at least 7 in, at least two per plate section. Utah amendment (15A-3-202): where bolt spacing is 32 in or less, two bolts per plate section placed at least 4 in from each end.",
  "src": "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html"
 },
 "sources": [
  "https://le.utah.gov/xcode/Title15A/Chapter2/C15A-2-S103_2026050620260701.html",
  "https://le.utah.gov/xcode/Title15A/Chapter3/C15A-3-S202_2026050620260701.html",
  "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-4-foundations",
  "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-5-floors",
  "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-8-roof-ceiling-construction",
  "https://codes-conv.iccsafe.org/content/IRC2021V3.0/chapter-1-scope-and-administration",
  "https://le.utah.gov/xcode/Title58/Chapter3a/C58-3a-S304_2026050620260701.html"
 ]
};
/* END RESEARCH PATCHES */

/* ZIP -> city for the leads' ZIPs, so a blank or misspelled city still
   lands. ZIPs cross city lines, so a ZIP match is always reported as a guess. */
export const DD_ZIPS = {
  "84321": "Logan", "84065": "Riverton", "84092": "Sandy", "84070": "Sandy", "84095": "South Jordan", "84009": "South Jordan",
  "84010": "Bountiful", "84037": "Kaysville", "84003": "Highland", "84404": "Ogden", "84414": "Ogden", "84337": "Tremonton",
  "84015": "West Point", "84335": "Smithfield", "84115": "Salt Lake City", "84104": "Salt Lake City",
};
