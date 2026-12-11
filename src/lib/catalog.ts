// Static catalog used by the seed script AND by "Start a Pool". Money in cents.
import { CAMPUS_TAX_BP } from "./pricing";

export const PICKUP_SPOTS = [
  { name: "Main Library Steps", emoji: "📚", hint: "Grand stone steps, east side by the lion statues" },
  { name: "Founders Hall Lobby", emoji: "🏛️", hint: "Front lobby, right beside the security desk" },
  { name: "Student Center Plaza", emoji: "⛲", hint: "Fountain plaza just outside the main doors" },
  { name: "West Dorm Gate", emoji: "🚪", hint: "Iron gate entrance — look for the DropPool flag" },
] as const;

export type PickupSpotName = (typeof PICKUP_SPOTS)[number]["name"];

export interface CatalogItem {
  name: string;
  description: string;
  priceCents: number;
  spice: number;
  tags: string[];
}

interface BaseFees {
  soloDeliveryFee: number;
  soloServiceRateBp: number;
  soloSmallOrderFee: number;
  smallOrderThreshold: number;
  groupDeliveryFee: number;
  pooledServiceRateBp: number;
}

export interface CatalogRestaurant {
  key: string;
  restaurant: string;
  cuisine: string;
  emoji: string;
  accent: string;
  blurb: string;
  fees: BaseFees & { taxRateBp: number; feesTaxable: boolean };
  menu: CatalogItem[];
}

export const CUISINES = [
  "Chinese", "Halal", "Pizza", "Thai", "Healthy", "Mexican", "Korean",
  "Indian", "Japanese", "Burgers", "Vietnamese", "Mediterranean",
] as const;

type RawRestaurant = Omit<CatalogRestaurant, "fees"> & { fees: BaseFees };

