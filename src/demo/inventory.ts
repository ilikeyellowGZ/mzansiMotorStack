import type credits from "./photoCredits.json";

export const stockStatuses = ["Available", "In preparation", "Reserved"] as const;
type StockStatus = typeof stockStatuses[number];

export type Vehicle = {
  id: keyof typeof credits;
  name: string;
  year: number;
  variant: string;
  colour: string;
  fuel: "Petrol" | "Diesel" | "Hybrid";
  gearbox: "Manual" | "Automatic";
  km: number;
  price: number;
  status: StockStatus;
  daysInStock: number;
};

// Model photos are illustrative. All transaction and odometer data is local to the demo.
export const vehicles = [
  { id: "polo", name: "Volkswagen Polo", year: 2021, variant: "1.0 TSI Comfortline", colour: "Red", fuel: "Petrol", gearbox: "Manual", km: 62430, price: 239900, status: "Available", daysInStock: 0 },
  { id: "cross", name: "Toyota Corolla Cross", year: 2022, variant: "1.8 XS CVT", colour: "Silver", fuel: "Petrol", gearbox: "Automatic", km: 48160, price: 319900, status: "Available", daysInStock: 1 },
  { id: "ecosport", name: "Ford EcoSport", year: 2020, variant: "1.0 EcoBoost Trend", colour: "Grey", fuel: "Petrol", gearbox: "Manual", km: 89620, price: 184900, status: "In preparation", daysInStock: 2 },
  { id: "swift", name: "Suzuki Swift", year: 2022, variant: "1.2 GL", colour: "Blue", fuel: "Petrol", gearbox: "Manual", km: 39780, price: 169900, status: "Reserved", daysInStock: 3 },
  { id: "hilux", name: "Toyota Hilux", year: 2021, variant: "2.4 GD-6 4x4 Double Cab", colour: "Grey", fuel: "Diesel", gearbox: "Manual", km: 102650, price: 459900, status: "Available", daysInStock: 4 },
  { id: "ranger", name: "Ford Ranger", year: 2023, variant: "2.0 Bi-Turbo Wildtrak 4x4", colour: "Orange", fuel: "Diesel", gearbox: "Automatic", km: 56200, price: 659900, status: "Available", daysInStock: 5 },
  { id: "bmw", name: "BMW 330i", year: 2019, variant: "2.0 M Sport", colour: "Blue", fuel: "Petrol", gearbox: "Automatic", km: 91740, price: 419900, status: "In preparation", daysInStock: 6 },
  { id: "fronx", name: "Suzuki Fronx", year: 2024, variant: "1.5 GLX", colour: "Red", fuel: "Petrol", gearbox: "Automatic", km: 24830, price: 289900, status: "Available", daysInStock: 8 },
  { id: "tiguan", name: "Volkswagen Tiguan", year: 2022, variant: "1.4 TSI Life DSG", colour: "Grey", fuel: "Petrol", gearbox: "Automatic", km: 53690, price: 429900, status: "Available", daysInStock: 9 },
  { id: "cx5", name: "Mazda CX-5", year: 2019, variant: "2.2 DE Akera AWD", colour: "Red", fuel: "Diesel", gearbox: "Automatic", km: 116300, price: 299900, status: "Available", daysInStock: 10 },
  { id: "fortuner", name: "Toyota Fortuner", year: 2021, variant: "2.4 GD-6 Raised Body", colour: "White", fuel: "Diesel", gearbox: "Automatic", km: 97500, price: 439900, status: "Reserved", daysInStock: 12 },
  { id: "picanto", name: "Kia Picanto", year: 2018, variant: "1.2 Smart", colour: "Blue", fuel: "Petrol", gearbox: "Automatic", km: 81120, price: 149900, status: "Available", daysInStock: 13 },
  { id: "a3", name: "Audi A3 Sedan", year: 2022, variant: "35 TFSI S tronic", colour: "Silver", fuel: "Petrol", gearbox: "Automatic", km: 48450, price: 399900, status: "Available", daysInStock: 15 },
  { id: "jimny", name: "Suzuki Jimny", year: 2020, variant: "1.5 GLX 4x4", colour: "Grey", fuel: "Petrol", gearbox: "Manual", km: 58210, price: 299900, status: "Available", daysInStock: 16 },
  { id: "tucson", name: "Hyundai Tucson", year: 2022, variant: "2.0 Premium", colour: "White", fuel: "Petrol", gearbox: "Automatic", km: 63470, price: 369900, status: "Available", daysInStock: 17 },
  { id: "qashqai", name: "Nissan Qashqai", year: 2019, variant: "1.2T Acenta CVT", colour: "Grey", fuel: "Petrol", gearbox: "Automatic", km: 93860, price: 219900, status: "In preparation", daysInStock: 18 },
  { id: "gti", name: "Volkswagen Golf GTI", year: 2018, variant: "2.0 TSI DSG", colour: "Red", fuel: "Petrol", gearbox: "Automatic", km: 106130, price: 349900, status: "Available", daysInStock: 19 },
  { id: "dmax", name: "Isuzu D-Max", year: 2022, variant: "3.0 Ddi LSE 4x4 Double Cab", colour: "Silver", fuel: "Diesel", gearbox: "Automatic", km: 82430, price: 529900, status: "Available", daysInStock: 21 },
  { id: "jazz", name: "Honda Jazz", year: 2018, variant: "1.2 Comfort CVT", colour: "Blue", fuel: "Petrol", gearbox: "Automatic", km: 86500, price: 169900, status: "Available", daysInStock: 23 },
  { id: "mercedes", name: "Mercedes-Benz C200", year: 2017, variant: "2.0 Avantgarde", colour: "White", fuel: "Petrol", gearbox: "Automatic", km: 118200, price: 269900, status: "Available", daysInStock: 24 },
  { id: "rav4", name: "Toyota RAV4", year: 2022, variant: "2.5 GX-R Hybrid AWD", colour: "Red", fuel: "Hybrid", gearbox: "Automatic", km: 64890, price: 489900, status: "Available", daysInStock: 26 },
  { id: "i20", name: "Hyundai i20", year: 2018, variant: "1.2 Motion", colour: "White", fuel: "Petrol", gearbox: "Manual", km: 109800, price: 144900, status: "In preparation", daysInStock: 28 },
  { id: "vitara", name: "Suzuki Vitara", year: 2019, variant: "1.6 GL+", colour: "White", fuel: "Petrol", gearbox: "Manual", km: 92450, price: 199900, status: "Available", daysInStock: 32 },
  { id: "sportage", name: "Kia Sportage", year: 2023, variant: "1.6 T-GDi GT-Line", colour: "White", fuel: "Petrol", gearbox: "Automatic", km: 41280, price: 489900, status: "Available", daysInStock: 36 },
] as const satisfies readonly Vehicle[];

export function vehicleById(id: typeof vehicles[number]["id"]) {
  return vehicles.find(vehicle => vehicle.id === id)!;
}

export function stockCount(status: StockStatus) {
  return vehicles.filter(vehicle => vehicle.status === status).length;
}

export function stockDate(days: number) {
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
}

const number = new Intl.NumberFormat("en-ZA");
export const askingPrice = (vehicle: Vehicle) => "R " + number.format(vehicle.price);
export const mileage = (vehicle: Vehicle) => number.format(vehicle.km) + " km";
