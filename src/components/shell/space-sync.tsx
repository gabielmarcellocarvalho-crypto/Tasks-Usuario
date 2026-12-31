"use client";

import { useEffect } from "react";
import { SPACE_COOKIE_NAME } from "@/components/shell/space-cookie";

/**
 * The open space is shared by every tab. If it was switched in another tab,
 * reload this one on focus, so nobody saves a private note into the Central
 * from a screen that still shows the old space.
 */
export function SpaceSync({ central }: { central: boolean }) {
  useEffect(() => {
    function check() {
      const now = document.cookie.split("; ").includes(`${SPACE_COOKIE_NAME}=central`);
      if (now !== central) window.location.assign("/");
    }
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [central]);

  return null;
}
