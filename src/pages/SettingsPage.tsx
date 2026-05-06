import { useState } from "react";
import { useSettings, WinnerType, ThemeOption } from "@/contexts/SettingsContext";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Check, Eye } from "lucide-react";
import PatternPreview from "@/components/PatternPreview";

const winnerTypes: { value: WinnerType; label: string }[] = [
  { value: "1-pattern", label: "1 Pattern (Original)" },
  { value: "1-pattern-diamond", label: "1 Pattern with Diamond" },
  { value: "1-pattern-small-cross", label: "1 Pattern with Small Cross" },
  { value: "enhanced-1-pattern", label: "Enhanced 1 Pattern" },
  { value: "2-pattern", label: "2 Pattern" },
  { value: "3-pattern", label: "3 Pattern" },
  { value: "4-pattern", label: "4 Pattern" },
  { value: "5-pattern", label: "5 Pattern" },
  { value: "6-pattern", label: "6 Pattern" },
  { value: "t-pattern", label: "T Pattern" },
  { value: "x-pattern", label: "X Pattern" },
  { value: "square-pattern", label: "Square Pattern" },
  { value: "full-house", label: "Full House" },
  { value: "c-pattern", label: "C Pattern" },
  { value: "l-pattern", label: "L Pattern" },
  { value: "m-pattern", label: "M Pattern" },
  { value: "w-pattern", label: "W Pattern" },
  { value: "n-pattern", label: "N Pattern" },
  { value: "z-pattern", label: "Z Pattern" },
  { value: "new-1-pattern", label: "New 1 Pattern (Combo)" },
];

const themes: { value: ThemeOption; label: string; desc: string; swatches: string }[] = [
  { value: "classic-white", label: "Classic White", desc: "Bright white hall, green accents", swatches: "theme-swatch-classic" },
  { value: "black", label: "Black", desc: "Burgundy premium bingo hall", swatches: "theme-swatch-black" },
  { value: "keno", label: "Keno", desc: "Purple neon keno room", swatches: "theme-swatch-keno" },
];