const RAW_CATALOG: RawRestaurant[] = [
  {
    key: "xian",
    restaurant: "Xi'an Famous Foods",
    cuisine: "Chinese",
    emoji: "🍜",
    accent: "#ff5c39",
    blurb: "Hand-ripped noodles, cumin lamb and the spicy-tingly kick Flushing is famous for.",
    fees: { soloDeliveryFee: 399, soloServiceRateBp: 1500, soloSmallOrderFee: 250, smallOrderThreshold: 1800, groupDeliveryFee: 449, pooledServiceRateBp: 300 },
    menu: [
      { name: "Spicy Cumin Lamb Hand-Ripped Noodles", description: "Wide chewy noodles, cumin lamb, chili oil, scallions", priceCents: 1350, spice: 3, tags: ["noodles", "lamb", "spicy", "chinese"] },
      { name: "Spicy & Tingly Beef Noodles", description: "Sichuan peppercorn beef over hand-pulled noodles", priceCents: 1325, spice: 3, tags: ["noodles", "beef", "spicy", "chinese"] },
      { name: "Liang Pi Cold-Skin Noodles", description: "Chilled wheat-gluten noodles, cucumber, chili vinaigrette", priceCents: 1050, spice: 2, tags: ["noodles", "vegetarian", "cold", "spicy", "chinese"] },
      { name: "Cumin Lamb Burger", description: "Toasted flatbread stuffed with cumin-crusted lamb", priceCents: 750, spice: 2, tags: ["burger", "lamb", "sandwich", "chinese"] },
      { name: "Stewed Pork Burger", description: "Braised pork belly in a crispy flatbread pocket", priceCents: 650, spice: 0, tags: ["burger", "pork", "sandwich", "chinese"] },
      { name: "Smashed Cucumber Salad", description: "Garlic, black vinegar and chili crisp", priceCents: 650, spice: 1, tags: ["salad", "vegan", "vegetarian", "cold", "chinese"] },
    ],
  },
  {
    key: "halal",
    restaurant: "The Halal Guys",
    cuisine: "Halal",
    emoji: "🥙",
    accent: "#ffb547",
    blurb: "The legendary platter with white sauce, hot sauce and a mountain of rice.",
    fees: { soloDeliveryFee: 349, soloServiceRateBp: 1500, soloSmallOrderFee: 200, smallOrderThreshold: 1600, groupDeliveryFee: 399, pooledServiceRateBp: 300 },
    menu: [
      { name: "Chicken Over Rice Platter", description: "Marinated chicken, yellow rice, lettuce, white sauce", priceCents: 1095, spice: 1, tags: ["chicken", "rice", "platter", "halal"] },
      { name: "Combo Over Rice Platter", description: "Half chicken, half gyro, rice, salad, sauces", priceCents: 1195, spice: 1, tags: ["chicken", "gyro", "rice", "platter", "halal"] },
      { name: "Gyro Over Rice Platter", description: "Seasoned lamb-beef gyro, yellow rice, salad", priceCents: 1095, spice: 1, tags: ["gyro", "lamb", "rice", "platter", "halal"] },
      { name: "Falafel Over Rice Platter", description: "Crispy chickpea falafel, rice, salad, white sauce", priceCents: 995, spice: 1, tags: ["falafel", "vegetarian", "vegan", "rice", "platter", "halal"] },
      { name: "Chicken Pita Sandwich", description: "Warm pita, chicken, lettuce, tomato, sauces", priceCents: 895, spice: 1, tags: ["chicken", "sandwich", "halal"] },
      { name: "Baklava", description: "Flaky pistachio and honey pastry", priceCents: 450, spice: 0, tags: ["dessert", "sweet"] },
    ],
  },
  {
    key: "joes",
    restaurant: "Joe's Pizza",
    cuisine: "Pizza",
    emoji: "🍕",
    accent: "#ff4d6d",
    blurb: "The classic New York slice — thin, foldable, impossibly good at 1am.",
    fees: { soloDeliveryFee: 299, soloServiceRateBp: 1500, soloSmallOrderFee: 300, smallOrderThreshold: 1500, groupDeliveryFee: 349, pooledServiceRateBp: 300 },
    menu: [
      { name: "Classic Cheese Slice", description: "The iconic NYC slice, hot out of the oven", priceCents: 450, spice: 0, tags: ["pizza", "slice", "vegetarian", "cheese"] },
      { name: "Pepperoni Slice", description: "Crispy-edged pepperoni cups on a thin crust", priceCents: 525, spice: 1, tags: ["pizza", "slice", "pepperoni"] },
      { name: "Fresh Mozzarella Slice", description: "Fresh mozz, basil, tomato sauce", priceCents: 575, spice: 0, tags: ["pizza", "slice", "vegetarian"] },
      { name: "Sicilian Square", description: "Thick, crunchy-bottom square slice", priceCents: 575, spice: 0, tags: ["pizza", "slice", "vegetarian"] },
      { name: "Two-Slice Combo + Soda", description: "Any two slices plus a cold can", priceCents: 1100, spice: 0, tags: ["pizza", "slice", "combo"] },
      { name: "Garlic Knots (6)", description: "Buttery, garlicky, dunk-ready", priceCents: 595, spice: 0, tags: ["sides", "vegetarian", "garlic"] },
    ],
  },
  {
    key: "thai",
    restaurant: "Thai Villa",
    cuisine: "Thai",
    emoji: "🌶️",
    accent: "#2ee6a6",
    blurb: "Wok-fired noodles, bright curries and tom yum that clears your sinuses.",
    fees: { soloDeliveryFee: 449, soloServiceRateBp: 1500, soloSmallOrderFee: 250, smallOrderThreshold: 2000, groupDeliveryFee: 499, pooledServiceRateBp: 300 },
    menu: [
      { name: "Chicken Pad Thai", description: "Rice noodles, tamarind sauce, peanuts, lime", priceCents: 1495, spice: 1, tags: ["noodles", "chicken", "thai", "peanut"] },
      { name: "Spicy Drunken Noodles (Pad Kee Mao)", description: "Wide rice noodles, holy basil, bird's-eye chili", priceCents: 1595, spice: 3, tags: ["noodles", "spicy", "thai"] },
      { name: "Green Curry with Jasmine Rice", description: "Coconut green curry, Thai eggplant, basil", priceCents: 1650, spice: 2, tags: ["curry", "rice", "spicy", "thai"] },
      { name: "Tom Yum Soup", description: "Hot & sour lemongrass broth with shrimp", priceCents: 995, spice: 3, tags: ["soup", "spicy", "shrimp", "thai"] },
      { name: "Crispy Veggie Spring Rolls", description: "Four rolls with sweet chili dip", priceCents: 695, spice: 0, tags: ["appetizer", "vegetarian", "vegan", "thai"] },
      { name: "Mango Sticky Rice", description: "Sweet coconut sticky rice with ripe mango", priceCents: 795, spice: 0, tags: ["dessert", "sweet", "vegan", "thai"] },
    ],
  },
  {
    key: "sweetgreen",
    restaurant: "Sweetgreen",
    cuisine: "Healthy",
    emoji: "🥗",
    accent: "#8de35b",
    blurb: "Seasonal bowls and salads built from farm-sourced greens and grains.",
    fees: { soloDeliveryFee: 399, soloServiceRateBp: 1500, soloSmallOrderFee: 0, smallOrderThreshold: 1000, groupDeliveryFee: 449, pooledServiceRateBp: 300 },
    menu: [
      { name: "Harvest Bowl", description: "Wild rice, roasted chicken, sweet potato, apples, goat cheese", priceCents: 1495, spice: 0, tags: ["bowl", "chicken", "healthy", "salad"] },
      { name: "Kale Caesar", description: "Shredded kale, parmesan crisps, lemon Caesar", priceCents: 1295, spice: 0, tags: ["salad", "healthy", "vegetarian"] },
      { name: "Crispy Rice Bowl", description: "Spicy cucumber, crispy rice, sesame-ginger salmon", priceCents: 1595, spice: 2, tags: ["bowl", "spicy", "salmon", "healthy"] },
      { name: "Shroomami", description: "Warm mushrooms, miso sesame ginger, cabbage, rice", priceCents: 1395, spice: 0, tags: ["bowl", "vegan", "vegetarian", "healthy"] },
      { name: "Guacamole Greens", description: "Chopped greens, guac, tortilla chips, lime cilantro jalapeño", priceCents: 1325, spice: 1, tags: ["salad", "vegan", "vegetarian", "healthy"] },
    ],
  },
  {
    key: "tacos",
    restaurant: "Los Tacos No. 1",
    cuisine: "Mexican",
    emoji: "🌮",
    accent: "#ffd23f",
    blurb: "Handmade tortillas, adobada straight off the trompo.",
    fees: { soloDeliveryFee: 349, soloServiceRateBp: 1500, soloSmallOrderFee: 250, smallOrderThreshold: 1800, groupDeliveryFee: 399, pooledServiceRateBp: 300 },
    menu: [
      { name: "Adobada Taco", description: "Marinated pork, pineapple, cilantro", priceCents: 495, spice: 2, tags: ["taco", "pork", "spicy", "mexican"] },
      { name: "Carne Asada Taco", description: "Grilled steak, guacamole, salsa verde", priceCents: 550, spice: 1, tags: ["taco", "beef", "mexican"] },
      { name: "Nopal Taco", description: "Grilled cactus, melted cheese, salsa", priceCents: 495, spice: 1, tags: ["taco", "vegetarian", "mexican"] },
      { name: "Quesadilla", description: "Handmade tortilla, oaxaca cheese, your choice of meat", priceCents: 1050, spice: 1, tags: ["quesadilla", "cheese", "mexican"] },
    ],
  },
  {
    key: "bonchon",
    restaurant: "Bonchon Chicken",
    cuisine: "Korean",
    emoji: "🍗",
    accent: "#c084fc",
    blurb: "Double-fried Korean chicken lacquered in soy-garlic or hot sauce.",
    fees: { soloDeliveryFee: 399, soloServiceRateBp: 1500, soloSmallOrderFee: 200, smallOrderThreshold: 1800, groupDeliveryFee: 449, pooledServiceRateBp: 300 },
    menu: [
      { name: "Spicy Wings (8pc)", description: "Crispy double-fried wings, gochujang heat", priceCents: 1495, spice: 3, tags: ["chicken", "wings", "spicy", "korean"] },
      { name: "Soy Garlic Wings (8pc)", description: "Sweet-savory soy garlic glaze", priceCents: 1495, spice: 0, tags: ["chicken", "wings", "korean"] },
      { name: "Bibimbap Bowl", description: "Rice, seasoned veggies, fried egg, gochujang", priceCents: 1395, spice: 1, tags: ["bowl", "rice", "korean", "vegetarian"] },
      { name: "Kimchi Fried Rice", description: "Wok-tossed with bacon and a fried egg", priceCents: 1295, spice: 2, tags: ["rice", "spicy", "korean"] },
    ],
  },
  {
    key: "curryleaf",
    restaurant: "Curry Leaf Kitchen",
    cuisine: "Indian",
    emoji: "🍛",
    accent: "#f59e0b",
    blurb: "Slow-simmered curries, fresh naan and thalis built for sharing.",
    fees: { soloDeliveryFee: 399, soloServiceRateBp: 1500, soloSmallOrderFee: 250, smallOrderThreshold: 1800, groupDeliveryFee: 449, pooledServiceRateBp: 300 },
    menu: [
      { name: "Butter Chicken with Basmati", description: "Creamy tomato-fenugreek sauce, tandoori chicken, basmati rice", priceCents: 1595, spice: 1, tags: ["curry", "chicken", "rice", "indian"] },
      { name: "Chana Masala Thali", description: "Chickpea curry, dal, rice, raita, papad", priceCents: 1395, spice: 2, tags: ["curry", "vegetarian", "vegan", "rice", "indian", "thali"] },
      { name: "Lamb Vindaloo", description: "Goan-style fiery lamb curry with potatoes", priceCents: 1795, spice: 3, tags: ["curry", "lamb", "spicy", "indian"] },
      { name: "Paneer Tikka Wrap", description: "Charred paneer, mint chutney, pickled onions in roomali roti", priceCents: 1095, spice: 1, tags: ["wrap", "sandwich", "vegetarian", "paneer", "indian"] },
      { name: "Garlic Naan (2)", description: "Blistered in the tandoor, brushed with garlic butter", priceCents: 495, spice: 0, tags: ["sides", "bread", "vegetarian", "indian"] },
      { name: "Mango Lassi", description: "Thick yogurt drink with Alphonso mango", priceCents: 550, spice: 0, tags: ["drink", "sweet", "vegetarian"] },
    ],
  },
  {
    key: "sushi",
    restaurant: "Sushi Nakama",
    cuisine: "Japanese",
    emoji: "🍣",
    accent: "#38bdf8",
    blurb: "Hand-rolled maki, chirashi bowls and crispy katsu made to order.",
    fees: { soloDeliveryFee: 449, soloServiceRateBp: 1500, soloSmallOrderFee: 300, smallOrderThreshold: 2000, groupDeliveryFee: 499, pooledServiceRateBp: 300 },
    menu: [
      { name: "Salmon Avocado Roll (8pc)", description: "Fresh salmon, ripe avocado, sesame", priceCents: 1050, spice: 0, tags: ["sushi", "salmon", "roll", "japanese"] },
      { name: "Spicy Tuna Roll (8pc)", description: "Chopped tuna, sriracha mayo, cucumber crunch", priceCents: 1150, spice: 2, tags: ["sushi", "tuna", "spicy", "roll", "japanese"] },
      { name: "Chicken Katsu Curry Bowl", description: "Panko chicken cutlet, Japanese curry, short-grain rice", priceCents: 1495, spice: 1, tags: ["rice", "chicken", "curry", "bowl", "japanese"] },
      { name: "Veggie Chirashi Bowl", description: "Pickled veg, avocado, tamago, nori over sushi rice", priceCents: 1395, spice: 0, tags: ["bowl", "rice", "vegetarian", "japanese"] },
      { name: "Gyoza (6)", description: "Pan-fried pork dumplings with ponzu", priceCents: 795, spice: 0, tags: ["dumplings", "pork", "appetizer", "japanese"] },
      { name: "Miso Soup", description: "Dashi, silken tofu, wakame, scallion", priceCents: 350, spice: 0, tags: ["soup", "vegetarian", "japanese"] },
    ],
  },
  {
    key: "smash",
    restaurant: "Smash Shack",
    cuisine: "Burgers",
    emoji: "🍔",
    accent: "#ef4444",
    blurb: "Griddle-smashed burgers with crispy lacy edges and a toasted potato bun.",
    fees: { soloDeliveryFee: 349, soloServiceRateBp: 1500, soloSmallOrderFee: 250, smallOrderThreshold: 1600, groupDeliveryFee: 399, pooledServiceRateBp: 300 },
    menu: [
      { name: "Classic Smash Burger", description: "Two smashed patties, American cheese, pickles, house sauce", priceCents: 995, spice: 0, tags: ["burger", "beef", "cheese"] },
      { name: "Jalapeño Heat Burger", description: "Pepper jack, pickled jalapeños, chipotle mayo", priceCents: 1095, spice: 2, tags: ["burger", "beef", "spicy", "cheese"] },
      { name: "Crispy Chicken Sandwich", description: "Buttermilk-fried thigh, slaw, hot honey", priceCents: 1095, spice: 1, tags: ["sandwich", "chicken", "burger"] },
      { name: "Black Bean Veggie Burger", description: "Smoky black bean patty, avocado, lime crema", priceCents: 1050, spice: 1, tags: ["burger", "vegetarian"] },
      { name: "Shack Fries", description: "Skin-on fries with sea salt", priceCents: 450, spice: 0, tags: ["sides", "vegan", "vegetarian"] },
      { name: "Vanilla Shake", description: "Thick hand-spun vanilla bean shake", priceCents: 650, spice: 0, tags: ["dessert", "sweet", "drink", "vegetarian"] },
    ],
  },
  {
    key: "saigon",
    restaurant: "Saigon Corner",
    cuisine: "Vietnamese",
    emoji: "🍲",
    accent: "#22c55e",
    blurb: "Slow-simmered pho, crunchy banh mi and fresh summer rolls.",
    fees: { soloDeliveryFee: 399, soloServiceRateBp: 1500, soloSmallOrderFee: 200, smallOrderThreshold: 1700, groupDeliveryFee: 449, pooledServiceRateBp: 300 },
    menu: [
      { name: "Pho Tai (Rare Beef Pho)", description: "Star-anise beef broth, rice noodles, rare steak, herbs", priceCents: 1350, spice: 1, tags: ["noodles", "soup", "beef", "vietnamese"] },
      { name: "Chicken Pho", description: "Clean ginger-scented chicken broth, rice noodles", priceCents: 1250, spice: 0, tags: ["noodles", "soup", "chicken", "vietnamese"] },
      { name: "Lemongrass Pork Banh Mi", description: "Grilled pork, pickled daikon, cilantro, jalapeño", priceCents: 995, spice: 2, tags: ["sandwich", "pork", "spicy", "vietnamese"] },
      { name: "Tofu Vermicelli Bowl", description: "Lemongrass tofu, rice vermicelli, herbs, nuoc cham", priceCents: 1250, spice: 0, tags: ["noodles", "bowl", "vegetarian", "vegan", "vietnamese"] },
      { name: "Fresh Summer Rolls (2)", description: "Shrimp, herbs and vermicelli with peanut dip", priceCents: 695, spice: 0, tags: ["appetizer", "shrimp", "peanut", "vietnamese"] },
    ],
  },
  {
    key: "olivefig",
    restaurant: "Olive & Fig",
    cuisine: "Mediterranean",
    emoji: "🫒",
    accent: "#a3e635",
    blurb: "Warm pita, charred kebabs and bright mezze from the wood-fired oven.",
    fees: { soloDeliveryFee: 399, soloServiceRateBp: 1500, soloSmallOrderFee: 200, smallOrderThreshold: 1700, groupDeliveryFee: 449, pooledServiceRateBp: 300 },
    menu: [
      { name: "Chicken Shawarma Plate", description: "Spiced chicken, saffron rice, garlic sauce, pickles", priceCents: 1495, spice: 1, tags: ["chicken", "rice", "platter", "mediterranean"] },
      { name: "Lamb Kofta Pita", description: "Grilled lamb kofta, tahini, tomato, sumac onions", priceCents: 1195, spice: 1, tags: ["lamb", "sandwich", "pita", "mediterranean"] },
      { name: "Falafel Grain Bowl", description: "Crispy falafel, farro, cucumber, hummus, lemon", priceCents: 1295, spice: 0, tags: ["bowl", "falafel", "vegetarian", "vegan", "healthy", "mediterranean"] },
      { name: "Hummus & Warm Pita", description: "Silky hummus, olive oil, za'atar, warm pita", priceCents: 795, spice: 0, tags: ["appetizer", "vegetarian", "vegan", "mediterranean"] },
      { name: "Greek Salad", description: "Tomato, cucumber, olives, feta, oregano vinaigrette", priceCents: 1095, spice: 0, tags: ["salad", "vegetarian", "healthy", "mediterranean"] },
      { name: "Baklava Duo", description: "Pistachio and walnut baklava", priceCents: 495, spice: 0, tags: ["dessert", "sweet", "vegetarian"] },
    ],
  },
];

/** Every restaurant is taxed at the campus-area rate, and fees are taxable there. */
export const CATALOG: CatalogRestaurant[] = RAW_CATALOG.map((r) => ({
  ...r,
  fees: { ...r.fees, taxRateBp: CAMPUS_TAX_BP, feesTaxable: true },
}));

export function findCatalog(key: string): CatalogRestaurant | undefined {
  return CATALOG.find((c) => c.key === key || c.restaurant.toLowerCase() === key.toLowerCase());
}
