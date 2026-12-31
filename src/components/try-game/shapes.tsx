import { PAINT } from "./paint";

/** The fish of the fishing page, part by part. */
export const FISH = {
  tail: "M28 30C16 20 10 10 3 8c3 9 5 15 5 22s-2 13-5 22c7-2 13-12 25-22z",
  fins: "M56 9c8-9 20-9 27-4l-6 9zM60 50c5 8 13 9 19 7l-3-9z",
  body: "M22 30C36 8 62 6 82 9c20 3 34 13 39 22-6 9-20 18-39 20-20 3-46 1-60-21z",
  shine: "M44 16c18-8 42-6 58 4-18-3-38-4-58-4z",
} as const;

export const Star = () => (
  <svg
    aria-hidden="true"
    width={22}
    height={22}
    viewBox="0 0 24 24"
    fill={PAINT.star}
  >
    <path d="M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.100l1.400-7L2 9.300l7-.8z" />
  </svg>
);
