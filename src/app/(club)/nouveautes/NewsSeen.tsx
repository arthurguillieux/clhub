"use client";

import { useEffect } from "react";
import { newsSeenAction } from "./actions";

/** The page has been opened for real (not merely preloaded): the home page stops mentioning what's in it. */
export function NewsSeen() {
  useEffect(() => {
    void newsSeenAction().catch(() => {});
  }, []);
  return null;
}
