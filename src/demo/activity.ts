import { vehicleById } from "./inventory";

// Fictional buyers. No real contact details or account identifiers are needed.
export const leads = [
  { person: "Thandi Ndlovu", car: vehicleById("cross"), status: "New enquiry", source: "Website", time: "12 min ago" },
  { person: "Liam Moyo", car: vehicleById("polo"), status: "Follow up", source: "WhatsApp", time: "Today, 09:15" },
  { person: "Sihle Khumalo", car: vehicleById("ecosport"), status: "Appointment", source: "Phone", time: "Yesterday" },
  { person: "Amara Mwale", car: vehicleById("swift"), status: "Follow up", source: "Walk-in", time: "Yesterday" },
  { person: "Kabelo Dube", car: vehicleById("hilux"), status: "Appointment", source: "Website", time: "Yesterday" },
  { person: "Zoe Jacobs", car: vehicleById("fronx"), status: "Appointment", source: "Instagram", time: "Yesterday" },
  { person: "Ayanda Maseko", car: vehicleById("ranger"), status: "Follow up", source: "Facebook", time: "2 days ago" },
  { person: "Sam Daniels", car: vehicleById("tiguan"), status: "Appointment", source: "WhatsApp", time: "2 days ago" },
];

export function initials(name: string) {
  return name.split(" ").map(part => part[0]).join("");
}

export const tasks = [
  { title: "Follow up with Liam Moyo", car: vehicleById("polo"), detail: "Confirm a viewing time", time: "09:45" },
  { title: "Reply to Thandi Ndlovu", car: vehicleById("cross"), detail: "Send the service history and photos", time: "10:00" },
  { title: "Test drive with Kabelo Dube", car: vehicleById("hilux"), detail: "Check the trade-in valuation", time: "10:30", appointment: true },
  { title: "Viewing with Zoe Jacobs", car: vehicleById("fronx"), detail: "Prepare the spare key and logbook", time: "11:30", appointment: true },
  { title: "Workshop walk-through with Sihle Khumalo", car: vehicleById("ecosport"), detail: "Review the inspection report", time: "13:00", appointment: true },
  { title: "Test drive with Sam Daniels", car: vehicleById("tiguan"), detail: "Meet at the showroom entrance", time: "15:30", appointment: true },
];
