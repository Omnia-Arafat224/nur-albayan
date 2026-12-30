import { useSyncExternalStore } from "react";

const still = () => () => {};

/** False while the server draws the page and on the first pass in the browser: what is on the device is unknown then. */
export const useInBrowser = () =>
  useSyncExternalStore(
    still,
    () => true,
    () => false,
  );
