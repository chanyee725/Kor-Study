import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Switch } from "@/components/ui/switch";
import { ar } from "@/lib/ar";
import { resetProgress, setShowMeaning, useStore } from "@/lib/store";

export default function SettingsDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { showMeaning } = useStore();
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent dir="rtl">
        <DrawerHeader>
          <DrawerTitle>{ar.settings}</DrawerTitle>
          <DrawerDescription className="sr-only">{ar.settings}</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-5 px-6 pb-8">
          <label className="flex items-center justify-between gap-4">
            <span>
              <span className="block font-medium">{ar.showMeaning}</span>
              <span className="block text-sm text-muted-foreground">{ar.showMeaningHint}</span>
            </span>
            <Switch checked={showMeaning} onCheckedChange={setShowMeaning} dir="ltr" />
          </label>
          <Button
            variant="ghost"
            className="justify-start px-0 text-destructive hover:text-destructive"
            onClick={() => {
              if (window.confirm(ar.resetConfirm)) {
                resetProgress();
                onOpenChange(false);
              }
            }}
          >
            {ar.resetProgress}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