export default function SettingsPage() {
  const { settings, updateSettings } = useSettings();
  const [previewType, setPreviewType] = useState<WinnerType | null>(null);

  return (
    <div className="min-h-screen bg-sidebar text-sidebar-foreground">
      <div className="max-w-2xl mx-auto py-6 px-4 space-y-5">
        <h2 className="text-2xl font-bold tracking-tight">Settings</h2>

        {/* Hide Win Amount */}
        <section className="bg-sidebar-accent rounded-lg p-4 space-y-3">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <span className="text-lg">🎬</span> Hide Win Amount
          </h3>
          <RadioGroup
            value={settings.hideWinAmount ? "yes" : "no"}
            onValueChange={(v) => updateSettings({ hideWinAmount: v === "yes" })}
            className="flex gap-6"
          >
            <div className="flex items-center gap-2">
              <RadioGroupItem value="yes" id="hide-yes" className="border-sidebar-foreground text-primary" />
              <Label htmlFor="hide-yes" className="text-sidebar-foreground cursor-pointer">Yes</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="no" id="hide-no" className="border-sidebar-foreground text-primary" />
              <Label htmlFor="hide-no" className="text-sidebar-foreground cursor-pointer">No</Label>
            </div>
          </RadioGroup>
        </section>

        {/* Winner Type */}
        <section className="bg-sidebar-accent rounded-lg p-4 space-y-3">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <span className="text-lg">🏆</span> Winner Type
          </h3>
          <p className="text-xs text-muted-foreground">
            Click 👁 next to a pattern to preview what counts as a win.
          </p>
          <RadioGroup
            value={settings.winnerType}
            onValueChange={(v) => updateSettings({ winnerType: v as WinnerType })}
            className="space-y-1.5"
          >
            {winnerTypes.map((wt) => (
              <div key={wt.value} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1">
                  <RadioGroupItem value={wt.value} id={`wt-${wt.value}`} className="border-sidebar-foreground text-primary" />
                  <Label htmlFor={`wt-${wt.value}`} className="text-sidebar-foreground text-sm cursor-pointer">{wt.label}</Label>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setPreviewType(wt.value)}
                  className="h-7 px-2 text-xs gap-1 bg-transparent border-sidebar-foreground/30 text-sidebar-foreground hover:bg-sidebar-foreground/10"
                >
                  <Eye className="w-3 h-3" /> View
                </Button>
              </div>
            ))}
          </RadioGroup>
        </section>

        {/* Cartela Options */}
        <section className="bg-sidebar-accent rounded-lg p-4 space-y-3">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <span className="text-lg">🎫</span> Cartela Options
          </h3>
          <RadioGroup
            value={settings.cartelaOption}
            onValueChange={(v) => updateSettings({ cartelaOption: v as "cartela-card" | "print-ticket" })}
            className="flex gap-6"
          >
            <div className="flex items-center gap-2">
              <RadioGroupItem value="cartela-card" id="cartela-card" className="border-sidebar-foreground text-primary" />
              <Label htmlFor="cartela-card" className="text-sidebar-foreground cursor-pointer">Cartela Card</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="print-ticket" id="print-ticket" className="border-sidebar-foreground text-primary" />
              <Label htmlFor="print-ticket" className="text-sidebar-foreground cursor-pointer">Print Ticket</Label>
            </div>
          </RadioGroup>
        </section>

        {/* Show Bonus Number */}
        <section className="bg-sidebar-accent rounded-lg p-4 space-y-3">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <span className="text-lg">🎯</span> Show Bonus Number Input
          </h3>
          <RadioGroup
            value={settings.showBonusNumber ? "yes" : "no"}
            onValueChange={(v) => updateSettings({ showBonusNumber: v === "yes" })}
            className="flex gap-6"
          >
            <div className="flex items-center gap-2">
              <RadioGroupItem value="yes" id="bonus-yes" className="border-sidebar-foreground text-primary" />
              <Label htmlFor="bonus-yes" className="text-sidebar-foreground cursor-pointer">Yes</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="no" id="bonus-no" className="border-sidebar-foreground text-primary" />
              <Label htmlFor="bonus-no" className="text-sidebar-foreground cursor-pointer">No</Label>
            </div>
          </RadioGroup>
        </section>

        {/* Themes */}
        <section className="bg-sidebar-accent rounded-lg p-4 space-y-3 border border-sidebar-border">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <span className="text-lg">🎨</span> Themes
          </h3>
          <RadioGroup
            value={settings.theme}
            onValueChange={(v) => updateSettings({ theme: v as ThemeOption })}
            className="grid gap-3 sm:grid-cols-3"
          >
            {themes.map((t) => (
              <div key={t.value} className="relative">
                <RadioGroupItem value={t.value} id={`theme-${t.value}`} className="peer sr-only" />
                <Label
                  htmlFor={`theme-${t.value}`}
                  className="block cursor-pointer rounded-lg border border-sidebar-border bg-background p-3 text-foreground transition-all peer-data-[state=checked]:border-primary peer-data-[state=checked]:ring-2 peer-data-[state=checked]:ring-ring"
                >
                  <div className={`mb-3 flex h-12 overflow-hidden rounded-md ${t.swatches}`} aria-hidden="true">
                    <span className="flex-1" />
                    <span className="flex-1" />
                    <span className="flex-1" />
                  </div>
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    {t.label}
                    {settings.theme === t.value && <Check className="h-4 w-4 text-primary" />}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{t.desc}</div>
                </Label>
              </div>
            ))}
          </RadioGroup>
        </section>

        {/* Auto Call Settings */}
        <section className="bg-sidebar-accent rounded-lg p-4 space-y-4">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <span className="text-lg">⏱️</span> Auto Call
          </h3>
          <div className="flex items-center justify-between">
            <Label className="text-sidebar-foreground">Enable automatic number calling</Label>
            <Switch
              checked={settings.autoCallEnabled}
              onCheckedChange={(v) => updateSettings({ autoCallEnabled: v })}
            />
          </div>
          {settings.autoCallEnabled && (
            <div className="space-y-2">
              <Label className="text-sidebar-foreground">Call interval: {settings.autoCallInterval}s</Label>
              <Slider
                value={[settings.autoCallInterval]}
                onValueChange={([v]) => updateSettings({ autoCallInterval: v })}
                min={1}
                max={30}
                step={1}
              />
            </div>
          )}
        </section>

        {/* Refresh behavior */}
        <section className="bg-sidebar-accent rounded-lg p-4 space-y-3">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <span className="text-lg">🔄</span> Reset Current Number On Refresh
          </h3>
          <p className="text-xs text-muted-foreground">
            When enabled, refreshing the page resets the big yellow circle to READY. Called numbers are kept, and each "Next" click replays one saved number before continuing with new draws.
          </p>
          <div className="flex items-center justify-between">
            <Label className="text-sidebar-foreground">Enable replay-on-refresh</Label>
            <Switch
              checked={settings.resetCurrentOnRefresh}
              onCheckedChange={(v) => updateSettings({ resetCurrentOnRefresh: v })}
            />
          </div>
        </section>
      </div>

      {/* Pattern preview dialog */}
      <Dialog open={previewType !== null} onOpenChange={(o) => !o && setPreviewType(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {previewType ? winnerTypes.find((w) => w.value === previewType)?.label : ""}
            </DialogTitle>
            <DialogDescription>
              Highlighted cells (plus the FREE center ★) form a winning pattern.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-4">
            {previewType && <PatternPreview type={previewType} />}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
