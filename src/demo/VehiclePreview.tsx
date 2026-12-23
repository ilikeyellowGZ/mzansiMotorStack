import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Close, OpenInFull } from "../brand/CrmIcons";
import { askingPrice, mileage, stockDate, type Vehicle } from "./inventory";
import credits from "./photoCredits.json";

const licences: Record<string, string> = {
  "licenses/by-sa/4.0/": "CC BY-SA 4.0",
  "licenses/by-sa/3.0/de/": "CC BY-SA 3.0 (DE)",
  "licenses/by-sa/2.0/": "CC BY-SA 2.0",
  "licenses/by/2.0/": "CC BY 2.0",
  "publicdomain/zero/1.0/": "CC0 1.0",
};

function VehicleDialog({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const { author, source, license } = credits[vehicle.id];
  const added = stockDate(vehicle.daysInStock);
  return (
    <dialog className="vehicle-dialog" ref={node => node?.showModal()} onClose={event => {
      // A car can be opened inside the enquiry or record drawer.
      event.stopPropagation();
      onClose();
    }} aria-label={vehicle.name}>
      <form method="dialog">
        <div>
          <span className="panel-kicker">{vehicle.year} · {vehicle.status}</span>
          <h2>{vehicle.name}</h2>
        </div>
        <button type="submit" className="icon-button" aria-label="Close vehicle details"><Close size={22} /></button>
      </form>
      <img src={`/demo/cars/${vehicle.id}.jpg`} alt={`${vehicle.colour} ${vehicle.name}`} />
      <div className="vehicle-info">
        <div><b>{vehicle.variant}</b><strong>{askingPrice(vehicle)}</strong></div>
        <p>{mileage(vehicle)} · {vehicle.gearbox} · {vehicle.fuel} · {vehicle.colour}</p>
        <p>Added {vehicle.daysInStock < 2 ? added.toLowerCase() : added} · Johannesburg</p>
        <footer>
          Sample listing. Photo shows the model and may differ in year or trim.
          <div>{author} / <a href={`https://commons.wikimedia.org/wiki/File:${source}`} target="_blank" rel="noreferrer">Wikimedia Commons</a> / <a href={`https://creativecommons.org/${license}`} target="_blank" rel="noreferrer">{licences[license]}</a></div>
        </footer>
      </div>
    </dialog>
  );
}

export function VehiclePreview({ vehicle, className, children }: {
  vehicle: Vehicle;
  className: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const thumbnail = `/demo/cars/thumbs/${vehicle.id}.jpg`;
  return <>
    <button type="button" className={`vehicle-preview ${className}`} onClick={() => setOpen(true)}
      aria-haspopup="dialog" title={`View ${vehicle.name} details`} aria-label={children ? undefined : `View ${vehicle.name} details`}>
      <img className="stock-vehicle" loading="lazy" src={thumbnail} alt=""
        srcSet={className === "stock-row" ? `${thumbnail} 330w, /demo/cars/${vehicle.id}.jpg ${credits[vehicle.id].width}w` : undefined}
        sizes="(min-width: 761px) 30vw, 72px" />
      {children}
    </button>
    {open && createPortal(<VehicleDialog vehicle={vehicle} onClose={() => setOpen(false)} />, document.body)}
  </>;
}

export function StockRow({ vehicle }: { vehicle: Vehicle }) {
  return <VehiclePreview vehicle={vehicle} className="stock-row">
    <span className="stock-model">
      <b>{vehicle.name}</b>
      <span>{vehicle.year} · {vehicle.variant}</span>
    </span>
    <strong>{askingPrice(vehicle)}</strong>
    <OpenInFull size={16} />
  </VehiclePreview>;
}
