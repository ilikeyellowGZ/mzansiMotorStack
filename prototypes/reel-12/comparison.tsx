import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Car } from "./Car";
import "./comparison.css";

type Vehicle = {
  id: string;
  name: string;
  style: "Hatchback" | "SUV" | "Coupé";
  price?: number | null;
  km?: number | null;
  year?: number | null;
  history?: "Full" | "Partial" | "None" | null;
};

const fictionalVehicles: Vehicle[] = [
  { id: "vela", name: "Vela S", style: "Hatchback", price: 219900, km: 0, year: 2026, history: "None" },
  { id: "kora", name: "Kora X", style: "SUV", price: 348500, km: 32400, year: 2023, history: "Full" },
  { id: "luma", name: "Luma GT", style: "Coupé", price: 289000, year: 2024, history: "Partial" },
];

const number = new Intl.NumberFormat("en-ZA");
const rows = [
  ["price", "Cash price"],
  ["km", "Kilometres"],
  ["year", "Model year"],
  ["history", "Service history"],
] as const;

function value(car: Vehicle, field: (typeof rows)[number][0]) {
  const raw = car[field];
  if (raw == null) return <em>Unknown</em>;
  if (field === "price" && typeof raw === "number") return `R ${number.format(raw)}`;
  if (field === "km" && typeof raw === "number") return `${number.format(raw)} km`;
  return raw;
}

function Comparison({ vehicles }: { vehicles: Vehicle[] }) {
  const [selected, setSelected] = useState<Vehicle[]>([]);
  const [pending, setPending] = useState<Vehicle | null>(null);
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const full = selected.length === 2;

  useEffect(() => {
    if (pending) dialog.current?.showModal();
  }, [pending]);

  function choose(car: Vehicle) {
    if (selected.includes(car)) {
      setNotice(`${car.name} is already selected.`);
    } else if (full) {
      setPending(car);
    } else {
      setSelected([...selected, car]);
      setNotice("");
    }
  }

  function dismiss() {
    // The browser queues "close". Reset here so an immediate reopen isn't lost.
    setPending(null);
    dialog.current?.close();
  }

  function replace(previous: Vehicle) {
    if (!pending) return;
    setSelected(selected.map((car) => car === previous ? pending : car));
    setNotice(`${pending.name} replaced ${previous.name}.`);
    dismiss();
  }

  function clear(car?: Vehicle) {
    setSelected(car ? selected.filter((item) => item !== car) : []);
    setNotice("");
    cards.current.get(car?.id ?? vehicles[0].id)?.focus();
  }

  const guidance = full
    ? "Choose another vehicle to replace one."
    : selected.length ? "Choose one more vehicle." : "Choose two vehicles to see their details side by side.";

  return (
    <>
      <header>
        <strong>Mzansi Motor Stack</strong>
        <span>Fictional vehicles</span>
      </header>
      <main>
        <h1>Compare vehicles</h1>
        {!vehicles.length ? <p role="status">No vehicles to compare.</p> : (
          <>
            <div className="summary" role="status" aria-atomic="true">
              <span>{notice || guidance}</span>
              <strong>{selected.length} of 2 selected</strong>
            </div>
            <section aria-label="Fictional vehicles" className="choices">
              {vehicles.map((car) => {
                const active = selected.includes(car);
                const action = active ? "Selected" : full ? "Replace" : "Select";
                return (
                  <button key={car.id} className="choice" aria-pressed={active}
                    aria-haspopup={full && !active ? "dialog" : undefined}
                    ref={(element) => { if (element) cards.current.set(car.id, element); }}
                    onClick={() => choose(car)}>
                    <Car style={car.style} />
                    <span className="identity">
                      <strong>{car.name}</strong>
                      <span>{car.style}<span className="year">{value(car, "year")}</span></span>
                    </span>
                    <span className="action">
                      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                        <path d={active ? "M5 12l5 5 9-10" : full ? "M3 8h17l-4-4M21 16H4l4 4" : "M5 12h14M12 5v14"} />
                      </svg>
                      {action}
                    </span>
                  </button>
                );
              })}
            </section>
            {selected.length > 0 && (
              <table aria-label="Vehicle comparison">
                <thead>
                  <tr>
                    <td><button className="clear" onClick={() => clear()}>Clear all</button></td>
                    {selected.map((car) => (
                      <th scope="col" key={car.id}>
                        <span className="column">
                          {car.name}
                          <button onClick={() => clear(car)} aria-label={`Remove ${car.name}`}>Remove</button>
                        </span>
                      </th>
                    ))}
                    {!full && <th scope="col" className="vacant">Choose another</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([field, label]) => (
                    <tr key={field}>
                      <th scope="row">{label}</th>
                      {selected.map((car) => <td key={car.id}>{value(car, field)}</td>)}
                      {!full && <td className="vacant" />}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <dialog ref={dialog} aria-labelledby="replace-title" onCancel={dismiss}>
              <h2 id="replace-title">Add {pending?.name}</h2>
              <p>Which vehicle should it replace?</p>
              {selected.map((car) => (
                <button key={car.id} onClick={() => replace(car)}>Replace {car.name}</button>
              ))}
              <button className="cancel" onClick={dismiss}>Cancel</button>
            </dialog>
          </>
        )}
      </main>
      <footer>Local preview · All vehicles and specifications are fictional.</footer>
    </>
  );
}

const empty = new URLSearchParams(location.search).has("empty");
createRoot(document.getElementById("root")!).render(
  <Comparison vehicles={empty ? [] : fictionalVehicles} />
);
