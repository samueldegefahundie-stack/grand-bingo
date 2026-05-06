import { useEffect } from "react";
import { useSettings } from "@/contexts/SettingsContext";

/** Applies user-chosen game theme to <html data-theme="..."> */
export default function ThemeApplier() {
  const { settings } = useSettings();
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", settings.theme);
  }, [settings.theme]);
  return null;
}
