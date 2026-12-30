/** The guided tours, the teacher's and ("class") a class student's (components/app/tour), by screen. Each is counted as finished or skipped (usage). */
export const TOURS = ["welcome", "dashboard", "student", "settings", "homework", "lesson", "games", "tools", "class"] as const;
export type TourId = (typeof TOURS)[number];
