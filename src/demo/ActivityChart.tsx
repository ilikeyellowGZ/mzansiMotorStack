import { useEffect, useMemo, useRef, useState } from "react";
import { BarElement, CategoryScale, Chart, LinearScale, Tooltip, type ChartOptions } from "chart.js";
import { Bar } from "react-chartjs-2";
import { previewWeek } from "./weeklyActivity";

Chart.register(BarElement, CategoryScale, LinearScale, Tooltip);

const { days, peak } = previewWeek;
const data = {
  labels: days.map(row => row.day),
  datasets: [{
    label: "Activities",
    data: days.map(row => row.total),
    backgroundColor: days.map(row => row === peak ? "#ae791a" : "#025535"),
    borderRadius: 6,
    maxBarThickness: 40,
    barPercentage: 0.78,
  }],
};

const font = { family: '"DM Sans Demo", Arial, sans-serif', size: 12 };
const ticks = { font, color: "#59635e" };
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

export default function ActivityChart() {
  const wrapper = useRef<HTMLDivElement>(null);
  const chart = useRef<Chart<"bar">>(null);
  const revealed = useRef(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(motion.matches);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.15 });
    observer.observe(wrapper.current!);
    function onMotionChange() {
      chart.current?.stop();
      setReduced(motion.matches);
    }
    motion.addEventListener("change", onMotionChange);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", onMotionChange);
    };
  }, []);

  const options = useMemo<ChartOptions<"bar">>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: reduced ? false : {
      duration: () => revealed.current ? 350 : 750,
      easing: "easeOutQuart",
      onComplete: () => { revealed.current = true; },
    },
    interaction: { mode: "index", intersect: false },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { ...ticks, maxRotation: 0, autoSkip: false, callback: (_, i) => days[i].day.slice(0, 3) },
      },
      y: {
        beginAtZero: true,
        grid: { color: "#e5e8e0", drawTicks: false },
        border: { display: false, dash: [3, 3] },
        ticks: { ...ticks, precision: 0, maxTicksLimit: 5, padding: 6 },
      },
    },
    plugins: {
      tooltip: {
        backgroundColor: "#24352f", padding: 12, cornerRadius: 8, displayColors: false,
        titleFont: { ...font, weight: "bold" }, bodyFont: font, bodySpacing: 5,
        callbacks: {
          afterLabel: ({ dataIndex }) => {
            const row = days[dataIndex];
            return [`New enquiries: ${row.enquiries}`, `Follow-ups: ${row.followUps}`];
          },
        },
      },
    },
  }), [reduced]);

  return (
    <div className="activity-chart" ref={wrapper}>
      {visible && <Bar ref={chart} options={options} data={data}
        aria-label="Sample daily activity from Monday to Sunday" aria-describedby="activity-summary" />}
    </div>
  );
}
