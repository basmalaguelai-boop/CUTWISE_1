// Demo workshop: a student robotics team sharing one stock rack.
// Sizes are millimetres, prices are per bar.

export const DEMO_STOCK = [
  { material: "Aluminium 6061 · 25×25", length: 6000, quantity: 20, price_per_unit: 42, location: "Rack A" },
  { material: "Aluminium 6061 · 20×20", length: 6000, quantity: 12, price_per_unit: 31, location: "Rack A" },
  { material: "Aluminium 6061 · 20×20", length: 4000, quantity: 8, price_per_unit: 22, location: "Rack A" },
  { material: "Steel S235 · 30×30", length: 6000, quantity: 10, price_per_unit: 55, location: "Rack B" },
  { material: "Steel S235 · 30×30", length: 4000, quantity: 6, price_per_unit: 38, location: "Rack B" },
  { material: "Stainless 304 · 20×20", length: 6000, quantity: 6, price_per_unit: 88, location: "Rack C" },
];

export const DEMO_REMNANTS = [
  { material: "Aluminium 6061 · 25×25", length: 1240, location: "Rack A · shelf 3", note: "Left over from the pit cart" },
  { material: "Aluminium 6061 · 25×25", length: 860, location: "Rack A · shelf 3", note: "" },
  { material: "Aluminium 6061 · 20×20", length: 1480, location: "Rack A · shelf 4", note: "" },
  { material: "Aluminium 6061 · 20×20", length: 640, location: "Rack A · shelf 4", note: "" },
  { material: "Steel S235 · 30×30", length: 620, location: "Rack B", note: "" },
];

const AL25 = "Aluminium 6061 · 25×25";
const AL20 = "Aluminium 6061 · 20×20";
const ST30 = "Steel S235 · 30×30";
const SS20 = "Stainless 304 · 20×20";

