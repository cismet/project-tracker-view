import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createMarkdownTableFromProjectData(projectData: any[]): string {
  const header = "| Day | Name | Working Hours | Description |";
  const separator = "|-----|------|---------------|-------------|";
  let rows = projectData.map((entry) => {
    const day = entry.day || "unknown";
    const name = `${entry.staff.firstname} ${entry.staff.name}`;
    const workingHours = parseFloat(entry.workinghours).toFixed(4);
    const description = entry.description.replace(
      /#(\d+)/g,
      "[$&](https://github.com/cismet/wupp/issues/$1)"
    );

    return `| ${day} | ${name} | ${getFormatedWorkingHours(
      parseFloat(workingHours)
    )} | ${description} |`;
  });

  // Calculate total working hours
  const totalHours = projectData.reduce(
    (sum, entry) => sum + parseFloat(entry.workinghours),
    0
  );

  const totalRow = `| **Total** |  | **${totalHours.toFixed(
    2
  )} (${getFormatedWorkingHours(totalHours.toFixed(2))})** |  |`;

  // console.log(
  //   totalHours.toFixed(2),
  //   getFormatedWorkingHours(totalHours.toFixed(2))
  // );

  // Sort rows by day, name, and working hours
  rows.sort((a, b) => {
    const [dayA, nameA, hoursA] = a.split(" | ").map((s) => s.trim());
    const [dayB, nameB, hoursB] = b.split(" | ").map((s) => s.trim());
    if (dayA !== dayB) return dayA.localeCompare(dayB);
    if (nameA !== nameB) return nameA.localeCompare(nameB);
    return parseFloat(hoursB) - parseFloat(hoursA);
  });

  return [header, separator, ...rows, totalRow].join("\n");
}

function getFormatedWorkingHours(workingHours: number): string {
  const sign = workingHours < 0 ? "-" : "";
  const absoluteWorkingHours = Math.abs(workingHours);
  const hours = Math.floor(absoluteWorkingHours);
  const minutes = Math.round((absoluteWorkingHours - hours) * 60);

  return `${sign}${hours}:${minutes.toString().padStart(2, "0")}h`;
}

// A maintenance contingent (tag "Kontingent") gets new days every year and may get
// project remainders moved in, so its balance is a credit spanning several years and
// does not fit (balance + budget) / budget. Per calendar year instead: negative hours
// on 1 or 2 January are the yearly inflow, other negative hours are transfers,
// positive hours are used; whatever is left carries into the next year, credit and
// debt alike. Same rule as the Rahmenvertrag page of the business dashboard.
export function kontingentYear(
  entries: { day?: string; workinghours: number | string }[],
  year: number
) {
  let carry = 0;
  let available = 0;
  let used = 0;
  for (const entry of entries) {
    const day = String(entry.day || "");
    const y = parseInt(day.slice(0, 4), 10);
    const mt = parseFloat(String(entry.workinghours)) / 8;
    if (isNaN(y) || isNaN(mt) || y > year) continue;
    if (y < year) carry -= mt;
    else if (mt < 0) available -= mt;
    else used += mt;
  }
  available += carry;
  return { available, used, remaining: available - used };
}

// Person-days for the cards: whole days, but one decimal below one day, so half
// a day overdrawn does not read as "ca. 0".
export function formatPT(value: number) {
  return value > 0 && value < 1
    ? value.toLocaleString("de-DE", { maximumFractionDigits: 1 })
    : String(Math.round(value));
}
