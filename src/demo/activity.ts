import { vehicleById } from "./inventory";

// Fictional buyers. No real contact details or account identifiers are needed.
const enquiries = {
  thandi: { person: "Thandi Ndlovu", car: vehicleById("cross"), status: "New enquiry", source: "Website", time: "12 min ago" },
  liam: { person: "Liam Moyo", car: vehicleById("polo"), status: "Follow up", source: "WhatsApp", time: "Today, 09:15" },
  sihle: { person: "Sihle Khumalo", car: vehicleById("ecosport"), status: "Appointment", source: "Phone", time: "Yesterday" },
  amara: { person: "Amara Mwale", car: vehicleById("swift"), status: "Follow up", source: "Walk-in", time: "Yesterday" },
  kabelo: { person: "Kabelo Dube", car: vehicleById("hilux"), status: "Appointment", source: "Website", time: "Yesterday" },
  zoe: { person: "Zoe Jacobs", car: vehicleById("fronx"), status: "Appointment", source: "Instagram", time: "Yesterday" },
  ayanda: { person: "Ayanda Maseko", car: vehicleById("ranger"), status: "Follow up", source: "Facebook", time: "2 days ago" },
  sam: { person: "Sam Daniels", car: vehicleById("tiguan"), status: "Appointment", source: "WhatsApp", time: "2 days ago" },
};
export const leads = Object.values(enquiries);

export function initials(name: string) {
  return name.split(" ").map(part => part[0]).join("");
}

export const tasks = [
  { title: "Follow up with Liam Moyo", lead: enquiries.liam, detail: "Confirm a viewing time", time: "09:45" },
  { title: "Reply to Thandi Ndlovu", lead: enquiries.thandi, detail: "Send the service history and photos", time: "10:00" },
  { title: "Test drive with Kabelo Dube", lead: enquiries.kabelo, detail: "Check the trade-in valuation", time: "10:30", appointment: true },
  { title: "Viewing with Zoe Jacobs", lead: enquiries.zoe, detail: "Prepare the spare key and logbook", time: "11:30", appointment: true },
  { title: "Workshop walk-through with Sihle Khumalo", lead: enquiries.sihle, detail: "Review the inspection report", time: "13:00", appointment: true },
  { title: "Test drive with Sam Daniels", lead: enquiries.sam, detail: "Meet at the showroom entrance", time: "15:30", appointment: true },
];
