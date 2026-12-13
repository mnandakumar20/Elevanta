import { useState } from "react";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parseDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function DateOfBirthPicker({ value, onChange }) {
  const today = new Date();
  const currentYear = today.getUTCFullYear();
  const selectedDate = parseDate(value);
  const [view, setView] = useState(() => ({
    year: Math.min(Math.max(selectedDate?.year || currentYear, 1990), currentYear),
    month: selectedDate?.month ?? today.getUTCMonth(),
  }));
  const years = Array.from({ length: currentYear - 1990 + 1 }, (_item, index) => 1990 + index);
  const firstWeekday = new Date(Date.UTC(view.year, view.month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(view.year, view.month + 1, 0)).getUTCDate();
  const calendarDays = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_item, index) => index + 1),
  ];
  const todayValue = [
    today.getUTCFullYear(),
    String(today.getUTCMonth() + 1).padStart(2, "0"),
    String(today.getUTCDate()).padStart(2, "0"),
  ].join("-");

  const chooseDay = (day) => {
    const dateValue = `${view.year}-${String(view.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (dateValue <= todayValue) onChange(dateValue);
  };

  return (
    <div className="date-of-birth-picker" role="group" aria-labelledby="profile-date-of-birth-label">
      <div className="date-picker-controls">
        <div>
          <label htmlFor="birth-year">Year</label>
          <select
            id="birth-year"
            aria-label="Birth year"
            value={view.year}
            onChange={(event) => setView((current) => ({ ...current, year: Number(event.target.value) }))}
          >
            {years.map((year) => <option key={year} value={year}>{year}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="birth-month">Month</label>
          <select
            id="birth-month"
            aria-label="Birth month"
            value={view.month}
            onChange={(event) => setView((current) => ({ ...current, month: Number(event.target.value) }))}
          >
            {MONTH_NAMES.map((month, index) => <option key={month} value={index}>{month}</option>)}
          </select>
        </div>
      </div>
      <div
        className="date-picker-calendar"
        role="group"
        aria-label={`${MONTH_NAMES[view.month]} ${view.year}`}
      >
        <div className="date-picker-weekdays" aria-hidden="true">
          {WEEKDAY_NAMES.map((day) => <span key={day}>{day}</span>)}
        </div>
        <div className="date-picker-days">
          {calendarDays.map((day, index) => {
            if (day === null) {
              return <span className="date-picker-empty" key={`empty-${index}`} />;
            }

            const dateValue = `${view.year}-${String(view.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const isSelected =
              selectedDate?.year === view.year &&
              selectedDate?.month === view.month &&
              selectedDate?.day === day;
            return (
              <button
                type="button"
                key={day}
                className={`date-picker-day${isSelected ? " is-selected" : ""}`}
                aria-label={`${MONTH_NAMES[view.month]} ${day}, ${view.year}`}
                aria-pressed={isSelected}
                disabled={dateValue > todayValue}
                onClick={() => chooseDay(day)}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>
      <p className="date-picker-selected" aria-live="polite">
        Selected date:{" "}
        <strong>
          {selectedDate
            ? `${String(selectedDate.day).padStart(2, "0")}/${String(selectedDate.month + 1).padStart(2, "0")}/${selectedDate.year}`
            : "Not selected"}
        </strong>
      </p>
      {value && (
        <button type="button" className="date-picker-clear" onClick={() => onChange("")}>
          Clear date
        </button>
      )}
    </div>
  );
}

export default DateOfBirthPicker;