export const DEMO_ORDERS = [
  { name: "FRC drivetrain rails", reference: "JOB-2418", material: AL25, cuts: [{ length: 1480, quantity: 2, label: "Rail" }, { length: 980, quantity: 2, label: "Cross" }, { length: 610, quantity: 2, label: "Spacer" }] },
  { name: "Gantry uprights", reference: "JOB-2419", material: AL25, cuts: [{ length: 1240, quantity: 2, label: "Upright" }, { length: 760, quantity: 2, label: "Gusset" }] },
  { name: "Test stand frame", reference: "JOB-2420", material: AL20, cuts: [{ length: 1100, quantity: 2, label: "Beam" }, { length: 850, quantity: 4, label: "Leg" }, { length: 420, quantity: 4, label: "Stretcher" }] },
  { name: "Robot arm links", reference: "JOB-2421", material: AL20, cuts: [{ length: 640, quantity: 6, label: "Link" }, { length: 310, quantity: 6, label: "Pin boss" }] },
  { name: "Battery tray", reference: "JOB-2422", material: AL20, cuts: [{ length: 720, quantity: 2, label: "Rail" }, { length: 480, quantity: 4, label: "Cross" }] },
  { name: "Climber hooks", reference: "JOB-2423", material: ST30, cuts: [{ length: 540, quantity: 4, label: "Hook" }, { length: 260, quantity: 8, label: "Tab" }] },
  { name: "Bumper frame", reference: "JOB-2424", material: AL25, cuts: [{ length: 1320, quantity: 2, label: "Front" }, { length: 1180, quantity: 2, label: "Side" }] },
  { name: "Shooter hood", reference: "JOB-2425", material: AL20, cuts: [{ length: 980, quantity: 2, label: "Side" }, { length: 560, quantity: 3, label: "Rib" }] },
  { name: "Intake side plates", reference: "JOB-2426", material: AL25, cuts: [{ length: 860, quantity: 4, label: "Plate rail" }] },
  { name: "Electronics panel", reference: "JOB-2427", material: AL20, cuts: [{ length: 1200, quantity: 1, label: "Top" }, { length: 900, quantity: 2, label: "Side" }, { length: 380, quantity: 4, label: "Tab" }] },
  { name: "Pit cart frame", reference: "JOB-2428", material: ST30, cuts: [{ length: 1850, quantity: 2, label: "Post" }, { length: 1450, quantity: 2, label: "Beam" }, { length: 700, quantity: 4, label: "Brace" }] },
  { name: "Practice field gate", reference: "JOB-2429", material: ST30, cuts: [{ length: 2100, quantity: 2, label: "Post" }, { length: 1650, quantity: 2, label: "Rail" }] },
  { name: "Workbench legs", reference: "JOB-2430", material: ST30, cuts: [{ length: 880, quantity: 8, label: "Leg" }] },
  { name: "Workbench rails", reference: "JOB-2431", material: ST30, cuts: [{ length: 2400, quantity: 2, label: "Rail" }, { length: 1200, quantity: 4, label: "Cross" }] },
  { name: "Router sled", reference: "JOB-2432", material: AL25, cuts: [{ length: 1600, quantity: 2, label: "Rail" }, { length: 1400, quantity: 2, label: "Beam" }] },
  { name: "Shelf uprights", reference: "JOB-2433", material: AL20, cuts: [{ length: 1800, quantity: 4, label: "Upright" }] },
  { name: "Shelf beams", reference: "JOB-2434", material: AL20, cuts: [{ length: 1150, quantity: 6, label: "Beam" }] },
  { name: "Drill press stand", reference: "JOB-2435", material: ST30, cuts: [{ length: 960, quantity: 4, label: "Leg" }, { length: 640, quantity: 4, label: "Brace" }] },
  { name: "Welding cart", reference: "JOB-2436", material: ST30, cuts: [{ length: 820, quantity: 2, label: "Post" }, { length: 620, quantity: 2, label: "Rail" }, { length: 480, quantity: 2, label: "Shelf" }] },
  { name: "Tool wall rails", reference: "JOB-2437", material: AL20, cuts: [{ length: 1500, quantity: 3, label: "Rail" }, { length: 750, quantity: 3, label: "Hook bar" }] },
  { name: "Drone arms", reference: "JOB-2438", material: AL20, cuts: [{ length: 420, quantity: 8, label: "Arm" }, { length: 240, quantity: 8, label: "Motor plate" }] },
  { name: "Drone landing gear", reference: "JOB-2439", material: AL20, cuts: [{ length: 330, quantity: 4, label: "Leg" }, { length: 180, quantity: 4, label: "Skid" }] },
  { name: "Camera rig", reference: "JOB-2440", material: AL25, cuts: [{ length: 740, quantity: 2, label: "Upright" }, { length: 520, quantity: 2, label: "Arm" }, { length: 300, quantity: 4, label: "Clamp bar" }] },
  { name: "Sensor mast", reference: "JOB-2441", material: SS20, cuts: [{ length: 1450, quantity: 2, label: "Mast" }, { length: 900, quantity: 2, label: "Brace" }] },
  { name: "Guard rails", reference: "JOB-2442", material: SS20, cuts: [{ length: 1150, quantity: 4, label: "Rail" }, { length: 640, quantity: 4, label: "Post" }] },
  { name: "Conveyor guides", reference: "JOB-2443", material: SS20, cuts: [{ length: 1600, quantity: 2, label: "Guide" }, { length: 980, quantity: 2, label: "Rail" }, { length: 460, quantity: 2, label: "Bracket" }] },
  { name: "Turntable frame", reference: "JOB-2444", material: ST30, cuts: [{ length: 1280, quantity: 2, label: "Beam" }, { length: 1080, quantity: 2, label: "Cross" }, { length: 540, quantity: 2, label: "Brace" }] },
  { name: "Motor mounts", reference: "JOB-2445", material: AL25, cuts: [{ length: 380, quantity: 8, label: "Mount" }, { length: 260, quantity: 8, label: "Tab" }] },
  { name: "Clamp bars", reference: "JOB-2446", material: AL20, cuts: [{ length: 620, quantity: 4, label: "Bar" }, { length: 340, quantity: 6, label: "Jaw" }] },
  { name: "Storage dividers", reference: "JOB-2447", material: AL20, cuts: [{ length: 940, quantity: 4, label: "Divider" }, { length: 470, quantity: 4, label: "Shelf pin" }] },
];