import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { leads, tasks } from "./activity";
import { vehicles } from "./inventory";
import credits from "./photoCredits.json";

describe("demo inventory", () => {
  it("has a distinct credited photo and a local JPEG thumbnail for every car", () => {
    const sources = vehicles.map(({ id }) => credits[id].source);
    expect(new Set(sources).size).toBe(vehicles.length);
    for (const { id } of vehicles) {
      expect(credits[id].author).toBeTruthy();
      expect(credits[id].license).toBeTruthy();
      for (const folder of ["cars", "cars/thumbs"]) {
        const file = new URL(`../../public/demo/${folder}/${id}.jpg`, import.meta.url);
        expect(readFileSync(file).readUInt16BE(0)).toBe(0xffd8);
      }
    }
  });

  it("links each task to the same car as the buyer's enquiry", () => {
    for (const task of tasks) {
      const lead = leads.find(({ person }) => task.title.includes(person));
      expect(lead?.car).toBe(task.car);
      expect(lead?.status === "Appointment").toBe(Boolean(task.appointment));
    }
  });
});
